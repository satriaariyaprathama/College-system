"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { useLanguage } from "@/context/LanguageContext";
import { useUserPrefs } from "@/context/UserPrefsContext";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  SegmentedTabs,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import { getCourseColor } from "@/lib/course-colors";
import { getWibDateKey, getWibDayOfWeek, getWibMondayKey, getWibSundayKey } from "@/lib/date";
import {
  computeElapsedSeconds,
  computeLoggableMinutes,
  formatTimerClock,
} from "@/lib/focus-timer";
import {
  analyzeUnclearPoint,
  AiServiceError,
  type StudyCopilotResult,
} from "@/lib/aiService";
import type { Course, CourseStudySession, LectureNote } from "@/lib/types";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Bot,
  CheckCircle2,
  Clock,
  Flame,
  HelpCircle,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Timer,
  Trash2,
} from "lucide-react";

const emptySessionForm = {
  course_id: "",
  lecture_note_id: "",
  study_date: "",
  duration_minutes: "60",
  topic_covered: "",
  notes: "",
  is_unclear_resolved: false,
};

function formatHours(minutes: number): string {
  const hrs = Math.round((minutes / 60) * 100) / 100;
  return Number.isInteger(hrs) ? `${hrs}.0` : hrs.toFixed(1);
}

/** Kept outside the component so React's purity lint allows wall-clock reads in handlers. */
function currentEpochMs(): number {
  return Date.now();
}

export default function StudyFlightDeckPage() {
  const supabase = createClient();
  const toast = useToast();
  const { currentSemesterId, currentSemester } = useSemesters();
  const { t } = useLanguage();

  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<CourseStudySession[]>([]);
  const [notes, setNotes] = useState<LectureNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptySessionForm);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // AI Study Copilot state
  const { lang } = useLanguage();
  const { prefs } = useUserPrefs();
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotNote, setCopilotNote] = useState<LectureNote | null>(null);
  const [copilotCourseName, setCopilotCourseName] = useState("");
  const [copilotResult, setCopilotResult] = useState<StudyCopilotResult | null>(null);
  const [copilotError, setCopilotError] = useState<string | null>(null);

  /* ---------------------- Live Focus Timer (Pomodoro) ---------------------- */
  const [timerUserId, setTimerUserId] = useState("");
  const [timerRestored, setTimerRestored] = useState(false);
  const [timerCourseId, setTimerCourseId] = useState("");
  const [timerNoteId, setTimerNoteId] = useState("");
  const [timerMode, setTimerMode] = useState<"pomodoro" | "deep" | "free">("pomodoro");
  const [timerTopic, setTimerTopic] = useState("");
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerStartedAtMs, setTimerStartedAtMs] = useState<number | null>(null);
  const [timerAccumulatedSeconds, setTimerAccumulatedSeconds] = useState(0);
  const [timerNow, setTimerNow] = useState(() => Date.now());
  const [timerSaving, setTimerSaving] = useState(false);

  const timerStorageKey = timerUserId ? `kh_focus_timer_${timerUserId}` : "";

  useEffect(() => {
    let cancelled = false;
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (cancelled) return;
        const uid = data.user?.id ?? "";
        setTimerUserId(uid);
        if (uid) {
          try {
            const raw = window.localStorage.getItem(`kh_focus_timer_${uid}`);
            if (raw) {
              const parsed = JSON.parse(raw) as {
                courseId?: string;
                noteId?: string;
                mode?: string;
                topic?: string;
                startedAtMs?: number | null;
                accumulatedSeconds?: number;
              };
              if (typeof parsed.courseId === "string") setTimerCourseId(parsed.courseId);
              if (typeof parsed.noteId === "string") setTimerNoteId(parsed.noteId);
              if (parsed.mode === "pomodoro" || parsed.mode === "deep" || parsed.mode === "free") {
                setTimerMode(parsed.mode);
              }
              if (typeof parsed.topic === "string") setTimerTopic(parsed.topic);
              if (typeof parsed.accumulatedSeconds === "number" && parsed.accumulatedSeconds > 0) {
                setTimerAccumulatedSeconds(Math.floor(parsed.accumulatedSeconds));
              }
              if (typeof parsed.startedAtMs === "number" && parsed.startedAtMs > 0) {
                setTimerStartedAtMs(parsed.startedAtMs);
                setTimerRunning(true);
              }
            }
          } catch {
            // Corrupt payload — start with a clean timer instead of crashing.
          }
        }
        setTimerRestored(true);
      })
      .catch(() => {
        if (!cancelled) setTimerRestored(true);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!timerRestored || !timerStorageKey) return;
    try {
      window.localStorage.setItem(
        timerStorageKey,
        JSON.stringify({
          courseId: timerCourseId,
          noteId: timerNoteId,
          mode: timerMode,
          topic: timerTopic,
          startedAtMs: timerRunning ? timerStartedAtMs : null,
          accumulatedSeconds: timerAccumulatedSeconds,
        })
      );
    } catch {
      // Ignore storage quota/permission failures; the timer still works in-memory.
    }
  }, [
    timerRestored,
    timerStorageKey,
    timerCourseId,
    timerNoteId,
    timerMode,
    timerTopic,
    timerRunning,
    timerStartedAtMs,
    timerAccumulatedSeconds,
  ]);

  useEffect(() => {
    if (!timerRunning) return;
    const intervalId = window.setInterval(() => setTimerNow(Date.now()), 1000);
    return () => window.clearInterval(intervalId);
  }, [timerRunning]);

  const timerTargetSeconds =
    timerMode === "pomodoro" ? 25 * 60 : timerMode === "deep" ? 50 * 60 : 0;

  const timerElapsedSeconds = computeElapsedSeconds(
    timerRunning ? timerStartedAtMs : null,
    timerAccumulatedSeconds,
    timerNow
  );

  function startTimer() {
    const now = currentEpochMs();
    setTimerNow(now);
    setTimerStartedAtMs(now);
    setTimerRunning(true);
  }

  function pauseTimer() {
    setTimerAccumulatedSeconds(timerElapsedSeconds);
    setTimerStartedAtMs(null);
    setTimerRunning(false);
  }

  function resetTimer() {
    setTimerRunning(false);
    setTimerStartedAtMs(null);
    setTimerAccumulatedSeconds(0);
  }

  async function logTimerSession() {
    // `timerNow` already ticks once per second while running, so it is fresh
    // enough for a 30-second minimum without an impure call during render.
    const elapsed = computeElapsedSeconds(
      timerRunning ? timerStartedAtMs : null,
      timerAccumulatedSeconds,
      timerNow
    );
    const minutes = computeLoggableMinutes(elapsed);
    if (!timerCourseId) {
      toast.error(t.learning.timerSelectCourseFirst);
      return;
    }
    if (minutes <= 0) {
      toast.error(t.learning.timerTooShort);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error(t.common.sessionExpired);
      return;
    }

    setTimerSaving(true);
    const linkedNote = timerNotesForCourse.find((n) => n.id === timerNoteId) ?? null;
    const { error } = await supabase.from("course_study_sessions").insert({
      user_id: user.id,
      course_id: timerCourseId,
      lecture_note_id: linkedNote?.id ?? null,
      study_date: getWibDateKey(),
      duration_minutes: Math.min(960, Math.max(1, minutes)),
      topic_covered:
        timerTopic.trim() ||
        (linkedNote?.topic ? `${t.learning.studyTopicPrefix} ${linkedNote.topic}` : t.learning.timerTitle),
      notes: linkedNote?.unclear_points
        ? `${t.learning.clarifyFocusPrefix} ${linkedNote.unclear_points}`
        : null,
      is_unclear_resolved: Boolean(linkedNote),
      source: "manual",
    });
    setTimerSaving(false);

    if (error) {
      toast.error(`${t.learning.timerLogErr}: ${error.message}`);
      return;
    }

    toast.success(t.learning.timerLoggedToast(minutes));
    setTimerNoteId("");
    resetTimer();
    loadStudyDeck();
  }

  async function handleAnalyzeWithAi(note: LectureNote, courseName: string) {
    if (!note.unclear_points?.trim()) return;
    setCopilotNote(note);
    setCopilotCourseName(courseName);
    setCopilotResult(null);
    setCopilotError(null);
    setCopilotOpen(true);
    setCopilotLoading(true);
    try {
      const res = await analyzeUnclearPoint({
        courseName,
        topic: note.topic,
        unclearPoints: note.unclear_points,
        lang,
        program: prefs.program,
        university: prefs.university,
      });
      setCopilotResult(res);
    } catch (err) {
      if (err instanceof AiServiceError && err.code === "NO_API_KEY") {
        setCopilotError(t.ai.noKeyHint);
      } else {
        setCopilotError(err instanceof Error ? err.message : t.ai.genericError);
      }
    } finally {
      setCopilotLoading(false);
    }
  }

  const weekStart = useMemo(() => getWibMondayKey(), []);
  const weekEnd = useMemo(() => getWibSundayKey(), []);
  const wibDay = useMemo(() => getWibDayOfWeek(), []);
  const isWeekendWindow = wibDay >= 5;

  const loadStudyDeck = useCallback(async () => {
    setLoading(true);
    let courseQuery = supabase
      .from("courses")
      .select("*")
      .order("credits", { ascending: false })
      .order("name", { ascending: true });

    let noteQuery = supabase
      .from("lecture_notes")
      .select("*")
      .order("note_date", { ascending: false, nullsFirst: false });

    if (currentSemesterId) {
      courseQuery = courseQuery.eq("semester_id", currentSemesterId);
      noteQuery = noteQuery.eq("semester_id", currentSemesterId);
    }

    const [
      { data: coursesData, error: coursesErr },
      { data: notesData, error: notesErr },
      { data: sessionsData, error: sessionsErr },
    ] = await Promise.all([
      courseQuery,
      noteQuery,
      supabase
        .from("course_study_sessions")
        .select("*")
        .order("study_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(80),
    ]);

    if (coursesErr) toast.error(`${t.learning.toastCourseErr}: ${coursesErr.message}`);
    if (notesErr) toast.error(`${t.learning.toastNoteErr}: ${notesErr.message}`);

    if (sessionsErr) {
      if (
        sessionsErr.code === "42P01" ||
        sessionsErr.code === "PGRST205" ||
        sessionsErr.message.toLowerCase().includes("course_study_sessions")
      ) {
        setSchemaMissing(true);
      } else {
        toast.error(`${t.learning.toastSessionErr}: ${sessionsErr.message}`);
      }
      setSessions([]);
    } else {
      setSchemaMissing(false);
      setSessions((sessionsData as CourseStudySession[]) ?? []);
    }

    setCourses((coursesData as Course[]) ?? []);
    setNotes((notesData as LectureNote[]) ?? []);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSemesterId]);

  useEffect(() => {
    loadStudyDeck();
  }, [loadStudyDeck]);

  const activeCourseIds = useMemo(() => new Set(courses.map((c) => c.id)), [courses]);

  const weeklyMinutesByCourse = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      if (s.study_date >= weekStart && s.study_date <= weekEnd) {
        map.set(s.course_id, (map.get(s.course_id) ?? 0) + (s.duration_minutes || 0));
      }
    }
    return map;
  }, [sessions, weekStart, weekEnd]);

  const resolvedNoteIds = useMemo(() => {
    const set = new Set<string>();
    for (const s of sessions) {
      if (s.is_unclear_resolved && s.lecture_note_id) {
        set.add(s.lecture_note_id);
      }
    }
    return set;
  }, [sessions]);

  const unresolvedNotes = useMemo(() => {
    return notes.filter(
      (n) => Boolean(n.unclear_points?.trim()) && !resolvedNoteIds.has(n.id)
    );
  }, [notes, resolvedNoteIds]);

  const timerNotesForCourse = timerCourseId
    ? unresolvedNotes.filter((n) => n.course_id === timerCourseId)
    : [];

  const quotaSummary = useMemo(() => {
    const totalTargetMinutes = courses.reduce(
      (acc, c) => acc + (c.weekly_study_target_hours ?? 2) * 60,
      0
    );
    const totalLoggedMinutes = courses.reduce(
      (acc, c) => acc + (weeklyMinutesByCourse.get(c.id) ?? 0),
      0
    );
    const pct =
      totalTargetMinutes > 0
        ? Math.min(100, Math.round((totalLoggedMinutes / totalTargetMinutes) * 100))
        : 0;
    const completedCourses = courses.filter((c) => {
      const targetMins = (c.weekly_study_target_hours ?? 2) * 60;
      const loggedMins = weeklyMinutesByCourse.get(c.id) ?? 0;
      return targetMins > 0 && loggedMins >= targetMins;
    }).length;
    const weekSessionCount = sessions.filter(
      (s) =>
        activeCourseIds.has(s.course_id) &&
        s.study_date >= weekStart &&
        s.study_date <= weekEnd
    ).length;

    return {
      totalTargetMinutes,
      totalLoggedMinutes,
      pct,
      completedCourses,
      weekSessionCount,
    };
  }, [courses, weeklyMinutesByCourse, sessions, activeCourseIds, weekStart, weekEnd]);

  const deficitCourses = useMemo(() => {
    return courses
      .map((c) => {
        const targetMins = (c.weekly_study_target_hours ?? 2) * 60;
        const loggedMins = weeklyMinutesByCourse.get(c.id) ?? 0;
        return {
          course: c,
          targetMins,
          loggedMins,
          deficitMins: Math.max(0, targetMins - loggedMins),
        };
      })
      .filter((x) => x.deficitMins > 0)
      .sort((a, b) => b.course.credits - a.course.credits || b.deficitMins - a.deficitMins);
  }, [courses, weeklyMinutesByCourse]);

  function openLogModal(opts?: {
    courseId?: string;
    note?: LectureNote;
    topic?: string;
  }) {
    const defaultCourseId = opts?.courseId || opts?.note?.course_id || courses[0]?.id || "";
    setForm({
      course_id: defaultCourseId,
      lecture_note_id: opts?.note?.id ?? "",
      study_date: getWibDateKey(),
      duration_minutes: "60",
      topic_covered: opts?.note
        ? `${t.learning.studyTopicPrefix} ${opts.note.topic || opts.note.unclear_points?.slice(0, 60) || ""}`
        : opts?.topic ?? "",
      notes: opts?.note?.unclear_points
        ? `${t.learning.clarifyFocusPrefix} ${opts.note.unclear_points}`
        : "",
      is_unclear_resolved: Boolean(opts?.note),
    });
    setModalOpen(true);
  }

  async function saveSession(e: React.FormEvent) {
    e.preventDefault();
    if (!form.course_id) {
      toast.error(t.learning.toastSelectCourse);
      return;
    }
    const mins = Number(form.duration_minutes);
    if (!Number.isFinite(mins) || mins <= 0 || mins > 960) {
      toast.error(t.learning.toastInvalidDuration);
      return;
    }

    setSaving(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setSaving(false);
      toast.error(t.common.sessionExpired);
      return;
    }

    const { error } = await supabase.from("course_study_sessions").insert({
      user_id: user.id,
      course_id: form.course_id,
      lecture_note_id: form.lecture_note_id || null,
      study_date: form.study_date || getWibDateKey(),
      duration_minutes: Math.round(mins),
      topic_covered: form.topic_covered.trim(),
      notes: form.notes.trim() || null,
      is_unclear_resolved: form.is_unclear_resolved,
      source: "manual",
    });

    setSaving(false);
    if (error) {
      toast.error(`${t.learning.toastSaveErr}: ${error.message}`);
      return;
    }

    toast.success(t.learning.toastSessionSaved);
    setModalOpen(false);
    loadStudyDeck();
  }

  async function updateWeeklyTarget(courseId: string, nextHours: number) {
    const clamped = Math.max(0, Math.min(20, nextHours));
    const { error } = await supabase
      .from("courses")
      .update({ weekly_study_target_hours: clamped })
      .eq("id", courseId);

    if (error) {
      toast.error(`${t.learning.toastTargetErr}: ${error.message}`);
      return;
    }

    setCourses((prev) =>
      prev.map((c) => (c.id === courseId ? { ...c, weekly_study_target_hours: clamped } : c))
    );
    toast.info(t.learning.toastTargetUpdated(clamped));
  }

  async function deleteSession(id: string) {
    const { error } = await supabase.from("course_study_sessions").delete().eq("id", id);
    if (error) {
      toast.error(`${t.learning.toastDeleteErr}: ${error.message}`);
      return;
    }
    toast.success(t.learning.toastSessionDeleted);
    loadStudyDeck();
  }

  const courseNotesForModal = useMemo(() => {
    if (!form.course_id) return [];
    const courseName = courses.find((c) => c.id === form.course_id)?.name.toLowerCase();
    return unresolvedNotes.filter(
      (n) =>
        n.course_id === form.course_id ||
        (courseName && n.course.trim().toLowerCase() === courseName)
    );
  }, [form.course_id, courses, unresolvedNotes]);

  const visibleSessions = useMemo(() => {
    if (courses.length === 0) return sessions;
    return sessions.filter((s) => activeCourseIds.has(s.course_id));
  }, [sessions, courses.length, activeCourseIds]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.learning.pageTitle}
        description={t.learning.pageDesc(weekStart, weekEnd)}
        action={
          <Button
            onClick={() => openLogModal()}
            disabled={courses.length === 0}
            className="w-full sm:w-auto"
          >
            <Plus size={15} /> {t.learning.logSessionBtn}
          </Button>
        }
      />

      {schemaMissing && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 text-xs text-amber-200 flex items-start gap-3">
          <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="font-bold text-amber-300">{t.learning.schemaMissingTitle}</p>
            <p className="mt-1 leading-relaxed text-amber-200/80 break-words">
              {t.learning.schemaMissingDescPrefix}{" "}
              <code className="font-mono text-amber-100 break-all">course_study_sessions</code>{" "}
              {t.learning.schemaMissingDescMid}{" "}
              <code className="font-mono text-amber-100 break-all">
                supabase/schema_patch_v5_study_sessions.sql
              </code>{" "}
              {t.learning.schemaMissingDescSuffix}
            </p>
          </div>
        </div>
      )}

      {/* TOP TELEMETRY HERO: WEEKLY STUDY QUOTA METER */}
      <Card className="!p-5 bg-gradient-to-br from-[#0F172A] via-[#0F172A] to-[#111C33] border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-950/80 border border-blue-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-blue-300">
                <BookOpenCheck size={12} /> {t.learning.heroPill}
              </span>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {currentSemester
                  ? currentSemester.label || `${currentSemester.academic_year} · Smt ${currentSemester.semester_number}`
                  : t.common.allSemesters}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              {quotaSummary.totalLoggedMinutes === 0
                ? t.learning.heroEmptyTitle
                : quotaSummary.pct >= 100
                ? t.learning.heroDoneTitle
                : t.learning.heroProgressTitle(
                    formatHours(quotaSummary.totalLoggedMinutes),
                    formatHours(quotaSummary.totalTargetMinutes)
                  )}
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
              {t.learning.heroDesc}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-2.5 shrink-0">
            <div className="rounded-xl border border-slate-800 bg-[#0B1120] px-2.5 sm:px-3.5 py-2.5 text-center flex flex-col justify-between">
              <p className="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 font-semibold leading-tight">
                {t.learning.fulfillmentLabel}
              </p>
              <p className={`mt-1.5 text-lg sm:text-xl font-black font-mono tabular-nums ${quotaSummary.pct >= 100 ? "text-emerald-400" : "text-blue-400"}`}>
                {quotaSummary.pct}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0B1120] px-2.5 sm:px-3.5 py-2.5 text-center flex flex-col justify-between">
              <p className="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 font-semibold leading-tight">
                {t.learning.completedCoursesLabel}
              </p>
              <p className="mt-1.5 text-lg sm:text-xl font-black font-mono tabular-nums text-slate-100">
                {quotaSummary.completedCourses}
                <span className="text-xs font-normal text-slate-400">/{courses.length}</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0B1120] px-2.5 sm:px-3.5 py-2.5 text-center flex flex-col justify-between">
              <p className="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 font-semibold leading-tight">
                {t.learning.unresolvedBadgeLabel}
              </p>
              <p className={`mt-1.5 text-lg sm:text-xl font-black font-mono tabular-nums ${unresolvedNotes.length > 0 ? "text-amber-400" : "text-emerald-400"}`}>
                {unresolvedNotes.length}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90 border border-slate-700/60">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                quotaSummary.pct >= 100
                  ? "bg-gradient-to-r from-emerald-500 to-teal-300 shadow-[0_0_12px_rgba(16,185,129,0.5)]"
                  : "bg-gradient-to-r from-blue-600 via-cyan-500 to-emerald-400"
              }`}
              style={{ width: `${quotaSummary.pct}%` }}
            />
          </div>
        </div>
      </Card>

      {/* LIVE FOCUS TIMER / POMODORO COCKPIT */}
      <Card className="!p-4 sm:!p-5 space-y-3.5 border-slate-800">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-start gap-2 min-w-0">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                timerRunning
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
                  : "border-blue-500/30 bg-blue-500/15 text-blue-400"
              }`}
            >
              <Timer size={17} />
            </span>
            <div className="min-w-0">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100">
                {t.learning.timerTitle}
              </h3>
              <p className="text-[11px] text-slate-400 leading-snug">
                {t.learning.timerSubtitle}
              </p>
            </div>
          </div>
          <Badge
            color={timerRunning ? "emerald" : timerAccumulatedSeconds > 0 ? "amber" : "zinc"}
            className="self-start sm:self-center shrink-0"
          >
            {timerRunning
              ? t.learning.timerStatusRunning
              : timerAccumulatedSeconds > 0
              ? t.learning.timerStatusPaused
              : t.learning.timerStatusIdle}
          </Badge>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center gap-3.5">
          <div
            className={`relative flex flex-col items-center justify-center rounded-xl border bg-[#0B1120] px-4 py-3 shrink-0 lg:w-56 transition-all duration-500 ease-out ${
              timerRunning
                ? "border-blue-500/50 shadow-[0_0_22px_-4px_rgba(59,130,246,0.45)]"
                : "border-slate-800"
            }`}
          >
            {timerRunning && (
              <span className="kh-beacon absolute right-2.5 top-2.5 flex h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(56,189,248,0.95)]" />
            )}
            <span className="flex items-center gap-2">
              {timerRunning && (
                <span className="kh-beacon h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
              )}
              <span
                className={`font-mono tabular-nums font-black text-3xl sm:text-4xl tracking-tight ${
                  timerRunning ? "text-emerald-300" : "text-slate-100"
                }`}
              >
                {formatTimerClock(timerElapsedSeconds)}
              </span>
            </span>
            {timerTargetSeconds > 0 ? (
              <span
                className={`mt-1 text-[10px] font-mono tabular-nums ${
                  timerElapsedSeconds >= timerTargetSeconds
                    ? "text-emerald-400 font-bold"
                    : "text-slate-400"
                }`}
              >
                {timerElapsedSeconds >= timerTargetSeconds
                  ? t.learning.timerTargetReached
                  : `${t.learning.timerRemainingLabel} ${formatTimerClock(
                      timerTargetSeconds - timerElapsedSeconds
                    )}`}
              </span>
            ) : (
              <span className="mt-1 text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                {t.learning.timerElapsedHint}
              </span>
            )}
            {timerTargetSeconds > 0 && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${
                    timerElapsedSeconds >= timerTargetSeconds
                      ? "bg-emerald-500"
                      : "bg-gradient-to-r from-blue-500 to-cyan-400"
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((timerElapsedSeconds / timerTargetSeconds) * 100)
                    )}%`,
                  }}
                />
              </div>
            )}
          </div>

          <div className="grid flex-1 grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
            <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {t.learning.timerModeLabel}
              </span>
              <SegmentedTabs
                value={timerMode}
                onChange={setTimerMode}
                size="sm"
                className="inline-flex flex-wrap gap-1"
                options={[
                  { id: "pomodoro", label: t.learning.timerModePomodoro },
                  { id: "deep", label: t.learning.timerModeDeep },
                  { id: "free", label: t.learning.timerModeFree },
                ]}
              />
            </div>

            <Field label={t.learning.timerSelectCourse}>
              <Select
                value={timerCourseId}
                onChange={(event) => {
                  setTimerCourseId(event.target.value);
                  setTimerNoteId("");
                }}
                className="!py-1.5 !text-xs"
              >
                <option value="">{t.learning.selectCoursePlaceholder}</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code ? `[${c.code}] ` : ""}
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t.learning.timerNoteLabel}>
              <Select
                value={timerNoteId}
                onChange={(event) => setTimerNoteId(event.target.value)}
                disabled={timerNotesForCourse.length === 0}
                className="!py-1.5 !text-xs"
              >
                <option value="">{t.learning.timerNoNote}</option>
                {timerNotesForCourse.map((n) => (
                  <option key={n.id} value={n.id}>
                    {t.learning.meetingPrefix(n.meeting_number ?? "?")}:{" "}
                    {(n.unclear_points ?? "").slice(0, 50)}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Field label={t.learning.fieldTopicCovered}>
                <Input
                  value={timerTopic}
                  onChange={(event) => setTimerTopic(event.target.value)}
                  placeholder={t.learning.timerTopicPlaceholder}
                  className="!py-1.5 !text-xs"
                />
              </Field>
            </div>

            <div className="sm:col-span-2 grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:justify-end gap-2">
              {timerRunning ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={pauseTimer}
                  className="!text-xs min-h-11 sm:min-h-0"
                >
                  <Pause size={13} /> {t.learning.timerPauseBtn}
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={startTimer}
                  disabled={courses.length === 0}
                  className="!text-xs min-h-11 sm:min-h-0"
                >
                  <Play size={13} />{" "}
                  {timerAccumulatedSeconds > 0
                    ? t.learning.timerResumeBtn
                    : t.learning.timerStartBtn}
                </Button>
              )}
              <Button
                type="button"
                variant="secondary"
                onClick={resetTimer}
                disabled={!timerRunning && timerAccumulatedSeconds === 0}
                className="!text-xs min-h-11 sm:min-h-0"
              >
                <RotateCcw size={13} /> {t.learning.timerResetBtn}
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={logTimerSession}
                disabled={timerSaving || timerElapsedSeconds < 30}
                className="!text-xs col-span-2 sm:col-span-1 min-h-11 sm:min-h-0"
              >
                {timerSaving ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={13} />
                )}{" "}
                {t.learning.timerFinishBtn}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* WEEKEND DEFICIT RADAR */}
      {!loading && deficitCourses.length > 0 && (
        <div
          className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isWeekendWindow
              ? "border-amber-500/40 bg-amber-950/25"
              : "border-slate-800 bg-[#0B1120]"
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                isWeekendWindow
                  ? "bg-amber-500/15 border-amber-500/30 text-amber-400"
                  : "bg-blue-500/15 border-blue-500/30 text-blue-400"
              }`}
            >
              {isWeekendWindow ? <Flame size={17} /> : <Clock size={17} />}
            </div>
            <div>
              <p className={`text-xs font-bold ${isWeekendWindow ? "text-amber-300" : "text-slate-100"}`}>
                {isWeekendWindow ? t.learning.weekendRadarTitle : t.learning.normalRadarTitle}
              </p>
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                {t.learning.radarDesc(
                  deficitCourses.length,
                  deficitCourses[0].course.name,
                  formatHours(deficitCourses[0].deficitMins)
                )}
              </p>
            </div>
          </div>
          <Button
            variant={isWeekendWindow ? "primary" : "secondary"}
            onClick={() => openLogModal({ courseId: deficitCourses[0].course.id })}
            className="!text-xs shrink-0"
          >
            {t.learning.catchUpBtn(deficitCourses[0].course.code || t.learning.defaultCourseName)}{" "}
            <ArrowRight size={13} />
          </Button>
        </div>
      )}

      {/* COURSE STUDY QUOTA GRID */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            {t.learning.courseQuotaSectionTitle}
          </h3>
          <Link href="/academics" className="text-xs font-semibold text-blue-400 hover:underline">
            {t.learning.manageCatalogLink}
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400 py-8 text-center">{t.learning.loadingDeck}</p>
        ) : courses.length === 0 ? (
          <EmptyState
            icon={<BookOpenCheck size={24} />}
            title={t.learning.noCoursesTitle}
            text={t.learning.noCoursesDesc}
            action={
              <Link href="/academics">
                <Button>{t.learning.openCatalogBtn}</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => {
              const color = getCourseColor(c.color);
              const targetHours = c.weekly_study_target_hours ?? 2;
              const targetMinutes = targetHours * 60;
              const loggedMinutes = weeklyMinutesByCourse.get(c.id) ?? 0;
              const pct =
                targetMinutes > 0
                  ? Math.min(100, Math.round((loggedMinutes / targetMinutes) * 100))
                  : 100;
              const isMet = targetMinutes > 0 && loggedMinutes >= targetMinutes;
              const deficitMinutes = Math.max(0, targetMinutes - loggedMinutes);
              const courseDoubts = unresolvedNotes.filter(
                (n) =>
                  n.course_id === c.id ||
                  n.course.trim().toLowerCase() === c.name.trim().toLowerCase()
              ).length;

              return (
                <Card
                  key={c.id}
                  className={`flex flex-col justify-between border-t-4 ${color.topAccent} ${color.glowRing} transition`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`rounded px-2 py-0.5 text-[11px] font-bold font-mono tabular-nums ${color.badgeBg} ${color.badgeText} border ${color.badgeBorder}`}>
                          {c.credits} {t.common.sks}
                        </span>
                        {c.code && (
                          <span className="text-[11px] font-mono text-slate-400 uppercase">
                            {c.code}
                          </span>
                        )}
                      </div>
                      <Badge color={isMet ? "emerald" : loggedMinutes === 0 ? "amber" : "blue"}>
                        {isMet
                          ? t.learning.courseTargetMet
                          : t.learning.courseDeficit(formatHours(deficitMinutes))}
                      </Badge>
                    </div>

                    <h4 className="text-sm font-bold text-slate-100 leading-snug mb-1">
                      {c.name}
                    </h4>
                    <p className="text-[11px] text-slate-400 mb-3">
                      {c.lecturer || t.learning.lecturerUnset}
                    </p>

                    {/* Progress bar */}
                    <div className="rounded-lg border border-slate-800/90 bg-[#0B1120] p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                        <span className="text-slate-300 font-semibold">
                          {formatHours(loggedMinutes)} / {Number.isInteger(targetHours) ? `${targetHours}.0` : targetHours} {t.common.hours}
                        </span>
                        <span className={isMet ? "text-emerald-400 font-bold" : "text-blue-400 font-bold"}>
                          {pct}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ease-out ${
                            isMet
                              ? "bg-gradient-to-r from-emerald-500 to-teal-300"
                              : "bg-gradient-to-r from-blue-600 to-cyan-400"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                        <span>{t.learning.weeklyTargetLabel}</span>
                        <div className="flex items-center gap-1.5 font-mono">
                          <button
                            type="button"
                            onClick={() => updateWeeklyTarget(c.id, targetHours - 1)}
                            disabled={targetHours <= 0}
                            className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                            aria-label={t.learning.decreaseTargetAria}
                          >
                            -1
                          </button>
                          <span className="text-slate-200 font-semibold">
                            {targetHours}{t.common.hoursShort}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateWeeklyTarget(c.id, targetHours + 1)}
                            className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300 hover:bg-slate-700 cursor-pointer"
                            aria-label={t.learning.increaseTargetAria}
                          >
                            +1
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <HelpCircle size={12} className={courseDoubts > 0 ? "text-amber-400" : "text-slate-400"} />
                      {courseDoubts > 0
                        ? t.learning.unresolvedCountText(courseDoubts)
                        : t.learning.noUnresolvedText}
                    </span>
                    <Button
                      variant="secondary"
                      onClick={() => openLogModal({ courseId: c.id })}
                      className="!text-xs !py-1 !px-2.5"
                    >
                      <Plus size={13} /> {t.learning.logSessionShortBtn}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* BOTTOM SPLIT: UNCLEAR POINTS QUEUE + RECENT STUDY LOGS (1:1 stretched height) */}
      <div
        data-testid="study-deck-bottom-grid"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        {/* Left: Lecture Notes Unclear Points Queue */}
        <Card
          data-testid="study-deck-left-card"
          className="lg:col-span-5 !p-4 sm:!p-5 h-full flex flex-col justify-between gap-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5 shrink-0">
            <div className="flex items-start sm:items-center gap-2 min-w-0">
              <HelpCircle size={16} className="text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
              <div className="min-w-0">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100 leading-snug">
                  {t.learning.unresolvedQueueTitle}
                </h3>
                <p className="text-[11px] text-slate-400 leading-snug">
                  {t.learning.unresolvedQueueSubtitle}
                </p>
              </div>
            </div>
            <Badge color={unresolvedNotes.length > 0 ? "amber" : "emerald"} className="self-start sm:self-center">
              {t.learning.openCountBadge(unresolvedNotes.length)}
            </Badge>
          </div>

          {unresolvedNotes.length === 0 ? (
            <div className="flex-1 flex flex-col justify-center min-h-[160px]">
              <EmptyState
                className="flex-1"
                icon={<CheckCircle2 size={20} className="text-emerald-400" />}
                text={t.learning.unresolvedEmptyText}
              />
            </div>
          ) : (
            <div className="flex-1 min-h-[160px] max-h-[360px] overflow-y-auto pr-1 space-y-2.5 [scrollbar-width:thin] [scrollbar-color:#334155_transparent]">
              {unresolvedNotes.map((note) => {
                const courseObj = courses.find(
                  (c) =>
                    c.id === note.course_id ||
                    c.name.trim().toLowerCase() === note.course.trim().toLowerCase()
                );
                return (
                  <div
                    key={note.id}
                    className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-amber-300 truncate">
                        {courseObj?.name ?? note.course}
                        {note.meeting_number ? ` · ${t.learning.meetingNumber(note.meeting_number)}` : ""}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        {note.note_date ?? ""}
                      </span>
                    </div>
                    {note.topic && (
                      <p className="text-xs font-semibold text-slate-100">{note.topic}</p>
                    )}
                    <p className="text-xs text-amber-100/90 leading-relaxed">
                      {note.unclear_points}
                    </p>
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <Button
                        variant="ghost"
                        onClick={() =>
                          handleAnalyzeWithAi(note, courseObj?.name ?? note.course)
                        }
                        className="!text-[11px] !py-1 !px-2.5 border border-violet-500/30 bg-violet-950/30 text-violet-200 hover:bg-violet-900/50"
                      >
                        <Bot size={12} className="text-violet-400" /> {t.ai.copilot.analyzeBtn}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => openLogModal({ courseId: courseObj?.id, note })}
                        className="!text-[11px] !py-1 !px-2.5"
                      >
                        <Sparkles size={12} className="text-amber-400" /> {t.learning.studyAndResolveBtn}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Right: Study Sessions Log */}
        <Card
          data-testid="study-deck-right-card"
          className="lg:col-span-7 !p-4 sm:!p-5 h-full flex flex-col justify-between gap-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-slate-800 pb-2.5 shrink-0">
            <div className="flex items-start sm:items-center gap-2 min-w-0">
              <Clock size={16} className="text-blue-400 shrink-0 mt-0.5 sm:mt-0" />
              <div className="min-w-0">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100 leading-snug">
                  {t.learning.sessionHistoryTitle}
                </h3>
                <p className="text-[11px] text-slate-400 leading-snug">
                  {t.learning.sessionHistorySubtitle}
                </p>
              </div>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
              {t.learning.sessionsThisWeek(quotaSummary.weekSessionCount)}
            </span>
          </div>

          {visibleSessions.length === 0 ? (
            <div className="flex-1 flex flex-col justify-center min-h-[160px]">
              <EmptyState
                className="flex-1"
                icon={<BookOpenCheck size={22} />}
                text={t.learning.sessionsEmptyText}
                action={
                  <Button onClick={() => openLogModal()} disabled={courses.length === 0}>
                    <Plus size={14} /> {t.learning.logFirstSessionBtn}
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="flex-1 min-h-[160px] max-h-[360px] overflow-y-auto pr-1 space-y-2.5 [scrollbar-width:thin] [scrollbar-color:#334155_transparent]">
              {visibleSessions.slice(0, 15).map((s) => {
                const courseObj = courses.find((c) => c.id === s.course_id);
                const color = getCourseColor(courseObj?.color);
                return (
                  <div
                    key={s.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-slate-800 bg-[#0B1120] p-3 hover:border-slate-700 transition"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${color.dot} shrink-0`} />
                        <span className="text-xs font-bold text-slate-100 truncate">
                          {courseObj?.name ?? t.learning.defaultCourseName}
                        </span>
                        <Badge color="blue">
                          {s.duration_minutes} {t.common.minutesShort}
                        </Badge>
                        <Badge color={s.source === "activity_tracker" ? "sky" : "zinc"}>
                          {s.source === "activity_tracker"
                            ? t.learning.sourceTracker
                            : t.learning.sourceManual}
                        </Badge>
                        {s.is_unclear_resolved && (
                          <Badge color="emerald">{t.learning.resolvedBadge}</Badge>
                        )}
                      </div>
                      <p className="text-xs font-medium text-slate-200">{s.topic_covered}</p>
                      {s.notes && (
                        <p className="text-[11px] text-slate-400 line-clamp-2">{s.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 border-t border-slate-800/70 pt-2 sm:border-0 sm:pt-0">
                      <span className="text-[11px] font-mono tabular-nums text-slate-400">
                        {s.study_date}
                      </span>
                      <button
                        onClick={() => setConfirmDeleteId(s.id)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-950/40 hover:text-rose-400 transition cursor-pointer"
                        title={t.learning.deleteSessionTitle}
                        aria-label={t.learning.deleteSessionTitle}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* MODAL LOG BELAJAR MANDIRI */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t.learning.modalTitle}
      >
        <form onSubmit={saveSession} className="space-y-3.5">
          <Field label={t.learning.fieldCourse}>
            <Select
              required
              value={form.course_id}
              onChange={(e) =>
                setForm({ ...form, course_id: e.target.value, lecture_note_id: "" })
              }
            >
              <option value="">{t.learning.selectCoursePlaceholder}</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code ? `[${c.code}] ` : ""}{c.name} ({c.credits} {t.common.sks})
                </option>
              ))}
            </Select>
          </Field>

          {courseNotesForModal.length > 0 && (
            <Field label={t.learning.fieldLinkNote}>
              <Select
                value={form.lecture_note_id}
                onChange={(e) => {
                  const nid = e.target.value;
                  const note = courseNotesForModal.find((n) => n.id === nid);
                  setForm({
                    ...form,
                    lecture_note_id: nid,
                    topic_covered: note
                      ? `${t.learning.studyTopicPrefix} ${note.topic || note.unclear_points?.slice(0, 60) || ""}`
                      : form.topic_covered,
                    is_unclear_resolved: Boolean(nid),
                  });
                }}
              >
                <option value="">{t.learning.noNoteLinked}</option>
                {courseNotesForModal.map((n) => (
                  <option key={n.id} value={n.id}>
                    {t.learning.meetingPrefix(n.meeting_number ?? "?")}: {(n.unclear_points ?? "").slice(0, 65)}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t.learning.fieldStudyDate}>
              <Input
                type="date"
                required
                value={form.study_date}
                onChange={(e) => setForm({ ...form, study_date: e.target.value })}
              />
            </Field>
            <Field label={t.learning.fieldDurationMinutes}>
              <Input
                type="number"
                min={5}
                max={960}
                step={5}
                required
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
              />
            </Field>
          </div>

          <Field label={t.learning.fieldTopicCovered}>
            <Input
              required
              value={form.topic_covered}
              onChange={(e) => setForm({ ...form, topic_covered: e.target.value })}
              placeholder={t.learning.topicPlaceholder}
            />
          </Field>

          <Field label={t.learning.fieldSummaryNotes}>
            <Textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder={t.learning.summaryPlaceholder}
            />
          </Field>

          <label className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0B1120] p-2.5 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_unclear_resolved}
              onChange={(e) => setForm({ ...form, is_unclear_resolved: e.target.checked })}
              className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
            />
            <span>{t.learning.markResolvedCheckbox}</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? t.common.saving : t.learning.saveSessionBtn}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title={t.learning.deleteConfirmTitle}
        description={t.learning.deleteConfirmDesc}
        confirmLabel={t.learning.deleteConfirmBtn}
        onConfirm={async () => {
          if (confirmDeleteId) await deleteSession(confirmDeleteId);
        }}
      />

      {/* AI Study Copilot Modal (Opsi A) */}
      <Modal
        open={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        title={t.ai.copilot.modalTitle}
      >
        <div className="space-y-3.5">
          {copilotNote && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 space-y-1">
              <p className="text-[11px] font-bold text-amber-300">
                {copilotCourseName}
                {copilotNote.topic ? ` · ${copilotNote.topic}` : ""}
              </p>
              <p className="text-xs text-amber-100/90 leading-relaxed">
                {copilotNote.unclear_points}
              </p>
            </div>
          )}

          {copilotLoading && (
            <div className="flex flex-col items-center justify-center gap-2.5 py-8 text-xs text-slate-300">
              <Loader2 size={22} className="animate-spin text-violet-400" />
              <span>{t.ai.copilot.loadingText}</span>
            </div>
          )}

          {copilotError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 p-3.5 text-xs text-rose-200 space-y-2">
              <p>{copilotError}</p>
              <Link
                href="/settings"
                className="inline-flex items-center gap-1 text-blue-300 font-semibold hover:underline"
              >
                {t.ai.goToSettings} <ArrowRight size={12} />
              </Link>
            </div>
          )}

          {copilotResult && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-3 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-300">
                  {t.ai.copilot.conceptTitle}
                </p>
                <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                  {copilotResult.conceptExplanation}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-3 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  {t.ai.copilot.analogyTitle}
                </p>
                <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                  {copilotResult.practicalAnalogy}
                </p>
              </div>

              {copilotResult.twoHourChecklist.length > 0 && (
                <div className="rounded-xl border border-violet-500/30 bg-violet-950/15 p-3 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-violet-300">
                    {t.ai.copilot.checklistTitle}
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-200">
                    {copilotResult.twoHourChecklist.map((step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 size={13} className="text-violet-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                <span className="text-[10px] text-slate-400 font-mono">
                  {t.ai.copilot.poweredBy(copilotResult.provider, copilotResult.model)}
                </span>
                <div className="flex items-center justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => setCopilotOpen(false)}>
                    {t.common.cancel}
                  </Button>
                  {copilotNote && (
                    <Button
                      type="button"
                      onClick={() => {
                        const targetNote = copilotNote;
                        setCopilotOpen(false);
                        openLogModal({ courseId: targetNote.course_id ?? undefined, note: targetNote });
                      }}
                    >
                      <Sparkles size={13} /> {t.ai.copilot.applyToSessionBtn}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
