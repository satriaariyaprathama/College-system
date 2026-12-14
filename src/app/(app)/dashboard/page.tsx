"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { useLanguage } from "@/context/LanguageContext";
import { useUserPrefs } from "@/context/UserPrefsContext";
import { Badge, Button, Card, EmptyState, Input, TactileSurface, Textarea, useToast } from "@/components/ui";
import type {
  Task,
  Course,
  LectureNote,
  DpaGuidance,
  SubmissionState,
  CourseStudySession,
} from "@/lib/types";
import { computeAcademicHeuristic, evaluateUadAttendance } from "@/lib/heuristic";
import type { HeuristicEvidence } from "@/lib/heuristic";
import {
  evaluateSksWorkload,
  calculateCoursesGpa,
  calculateCumulativeSks,
  resolveSemesterTargetGpa,
  DEFAULT_SEMESTER_SKS,
  getRoadmapConfig,
  fetchSyncedRoadmapConfig,
} from "@/lib/gpa";
import { getCourseColor } from "@/lib/course-colors";
import {
  getWibDateKey,
  getWibDayOfWeek,
  getWibMondayKey,
  getWibSundayKey,
  parseDeadline,
  toDate,
} from "@/lib/date";
import { sanitizeUrl } from "@/lib/utils";
import {
  AiServiceError,
  generateStrategicAnalysis,
  type StrategicAnalysisResult,
} from "@/lib/aiService";
import { addDays, subDays, format } from "date-fns";
import { enUS, id as idLocale } from "date-fns/locale";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Bot,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  GraduationCap,
  Loader2,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

export default function DashboardPage() {
  const supabase = createClient();
  const toast = useToast();
  const { currentSemesterId, currentSemester } = useSemesters();
  const { lang, t } = useLanguage();
  const { prefs } = useUserPrefs();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [notes, setNotes] = useState<Pick<LectureNote, "id" | "course_id" | "course">[]>([]);
  const [dpaGuidances, setDpaGuidances] = useState<DpaGuidance[]>([]);
  const [studySessions, setStudySessions] = useState<
    Pick<CourseStudySession, "course_id" | "duration_minutes">[]
  >([]);
  const [roadmapSks, setRoadmapSks] = useState<Record<number, number>>(DEFAULT_SEMESTER_SKS);
  const [roadmapIpk, setRoadmapIpk] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [targetDate, setTargetDate] = useState<Date>(() => new Date());
  const [strategistLoading, setStrategistLoading] = useState(false);
  const [strategistResult, setStrategistResult] = useState<StrategicAnalysisResult | null>(null);
  const [strategistError, setStrategistError] = useState<string | null>(null);
  const [strategistSaved, setStrategistSaved] = useState<Set<number>>(new Set());
  const [userId, setUserId] = useState("");
  const [dpaEditing, setDpaEditing] = useState<number | null>(null);
  const [dpaSaving, setDpaSaving] = useState(false);
  const [dpaDraft, setDpaDraft] = useState({ guidance_date: "", notes: "" });

  const dateLocale = lang === "id" ? idLocale : enUS;

  const submissionOptions: { id: SubmissionState; label: string }[] = useMemo(
    () => [
      { id: "not_started", label: t.submissionStates.not_started },
      { id: "drafting", label: t.submissionStates.drafting },
      { id: "ready_to_upload", label: t.submissionStates.ready_to_upload },
      { id: "submitted", label: t.submissionStates.submitted },
    ],
    [t]
  );

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    setUserId(user.id);
    const localRoadmap = getRoadmapConfig(user.id);
    setRoadmapSks(localRoadmap.sks);
    setRoadmapIpk(localRoadmap.ipk);

    let taskQuery = supabase
      .from("tasks")
      .select("*")
      .order("due_date", { ascending: true, nullsFirst: false });
    let courseQuery = supabase
      .from("courses")
      .select("*")
      .order("start_time", { ascending: true, nullsFirst: false });
    let noteQuery = supabase
      .from("lecture_notes")
      .select("id, course_id, course");
    let dpaQuery = supabase
      .from("dpa_guidance")
      .select("*")
      .order("meeting_number", { ascending: true });

    if (currentSemesterId) {
      taskQuery = taskQuery.eq("semester_id", currentSemesterId);
      courseQuery = courseQuery.eq("semester_id", currentSemesterId);
      noteQuery = noteQuery.eq("semester_id", currentSemesterId);
      dpaQuery = dpaQuery.eq("semester_id", currentSemesterId);
    }

    const weekStart = getWibMondayKey();
    const weekEnd = getWibSundayKey();

    const [
      syncedRoadmap,
      { data: profile },
      { data: tData, error: tErr },
      { data: cData, error: cErr },
      { data: nData, error: nErr },
      { data: dpaData, error: dpaErr },
      { data: ssData },
    ] = await Promise.all([
      fetchSyncedRoadmapConfig(
        supabase,
        user.id,
        user.user_metadata?.graduation_roadmap
      ),
      supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle(),
      taskQuery,
      courseQuery,
      noteQuery,
      dpaQuery,
      supabase
        .from("course_study_sessions")
        .select("course_id, duration_minutes")
        .gte("study_date", weekStart)
        .lte("study_date", weekEnd),
    ]);

    setRoadmapSks(syncedRoadmap.sks);
    setRoadmapIpk(syncedRoadmap.ipk);
    setName(profile?.full_name?.split(" ")[0] ?? "");

    if (tErr) toast.error(`${t.dashboard.toastTaskLoadErr}: ${tErr.message}`);
    if (cErr) toast.error(`${t.dashboard.toastCourseLoadErr}: ${cErr.message}`);
    if (nErr) toast.error(`${t.dashboard.toastNoteLoadErr}: ${nErr.message}`);
    if (dpaErr) toast.error(`${t.dashboard.toastDpaLoadErr}: ${dpaErr.message}`);

    setTasks((tData as Task[]) ?? []);
    setCourses((cData as Course[]) ?? []);
    setNotes((nData as Pick<LectureNote, "id" | "course_id" | "course">[]) ?? []);
    setDpaGuidances((dpaData as DpaGuidance[]) ?? []);
    setStudySessions(
      (ssData as Pick<CourseStudySession, "course_id" | "duration_minutes">[]) ?? []
    );
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSemesterId]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const heuristic = useMemo(() => {
    return computeAcademicHeuristic({
      tasks,
      courses,
      notes,
      dpaGuidances,
      targetDate,
      lang,
    });
  }, [tasks, courses, notes, dpaGuidances, targetDate, lang]);

  const criticalTasks = useMemo(() => {
    const targetMs = targetDate.getTime();
    return tasks
      .filter((tItem) => {
        if (tItem.status === "done") return false;
        if (!tItem.due_date)
          return tItem.source === "elearning" && tItem.submission_state !== "submitted";
        const due = parseDeadline(tItem.due_date);
        const diffMs = due.getTime() - targetMs;
        const isPast = diffMs < 0;
        const isNear = diffMs >= 0 && diffMs <= 48 * 60 * 60 * 1000;
        const isElearningPending =
          tItem.source === "elearning" && tItem.submission_state !== "submitted";
        return isPast || isNear || isElearningPending;
      })
      .slice(0, 6);
  }, [tasks, targetDate]);

  const targetDay = getWibDayOfWeek(targetDate);
  const classesToday = useMemo(() => {
    return courses.filter((c) => c.day_of_week === targetDay);
  }, [courses, targetDay]);

  const attendanceAlerts = useMemo(() => {
    return courses.filter((c) => {
      const att = evaluateUadAttendance(c.absent_count, c.total_meetings, lang);
      return att.tier !== "safe";
    });
  }, [courses, lang]);

  const studyTelemetry = useMemo(() => {
    const activeIds = new Set(courses.map((c) => c.id));
    const targetMins = courses.reduce(
      (acc, c) => acc + (c.weekly_study_target_hours ?? 2) * 60,
      0
    );
    const loggedMins = studySessions
      .filter((s) => activeIds.has(s.course_id))
      .reduce((acc, s) => acc + (s.duration_minutes || 0), 0);
    const pct = targetMins > 0 ? Math.min(100, Math.round((loggedMins / targetMins) * 100)) : 0;
    return {
      loggedHours: (Math.round((loggedMins / 60) * 10) / 10).toFixed(1),
      targetHours: (Math.round((targetMins / 60) * 10) / 10).toFixed(1),
      pct,
    };
  }, [courses, studySessions]);

  async function handleRunStrategist() {
    setStrategistLoading(true);
    setStrategistError(null);
    setStrategistSaved(new Set());
    try {
      const attendanceRisks = attendanceAlerts.map((c) => {
        const att = evaluateUadAttendance(c.absent_count, c.total_meetings, lang);
        return {
          course: c.name,
          absentCount: att.absentCount,
          maxAllowed: att.maxAllowedAbsent,
          attendancePercent: att.attendancePercent,
        };
      });
      const urgentTasks = criticalTasks.slice(0, 5).map((taskItem) => ({
        title: taskItem.title,
        course:
          courses.find((c) => c.id === taskItem.course_id)?.name ??
          taskItem.course ??
          "General",
        dueDate: taskItem.due_date,
        source: taskItem.source,
        submissionState: taskItem.submission_state,
      }));
      const res = await generateStrategicAnalysis({
        heuristicScore: heuristic.score,
        heuristicStatus: heuristic.status,
        overdueCount: heuristic.metrics.overdueTasks,
        pendingUploadsCount: heuristic.metrics.pendingUploads,
        attendanceRisks,
        urgentTasks,
        studyLoggedHours: studyTelemetry.loggedHours,
        studyTargetHours: studyTelemetry.targetHours,
        studyPct: studyTelemetry.pct,
        lang,
        program: prefs.program,
        university: prefs.university,
        userId: userId || undefined,
      });
      setStrategistResult(res);
    } catch (err) {
      if (err instanceof AiServiceError && err.code === "NO_API_KEY") {
        setStrategistError(t.ai.noKeyHint);
      } else {
        setStrategistError(err instanceof Error ? err.message : t.ai.genericError);
      }
    } finally {
      setStrategistLoading(false);
    }
  }

  async function addStrategistTask(item: StrategicAnalysisResult["priorities"][number], index: number) {
    if (!currentSemesterId) {
      toast.error(t.academics.toastSelectSemester);
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error(t.common.sessionExpired);
      return;
    }

    const { data, error } = await supabase
      .from("tasks")
      .insert({
        user_id: user.id,
        semester_id: currentSemesterId,
        title: item.action.slice(0, 140),
        description: item.reason || null,
        priority: item.urgency,
        source: "personal",
        status: "planned",
        submission_state: "not_started",
      })
      .select()
      .single();

    if (error) {
      toast.error(`${t.dashboard.toastStrategyTaskErr}: ${error.message}`);
      return;
    }

    if (data) setTasks((prev) => [...prev, data as Task]);
    setStrategistSaved((prev) => new Set(prev).add(index));
    toast.success(t.dashboard.toastStrategyTaskAdded);
  }

  async function adjustCourseAbsence(course: Course, delta: number) {
    const total = Math.max(1, course.total_meetings || 14);
    const nextCount = Math.max(0, Math.min(total, (course.absent_count || 0) + delta));
    if (nextCount === (course.absent_count || 0)) return;

    const { error } = await supabase
      .from("courses")
      .update({ absent_count: nextCount })
      .eq("id", course.id);

    if (error) {
      toast.error(`${t.dashboard.toastAbsentErr}: ${error.message}`);
      return;
    }

    setCourses((prev) =>
      prev.map((c) => (c.id === course.id ? { ...c, absent_count: nextCount } : c))
    );

    const status = evaluateUadAttendance(nextCount, total, lang);
    if (status.tier === "cekal") {
      toast.error(t.academics.toastCekalAlert(course.name, nextCount));
    } else if (status.tier === "limit") {
      toast.info(t.academics.toastLimitAlert(course.name));
    }
  }

  function openDpaEditor(meetingNumber: number) {
    const record = dpaGuidances.find((d) => d.meeting_number === meetingNumber);
    setDpaDraft({ guidance_date: record?.guidance_date ?? "", notes: record?.notes ?? "" });
    setDpaEditing(meetingNumber);
  }

  async function saveDpaDetails(meetingNumber: number) {
    if (!currentSemesterId) {
      toast.error(t.academics.toastSelectSemester);
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error(t.common.sessionExpired);
      return;
    }

    setDpaSaving(true);
    const existing = dpaGuidances.find((d) => d.meeting_number === meetingNumber);
    const payload = {
      guidance_date: dpaDraft.guidance_date || null,
      notes: dpaDraft.notes.trim() || null,
    };

    if (existing) {
      const { data, error } = await supabase
        .from("dpa_guidance")
        .update(payload)
        .eq("id", existing.id)
        .select()
        .single();
      setDpaSaving(false);
      if (error) {
        toast.error(`${t.dashboard.toastDpaDetailsErr}: ${error.message}`);
        return;
      }
      if (data) {
        setDpaGuidances((prev) =>
          prev.map((d) => (d.id === existing.id ? (data as DpaGuidance) : d))
        );
      }
    } else {
      const { data, error } = await supabase
        .from("dpa_guidance")
        .insert({
          user_id: user.id,
          semester_id: currentSemesterId,
          meeting_number: meetingNumber,
          topic: t.dashboard.dpaTopics[meetingNumber - 1],
          is_completed: false,
          ...payload,
        })
        .select()
        .single();
      setDpaSaving(false);
      if (error) {
        toast.error(`${t.dashboard.toastDpaDetailsErr}: ${error.message}`);
        return;
      }
      if (data) setDpaGuidances((prev) => [...prev, data as DpaGuidance]);
    }

    setDpaEditing(null);
    toast.success(t.dashboard.toastDpaDetailsSaved);
  }

  function scrollToCriticalAssignments() {
    document
      .getElementById("critical-assignments")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderEvidenceAction(ev: HeuristicEvidence) {
    if (ev.severity === "positive") return null;
    if (ev.category === "attendance") {
      return (
        <Link
          href="/academics?tab=attendance"
          className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-blue-300 hover:underline"
        >
          {t.dashboard.evidenceActionAttendance} <ArrowRight size={10} />
        </Link>
      );
    }
    if (ev.category === "pacing") {
      return (
        <Link
          href="/learning"
          className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-blue-300 hover:underline"
        >
          {t.dashboard.evidenceActionStudy} <ArrowRight size={10} />
        </Link>
      );
    }
    return (
      <button
        type="button"
        onClick={scrollToCriticalAssignments}
        className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-blue-300 hover:underline cursor-pointer"
      >
        {t.dashboard.evidenceActionTasks} <ArrowRight size={10} />
      </button>
    );
  }

  async function updateSubmissionState(taskId: string, submission_state: SubmissionState) {
    const { error } = await supabase
      .from("tasks")
      .update({ submission_state })
      .eq("id", taskId);

    if (error) {
      toast.error(`${t.dashboard.toastSubUpdateErr}: ${error.message}`);
      return;
    }

    setTasks((prev) =>
      prev.map((taskItem) =>
        taskItem.id === taskId ? { ...taskItem, submission_state } : taskItem
      )
    );
    toast.success(t.dashboard.toastSubUpdated);
  }

  async function toggleTaskDone(taskId: string, currentStatus: string) {
    const nextStatus = currentStatus === "done" ? "inbox" : "done";
    const completedAt = nextStatus === "done" ? new Date().toISOString() : null;
    const { error } = await supabase
      .from("tasks")
      .update({
        status: nextStatus,
        completed_at: completedAt,
      })
      .eq("id", taskId);

    if (error) {
      toast.error(`${t.dashboard.toastTaskUpdateErr}: ${error.message}`);
      return;
    }

    setTasks((prev) =>
      prev.map((taskItem) =>
        taskItem.id === taskId
          ? {
              ...taskItem,
              status: nextStatus as Task["status"],
              completed_at: completedAt,
            }
          : taskItem
      )
    );
    toast.success(
      nextStatus === "done" ? t.dashboard.toastTaskDone : t.dashboard.toastTaskReopened
    );
  }

  async function toggleDpaMeeting(meetingNumber: number, currentCompleted: boolean) {
    if (!currentSemesterId) return;

    const existing = dpaGuidances.find((d) => d.meeting_number === meetingNumber);
    const nextState = !currentCompleted;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    if (existing) {
      const { error } = await supabase
        .from("dpa_guidance")
        .update({ is_completed: nextState })
        .eq("id", existing.id);

      if (error) {
        toast.error(`${t.dashboard.toastDpaUpdateErr}: ${error.message}`);
        return;
      }

      setDpaGuidances((prev) =>
        prev.map((d) =>
          d.meeting_number === meetingNumber ? { ...d, is_completed: nextState } : d
        )
      );
    } else {
      const { error, data } = await supabase
        .from("dpa_guidance")
        .insert({
          user_id: user.id,
          semester_id: currentSemesterId,
          meeting_number: meetingNumber,
          topic: t.dashboard.dpaTopics[meetingNumber - 1],
          is_completed: nextState,
          guidance_date: getWibDateKey(),
        })
        .select()
        .single();

      if (error) {
        toast.error(`${t.dashboard.toastDpaSaveErr}: ${error.message}`);
        return;
      }

      if (data) {
        setDpaGuidances((prev) => [...prev, data as DpaGuidance]);
      }
    }
    toast.success(t.dashboard.toastDpaUpdated);
  }

  const activeSmtNumber = currentSemester?.semester_number ?? 1;
  const hasActiveCourses = courses.length > 0;
  const actualActiveSks = hasActiveCourses ? heuristic.metrics.totalActiveSks : 0;
  const plannedTargetSks =
    roadmapSks[activeSmtNumber] || DEFAULT_SEMESTER_SKS[activeSmtNumber] || 20;

  const workloadRisk = evaluateSksWorkload(actualActiveSks, activeSmtNumber, lang);
  const coursesGpa = calculateCoursesGpa(courses);
  const targetIpkResolved = resolveSemesterTargetGpa(
    activeSmtNumber,
    roadmapIpk,
    hasActiveCourses ? coursesGpa.gpa : undefined
  );
  const targetIpkValue = targetIpkResolved.formatted;
  const cumulativeSks = calculateCumulativeSks(
    activeSmtNumber,
    actualActiveSks,
    roadmapSks,
    true
  );
  const targetSksGoal = prefs.targetGraduationSks || 144;
  const gradProgressPct = Math.min(100, Math.round((cumulativeSks / targetSksGoal) * 100));

  const institutionParts = [prefs.program, prefs.university].filter(Boolean);
  const semesterSummary = currentSemester
    ? `${currentSemester.academic_year} · ${t.common.semesterLabel} ${currentSemester.semester_number}`
    : t.common.allSemesters;
  const headerMetaText = [...institutionParts, semesterSummary].join(" · ");
  const displayFirstName = prefs.fullName ? prefs.fullName.split(" ")[0] : name;
  const degreeSubtitleText =
    institutionParts.length > 0
      ? t.dashboard.degreeSubtitleWithInfo(institutionParts.join(" · "))
      : t.dashboard.degreeSubtitleDefault;

  const isToday = getWibDateKey(targetDate) === getWibDateKey();

  return (
    <div className="space-y-6">
      {/* Top Header & Flight Deck Badge */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/70 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 border border-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {t.dashboard.liveBadge}
            </span>
            <span className="text-xs text-slate-400">{headerMetaText}</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 mt-1">
            {displayFirstName
              ? t.dashboard.welcomeBack(displayFirstName)
              : t.dashboard.commandCenterTitle}
          </h1>
        </div>

        {/* Time-Travel Stepper Controls */}
        <div className="w-full sm:w-auto flex items-center justify-between rounded-xl border border-slate-800 bg-[#0F172A] p-1.5 shadow-2xs">
          <button
            onClick={() => setTargetDate((prev) => subDays(prev, 1))}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
            title={t.dashboard.prevDay}
            aria-label={t.dashboard.prevDay}
          >
            <ChevronLeft size={16} />
          </button>

          <div className="px-2 text-center min-w-[130px]">
            <p className="text-[11px] font-bold text-slate-100 leading-tight">
              {format(targetDate, "EEEE, d MMM yyyy", { locale: dateLocale })}
            </p>
            <p className="text-[10px] text-slate-400">
              {isToday ? t.dashboard.todaySnapshot : t.dashboard.dateSimulation}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setTargetDate((prev) => addDays(prev, 1))}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
              title={t.dashboard.nextDay}
              aria-label={t.dashboard.nextDay}
            >
              <ChevronRight size={16} />
            </button>

            {!isToday && (
              <button
                onClick={() => setTargetDate(new Date())}
                className="ml-1 flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-700 transition cursor-pointer"
                title={t.dashboard.backToToday}
              >
                <RotateCcw size={11} />
                {t.dashboard.todayBtn}
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400 py-12 text-center">
          {t.dashboard.loadingTelemetry}
        </p>
      ) : (
        <>
          {/* BLOK 1 — TOP TELEMETRY & DAILY RADAR GRID */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
            {/* Left 8 col: Academic Health Telemetry */}
            <div className="lg:col-span-8 flex flex-col">
              <Card interactive className="!p-5 h-full flex flex-col justify-between bg-gradient-to-br from-[#0F172A] via-[#0F172A] to-[#131C31] border-slate-800 shadow-xs">
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3.5 border-b border-slate-800/80 pb-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
                          <Sparkles size={13} />
                        </span>
                        <div className="min-w-0">
                          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-100 leading-snug">
                            {t.dashboard.healthTitle}
                          </h2>
                          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                            {t.dashboard.healthSubtitle}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:flex-col sm:items-end sm:justify-start rounded-xl sm:rounded-none bg-slate-900/90 sm:bg-transparent border border-slate-800 sm:border-0 px-3.5 py-2.5 sm:p-0 shrink-0">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 sm:hidden">
                        {t.dashboard.healthScoreLabel}
                      </span>
                      <div className="flex items-center sm:flex-col sm:items-end gap-2.5 sm:gap-1">
                        <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums tracking-tight text-slate-100 leading-none">
                          {heuristic.score}
                          <span className="text-xs font-normal text-slate-400 ml-0.5">/100</span>
                        </div>
                        <Badge
                          color={
                            heuristic.status === "optimal"
                              ? "emerald"
                              : heuristic.status === "attention"
                              ? "amber"
                              : "red"
                          }
                        >
                          {heuristic.status === "optimal"
                            ? t.dashboard.zoneOptimal
                            : heuristic.status === "attention"
                            ? t.dashboard.zoneAttention
                            : t.dashboard.zoneCritical}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Prescriptive Action Plan */}
                  <div className="mt-4 rounded-xl border border-blue-500/30 bg-blue-950/30 p-3.5 shadow-2xs">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Compass className="text-blue-400 shrink-0 mt-0.5" size={17} />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-100">
                            {t.dashboard.prescriptivePlanLabel}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-300 leading-relaxed font-medium">
                            {heuristic.prescription}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={handleRunStrategist}
                        disabled={strategistLoading}
                        className="shrink-0 !text-xs !py-1.5 !px-3 border-violet-500/40 bg-violet-950/40 text-violet-200 hover:bg-violet-900/60"
                      >
                        {strategistLoading ? (
                          <>
                            <Loader2 size={13} className="animate-spin" />{" "}
                            {t.ai.strategist.analyzingBtn}
                          </>
                        ) : (
                          <>
                            <Bot size={13} className="text-violet-400" />{" "}
                            {strategistResult
                              ? t.ai.strategist.refreshBtn
                              : t.ai.strategist.analyzeBtn}
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Hybrid AI Strategist Output Panel */}
                  {strategistError && (
                    <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-950/25 p-3 text-xs text-rose-200 flex items-center justify-between gap-2">
                      <div>
                        <span>{strategistError}</span>{" "}
                        <Link href="/settings" className="underline text-blue-300 font-semibold ml-1">
                          {t.ai.goToSettings}
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStrategistError(null)}
                        className="text-slate-400 hover:text-slate-200 cursor-pointer"
                        aria-label={t.ai.strategist.dismissBtn}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}

                  {strategistResult && (
                    <div className="mt-3 rounded-xl border border-violet-500/35 bg-violet-950/20 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Bot size={15} className="text-violet-400 shrink-0" />
                          <p className="text-xs font-bold text-violet-200 truncate">
                            {t.ai.strategist.panelTitle}
                          </p>
                          <Badge color="indigo">{strategistResult.model}</Badge>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStrategistResult(null)}
                          className="text-slate-400 hover:text-slate-200 cursor-pointer shrink-0"
                          aria-label={t.ai.strategist.dismissBtn}
                        >
                          <X size={14} />
                        </button>
                      </div>

                      {strategistResult.headline && (
                        <p className="text-xs font-medium text-slate-200 leading-relaxed">
                          {strategistResult.headline}
                        </p>
                      )}

                      {strategistResult.priorities.length > 0 && (
                        <div className="space-y-1.5">
                          {strategistResult.priorities.map((item, idx) => {
                            const isSaved = strategistSaved.has(idx);
                            return (
                              <div
                                key={idx}
                                className="rounded-lg border border-slate-800 bg-[#0B1120]/80 px-2.5 py-2 text-xs flex flex-col gap-1.5"
                              >
                                <div className="flex items-start gap-2">
                                  <Badge
                                    color={
                                      item.urgency === "high"
                                        ? "red"
                                        : item.urgency === "medium"
                                        ? "amber"
                                        : "zinc"
                                    }
                                  >
                                    {item.urgency === "high"
                                      ? t.ai.strategist.urgencyHigh
                                      : item.urgency === "medium"
                                      ? t.ai.strategist.urgencyMedium
                                      : t.ai.strategist.urgencyLow}
                                  </Badge>
                                  <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-slate-100 leading-snug">
                                      {item.action}
                                    </p>
                                    {item.reason && (
                                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                                        {item.reason}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <div className="flex justify-end">
                                  {isSaved ? (
                                    <Badge color="emerald">
                                      <CheckCircle2 size={11} className="mr-1" />{" "}
                                      {t.dashboard.strategyTaskSavedBadge}
                                    </Badge>
                                  ) : (
                                    <Button
                                      type="button"
                                      variant="secondary"
                                      onClick={() => addStrategistTask(item, idx)}
                                      className="!text-[11px] !py-1 !px-2.5"
                                    >
                                      <Plus size={12} /> {t.dashboard.addToTasksBtn}
                                    </Button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {strategistResult.studyFocus && (
                        <div className="rounded-lg border border-cyan-500/25 bg-cyan-950/20 px-2.5 py-2 text-[11px] text-cyan-100">
                          <span className="font-bold text-cyan-300">
                            {t.ai.strategist.studyFocusLabel}:{" "}
                          </span>
                          {strategistResult.studyFocus}
                        </div>
                      )}
                      <div className="flex justify-end pt-0.5">
                        <Link
                          href={`/ai?prompt=${encodeURIComponent(
                            `${strategistResult.headline || ""}\n${strategistResult.studyFocus || ""}`.trim()
                          )}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-950/35 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-200 transition hover:bg-cyan-900/45 hover:text-white active:scale-[0.97]"
                        >
                          <Sparkles size={12} className="text-cyan-400 shrink-0" />
                          {t.ai.copilot.continueInAiHubBtn}
                        </Link>
                      </div>
                    </div>
                  )}

                  {/* Evidence Telemetry */}
                  <div className="mt-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      {t.dashboard.telemetryEvidenceLabel(heuristic.evidence.length)}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {heuristic.evidence.map((ev, idx) => (
                        <div
                          key={idx}
                          className={`rounded-lg border p-2.5 text-xs transition ${
                            ev.severity === "danger"
                              ? "border-rose-500/35 bg-rose-950/35 text-rose-100"
                              : ev.severity === "warning"
                              ? "border-amber-500/35 bg-amber-950/30 text-amber-100"
                              : "border-emerald-500/35 bg-emerald-950/30 text-emerald-100"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-bold text-[11px] mb-0.5">
                            {ev.severity === "danger" && (
                              <AlertCircle size={13} className="text-rose-400 shrink-0" />
                            )}
                            {ev.severity === "warning" && (
                              <AlertTriangle size={13} className="text-amber-400 shrink-0" />
                            )}
                            {ev.severity === "positive" && (
                              <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                            )}
                            <span>{ev.title}</span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-snug">{ev.description}</p>
                          {renderEvidenceAction(ev)}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Quick Key Metrics Strip */}
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5 border-t border-slate-800 pt-3 text-center">
                  <div className="rounded-lg bg-slate-800/60 border border-slate-800 p-2">
                    <p className="text-[10px] text-slate-400 font-medium uppercase">
                      {t.dashboard.metricActiveTasks}
                    </p>
                    <p className="text-base font-bold text-slate-100 font-mono tabular-nums">
                      {heuristic.metrics.activeTasks}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 border border-slate-800 p-2">
                    <p className="text-[10px] text-slate-400 font-medium uppercase">
                      {t.dashboard.metricOverdue}
                    </p>
                    <p
                      className={`text-base font-bold font-mono tabular-nums ${
                        heuristic.metrics.overdueTasks > 0 ? "text-rose-400" : "text-slate-100"
                      }`}
                    >
                      {heuristic.metrics.overdueTasks}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 border border-slate-800 p-2">
                    <p className="text-[10px] text-slate-400 font-medium uppercase">
                      {t.dashboard.metricAttendanceAlert}
                    </p>
                    <p
                      className={`text-base font-bold font-mono tabular-nums ${
                        heuristic.metrics.attendanceAlerts > 0 ? "text-amber-400" : "text-slate-100"
                      }`}
                    >
                      {heuristic.metrics.attendanceAlerts}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 border border-slate-800 p-2">
                    <p className="text-[10px] text-slate-400 font-medium uppercase">
                      {t.dashboard.metricPendingLms}
                    </p>
                    <p
                      className={`text-base font-bold font-mono tabular-nums ${
                        heuristic.metrics.pendingUploads > 0 ? "text-blue-400" : "text-slate-100"
                      }`}
                    >
                      {heuristic.metrics.pendingUploads}
                    </p>
                  </div>
                  <Link
                    href="/learning"
                    className="col-span-2 sm:col-span-1 rounded-lg bg-slate-800/60 border border-slate-800 hover:border-blue-500/40 p-2 transition block"
                  >
                    <p className="text-[10px] text-slate-400 font-medium uppercase">
                      {t.dashboard.metricStudyQuota}
                    </p>
                    <p
                      className={`text-base font-bold font-mono tabular-nums ${
                        studyTelemetry.pct >= 100 ? "text-emerald-400" : "text-cyan-400"
                      }`}
                    >
                      {studyTelemetry.pct}%
                    </p>
                  </Link>
                </div>
              </Card>
            </div>

            {/* Right 4 col: Today's Schedule + 75% Attendance Radar */}
            <div className="lg:col-span-4 flex flex-col gap-5">
              {/* Today's Schedule (SIMERU) */}
              <Card interactive className="!p-4 flex-1 flex flex-col justify-start space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Calendar size={16} className="text-blue-400 shrink-0" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 truncate">
                      {t.dashboard.todayScheduleTitle}
                    </h3>
                  </div>
                  <Link
                    href="/academics"
                    className="text-[11px] font-semibold text-blue-400 hover:underline shrink-0"
                  >
                    {t.dashboard.allCoursesLink}
                  </Link>
                </div>

                {classesToday.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-4 text-center space-y-2.5">
                    <p className="text-xs font-bold text-slate-200">
                      {t.dashboard.noClassTodayTitle}
                    </p>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {t.dashboard.noClassTodayDesc}
                    </p>
                    <Link href="/learning">
                      <Button variant="secondary" className="!text-[11px] !py-1">
                        <BookOpenCheck size={12} className="text-blue-400" />{" "}
                        {t.dashboard.openStudyDeckBtn}
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {classesToday.map((c) => {
                      const safeElearning = sanitizeUrl(c.elearning_url);
                      const safeWa = sanitizeUrl(c.whatsapp_group_url);
                      const color = getCourseColor(c.color);
                      return (
                        <div
                          key={c.id}
                          className={`rounded-xl border border-slate-800 border-l-4 ${color.topAccent.replace(
                            "border-t-",
                            "border-l-"
                          )} bg-[#0B1120] p-3 hover:border-slate-700 transition`}
                        >
                          <div className="flex items-start justify-between gap-1 mb-1">
                            <p className="text-xs font-bold text-slate-100 leading-snug">
                              {c.name}
                            </p>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-bold shrink-0 font-mono tabular-nums ${color.badgeBg} ${color.badgeText} ${color.badgeBorder}`}
                            >
                              {c.credits} {t.common.sks}
                            </span>
                          </div>

                          <div className="space-y-0.5 text-[11px] text-slate-400 mb-2">
                            <p className="flex items-center gap-1 font-mono tabular-nums text-slate-300">
                              <Clock size={12} className="text-blue-400" />
                              {c.start_time?.slice(0, 5)} - {c.end_time?.slice(0, 5)}
                            </p>
                            <p className="flex items-center gap-1">
                              <MapPin size={12} className="text-slate-400" />
                              <span className="truncate">
                                {c.room || t.dashboard.roomUnassigned}
                              </span>
                            </p>
                          </div>

                          {(safeElearning || safeWa) && (
                            <div className="flex items-center gap-1.5">
                              {safeElearning && (
                                <a
                                  href={safeElearning}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex-1 rounded-md bg-slate-800/80 py-1 text-center text-[11px] font-semibold text-blue-400 hover:bg-slate-700 flex items-center justify-center gap-1 transition"
                                >
                                  <ExternalLink size={11} /> {t.dashboard.elearningBtn}
                                </a>
                              )}
                              {safeWa && (
                                <a
                                  href={safeWa}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`rounded-md bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-900/60 flex items-center justify-center gap-1 transition ${
                                    !safeElearning ? "flex-1" : ""
                                  }`}
                                >
                                  <MessageCircle size={11} /> {t.dashboard.waBtn}
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* 75% Attendance Radar */}
              <Card interactive className="!p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ShieldAlert size={16} className="text-amber-400 shrink-0" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 truncate">
                      {t.dashboard.attendanceRadarTitle}
                    </h3>
                  </div>
                  <Link
                    href="/academics?tab=attendance"
                    className="text-[11px] font-semibold text-blue-400 hover:underline shrink-0"
                  >
                    {t.dashboard.manageLink}
                  </Link>
                </div>

                {attendanceAlerts.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-lg bg-emerald-950/40 p-2.5 text-xs text-emerald-300 border border-emerald-500/30">
                    <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
                    <p className="text-[11px] font-medium leading-snug">
                      {t.dashboard.attendanceAllSafe}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {attendanceAlerts.map((c) => {
                      const att = evaluateUadAttendance(c.absent_count, c.total_meetings, lang);
                      const isDanger = att.tier === "cekal" || att.tier === "limit";

                      return (
                        <div
                          key={c.id}
                          className={`rounded-lg border p-2 text-xs flex flex-col gap-1.5 ${
                            isDanger
                              ? "border-rose-500/30 bg-rose-950/40 text-rose-200"
                              : "border-amber-500/30 bg-amber-950/40 text-amber-200"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 min-w-0">
                            <div className="min-w-0">
                              <p className="font-bold text-[11px] truncate">{c.name}</p>
                              <p className="text-[10px] opacity-80 font-mono tabular-nums">
                                {t.dashboard.absentSummary(
                                  att.absentCount,
                                  att.maxAllowedAbsent,
                                  att.attendancePercent
                                )}
                              </p>
                            </div>
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold shrink-0 font-mono tabular-nums ${
                                att.tier === "cekal"
                                  ? "bg-rose-600 text-white"
                                  : att.tier === "limit"
                                  ? "bg-amber-600 text-white"
                                  : "bg-amber-900 text-amber-200 border border-amber-500/40"
                              }`}
                            >
                              {att.label}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] opacity-75">
                              {t.dashboard.attendanceQuickAdjust}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => adjustCourseAbsence(c, -1)}
                                disabled={att.absentCount <= 0}
                                aria-label={t.dashboard.quickAbsentMinusAria}
                                className="min-h-8 rounded bg-slate-900/70 px-2 py-0.5 text-xs font-bold text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition cursor-pointer"
                              >
                                -1
                              </button>
                              <span className="w-6 text-center font-bold text-xs font-mono tabular-nums text-slate-100">
                                {att.absentCount}
                              </span>
                              <button
                                type="button"
                                onClick={() => adjustCourseAbsence(c, 1)}
                                disabled={att.absentCount >= att.totalMeetings}
                                aria-label={t.dashboard.quickAbsentPlusAria}
                                className="min-h-8 rounded bg-blue-600 px-2 py-0.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-40 transition cursor-pointer"
                              >
                                +1
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          </div>

          {/* BLOK 2 — FULL-WIDTH CRITICAL ASSIGNMENTS & LMS SUBMISSION RADAR */}
          <div id="critical-assignments" className="scroll-mt-24">
          <Card className="!p-4 sm:!p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-800 pb-3">
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <div className="mt-0.5 sm:mt-0 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  <Clock size={15} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-100 leading-snug">
                    {t.dashboard.criticalAssignmentsTitle}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                    {t.dashboard.criticalAssignmentsDesc}
                  </p>
                </div>
              </div>

              <Link
                href="/tasks"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 transition shrink-0 self-start sm:self-center"
              >
                {t.dashboard.openTasksLink} <ArrowRight size={13} />
              </Link>
            </div>

            {criticalTasks.length === 0 ? (
              <EmptyState text={t.dashboard.noCriticalTasks} />
            ) : (
              <div className="space-y-2.5">
                {criticalTasks.map((task) => {
                  const isDuePast = task.due_date
                    ? parseDeadline(task.due_date).getTime() < targetDate.getTime()
                    : false;
                  const courseObj = courses.find(
                    (c) =>
                      c.id === task.course_id ||
                      (task.course && c.name.trim().toLowerCase() === task.course.trim().toLowerCase())
                  );
                  const courseDisplay = courseObj
                    ? `${courseObj.code ? `[${courseObj.code}] ` : ""}${courseObj.name}`
                    : task.course ?? t.dashboard.generalCourse;

                  return (
                    <div
                      key={task.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3 transition ${
                        isDuePast
                          ? "border-rose-500/35 bg-rose-950/30"
                          : task.source === "elearning" && task.submission_state !== "submitted"
                          ? "border-amber-500/35 bg-amber-950/25"
                          : "border-slate-800 bg-[#0B1120]"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          onClick={() => toggleTaskDone(task.id, task.status)}
                          className="mt-0.5 text-slate-400 hover:text-emerald-400 transition cursor-pointer"
                          title={t.dashboard.markDoneTitle}
                          aria-label={t.dashboard.markDoneTitle}
                        >
                          <CheckCircle2 size={18} />
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-xs font-bold text-slate-100 truncate">
                              {task.title}
                            </p>
                            <Badge
                              color={
                                task.priority === "high"
                                  ? "red"
                                  : task.priority === "medium"
                                  ? "amber"
                                  : "zinc"
                              }
                            >
                              {t.priorities[task.priority]}
                            </Badge>
                            {task.source === "elearning" && (
                              <span className="rounded bg-blue-950/60 px-1.5 py-0.5 text-[10px] font-semibold text-blue-300 border border-blue-500/30">
                                {t.dashboard.lmsBadge}
                              </span>
                            )}
                            {isDuePast && (
                              <Badge color="red">{t.dashboard.overdueBadge}</Badge>
                            )}
                          </div>

                          <p className="mt-1 text-[11px] text-slate-400">
                            {courseDisplay} • {t.dashboard.deadlineLabel}:{" "}
                            <span className="font-medium text-slate-200 font-mono tabular-nums">
                              {task.due_date
                                ? format(parseDeadline(task.due_date), "d MMM yyyy, HH:mm", {
                                    locale: dateLocale,
                                  })
                                : t.common.noDeadline}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t border-slate-800/70 sm:border-0 shrink-0">
                        <select
                          value={task.submission_state || "not_started"}
                          onChange={(e) =>
                            updateSubmissionState(task.id, e.target.value as SubmissionState)
                          }
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold shadow-2xs focus:outline-hidden ${
                            task.submission_state === "submitted"
                              ? "bg-emerald-950/70 text-emerald-300 border-emerald-500/40"
                              : task.submission_state === "ready_to_upload"
                              ? "bg-amber-950/70 text-amber-300 border-amber-500/40 animate-pulse"
                              : "bg-slate-800 text-slate-300 border-slate-700"
                          }`}
                        >
                          {submissionOptions.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>

                        {courseObj?.elearning_url && sanitizeUrl(courseObj.elearning_url) && (
                          <a
                            href={sanitizeUrl(courseObj.elearning_url)!}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg bg-blue-950/60 border border-blue-500/30 p-1.5 text-blue-400 hover:bg-blue-900/60 transition"
                            title={t.dashboard.openElearningPortal}
                          >
                            <ExternalLink size={14} />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
          </div>

          {/* BLOK 3 — FULL-WIDTH ACADEMIC ADVISOR (DPA) MILESTONES */}
          <Card interactive className="!p-5 space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400 border border-blue-500/30">
                  <GraduationCap size={16} />
                </span>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100">
                    {t.dashboard.dpaTitle}
                  </h3>
                  <p className="text-[11px] text-slate-400">{t.dashboard.dpaSubtitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xs font-mono tabular-nums font-semibold text-slate-300">
                  {t.dashboard.dpaProgress(dpaGuidances.filter((d) => d.is_completed).length)}
                </span>
                <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-800 border border-slate-700">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        (dpaGuidances.filter((d) => d.is_completed).length / 3) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              {[1, 2, 3].map((num) => {
                const record = dpaGuidances.find((d) => d.meeting_number === num);
                const isDone = record?.is_completed ?? false;
                const isEditing = dpaEditing === num;

                return (
                  <div
                    key={num}
                    onClick={isEditing ? undefined : () => toggleDpaMeeting(num, isDone)}
                    className={`h-full flex flex-col justify-between rounded-xl border p-3.5 transition ${
                      isEditing
                        ? "border-blue-500/40 bg-[#0B1120] text-slate-200"
                        : isDone
                        ? "cursor-pointer border-emerald-500/30 bg-emerald-950/40 text-emerald-300"
                        : "cursor-pointer border-slate-800 bg-[#0B1120] text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={() => {
                          if (!isEditing) toggleDpaMeeting(num, isDone);
                        }}
                        className="mt-0.5 rounded text-emerald-500 focus:ring-0 cursor-pointer"
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={`font-semibold text-xs leading-snug ${
                            isDone ? "line-through opacity-80" : "text-slate-100"
                          }`}
                        >
                          {t.dashboard.dpaTopics[num - 1]}
                        </p>
                      </div>
                      {!isEditing && (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            openDpaEditor(num);
                          }}
                          aria-label={t.dashboard.dpaEditBtn}
                          title={t.dashboard.dpaEditBtn}
                          className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer"
                        >
                          <Pencil size={13} />
                        </button>
                      )}
                    </div>

                    {isEditing ? (
                      <div
                        className="mt-3 pt-2.5 border-t border-slate-800/80 space-y-1.5"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          {t.dashboard.dpaDateLabel}
                        </label>
                        <Input
                          type="date"
                          value={dpaDraft.guidance_date}
                          onChange={(event) =>
                            setDpaDraft((prev) => ({ ...prev, guidance_date: event.target.value }))
                          }
                          className="!py-1 !text-xs"
                        />
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          {t.dashboard.dpaNotesLabel}
                        </label>
                        <Textarea
                          rows={2}
                          value={dpaDraft.notes}
                          onChange={(event) =>
                            setDpaDraft((prev) => ({ ...prev, notes: event.target.value }))
                          }
                          placeholder={t.dashboard.dpaNotesPlaceholder}
                          className="!text-xs"
                        />
                        <div className="flex justify-end gap-1.5 pt-0.5">
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setDpaEditing(null)}
                            className="!text-[11px] !py-1"
                          >
                            {t.common.cancel}
                          </Button>
                          <Button
                            type="button"
                            onClick={() => saveDpaDetails(num)}
                            disabled={dpaSaving}
                            className="!text-[11px] !py-1"
                          >
                            <Save size={12} /> {t.dashboard.dpaSaveBtn}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 pt-2.5 border-t border-slate-800/80 space-y-1 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">{t.dashboard.dpaScheduleLabel}</span>
                          <span className="font-mono tabular-nums text-slate-300">
                            {record?.guidance_date
                              ? format(toDate(record.guidance_date), "d MMM yyyy", {
                                  locale: dateLocale,
                                })
                              : t.dashboard.dpaUnscheduled}
                          </span>
                        </div>
                        {record?.notes && (
                          <p className="line-clamp-2 text-slate-400 leading-snug">
                            {record.notes}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          {/* BLOK 4 — DEGREE WORKLOAD & 144 SKS SARJANA SISTEM INFORMASI */}
          <div
            data-testid="degree-workload-banner"
            className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 text-white shadow-xl space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/20 text-blue-400">
                  <GraduationCap size={18} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white tracking-tight">
                    {t.dashboard.degreeTitle(targetSksGoal)}
                  </h3>
                  <p className="text-[11px] text-slate-400">{degreeSubtitleText}</p>
                </div>
              </div>

              {/* Header Right: Clean single-row semester pill + workload status badge */}
              <div
                data-testid="degree-workload-header-badges"
                className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0"
              >
                <span className="inline-flex items-center whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-slate-300 border border-slate-800 font-mono tabular-nums">
                  {currentSemester?.label ||
                    `${currentSemester?.academic_year || "2026/2027"} · ${t.common.semesterLabel} ${
                      currentSemester?.semester_number || 1
                    }`}
                </span>
                <Badge color={workloadRisk.badgeColor} className="text-xs px-2.5 py-1 rounded-lg">
                  {workloadRisk.label}
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5 pt-1">
              {/* Metric 1: Actual Enrolled Credits */}
              <TactileSurface className="rounded-xl bg-slate-900/80 p-3 sm:p-3.5 border border-slate-800/90 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-1 leading-tight">
                    {t.dashboard.actualSksLabel}
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xl sm:text-2xl font-black text-white font-mono tabular-nums">
                      {actualActiveSks}
                    </span>
                    <span className="text-xs text-slate-400">
                      {t.common.sks}{" "}
                      {!hasActiveCourses ? t.dashboard.plannedSksNote(plannedTargetSks) : ""}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-[10px] sm:text-[11px] text-slate-400 leading-snug sm:line-clamp-2">
                  {workloadRisk.description}
                </p>
              </TactileSurface>

              {/* Metric 2: Target IPK / Target GPA (Integrated Tactical Stat Card) */}
              <div
                data-testid="target-ipk-card"
                className="rounded-xl bg-blue-950/30 p-3 sm:p-3.5 border border-blue-500/30 flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] sm:text-[11px] font-semibold text-blue-300 uppercase tracking-wider block mb-1 leading-tight">
                    {t.dashboard.targetIpkLabel}
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xl sm:text-2xl font-black text-blue-300 font-mono tabular-nums">
                      {targetIpkValue}
                    </span>
                    <span className="text-[11px] text-blue-200/70 font-mono">/ 4.00</span>
                  </div>
                </div>
                <p className="mt-1.5 text-[10px] sm:text-[11px] text-slate-400 leading-snug">
                  {hasActiveCourses && coursesGpa.gpa > 0 && targetIpkResolved.source !== "courses"
                    ? t.dashboard.courseTargetAvgSublabel(coursesGpa.formatted)
                    : t.dashboard.targetIpkSublabel}
                </p>
              </div>

              {/* Metric 3: Enrolled Courses */}
              <TactileSurface className="rounded-xl bg-slate-900/80 p-3 sm:p-3.5 border border-slate-800/90 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-1 leading-tight">
                    {t.dashboard.activeCoursesLabel}
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xl sm:text-2xl font-black text-white font-mono tabular-nums">
                      {courses.length}
                    </span>
                    <span className="text-xs text-slate-400">{t.dashboard.coursesUnit}</span>
                  </div>
                </div>
                {hasActiveCourses ? (
                  <p className="mt-1.5 text-[10px] sm:text-[11px] text-slate-400 leading-snug sm:line-clamp-2">
                    {t.dashboard.scheduledInCatalog}
                  </p>
                ) : (
                  <p className="mt-1.5 text-[10px] sm:text-[11px] text-slate-400 leading-snug flex items-center gap-1">
                    <span>{t.dashboard.zeroCourses}</span>
                    <Link
                      href="/academics"
                      className="text-blue-400 font-semibold hover:underline inline-flex items-center gap-0.5"
                    >
                      <Plus size={11} /> {t.dashboard.registerCourseLink} <ArrowRight size={10} />
                    </Link>
                  </p>
                )}
              </TactileSurface>

              {/* Metric 4: Weekly Independent Study */}
              <Link
                href="/learning"
                className="rounded-xl bg-slate-900/80 p-3 sm:p-3.5 border border-slate-800/90 hover:border-blue-500/40 transition flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-1 leading-tight">
                    {t.dashboard.weeklyStudyLabel}
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xl sm:text-2xl font-black text-cyan-400 font-mono tabular-nums">
                      {studyTelemetry.loggedHours}
                    </span>
                    <span className="text-xs text-slate-400">
                      {t.dashboard.studyTargetUnit(studyTelemetry.targetHours)}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-[10px] sm:text-[11px] text-slate-400 leading-snug sm:line-clamp-2">
                  {t.dashboard.notesToStudyDeck(notes.length)}
                </p>
              </Link>

              {/* Metric 5: Bachelor's Degree Progress */}
              <TactileSurface className="col-span-2 sm:col-span-2 lg:col-span-1 rounded-xl bg-slate-900/80 p-3 sm:p-3.5 border border-slate-800/90 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-1 leading-tight">
                    {t.dashboard.bachelorProgressLabel(targetSksGoal)}
                  </span>
                  <div className="flex items-baseline justify-between font-mono tabular-nums">
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-300">
                      {Math.min(targetSksGoal, cumulativeSks)} / {targetSksGoal} {t.common.sks}
                    </span>
                    <span
                      className={`text-[11px] sm:text-xs font-bold ${
                        gradProgressPct > 0 ? "text-emerald-400" : "text-slate-400"
                      }`}
                    >
                      {gradProgressPct}%
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-500 ease-out"
                    style={{
                      width: `${gradProgressPct}%`,
                    }}
                  />
                </div>
              </TactileSurface>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
