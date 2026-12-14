"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { useLanguage } from "@/context/LanguageContext";
import { useUserPrefs } from "@/context/UserPrefsContext";
import { Badge, Button, Input, Select, Textarea, useToast } from "@/components/ui";
import { getWibDateKey, getWibMondayKey, parseDeadline } from "@/lib/date";
import {
  AiServiceError,
  runFlightCopilotTurn,
  type CopilotActionCard,
  type CopilotContext,
  type CopilotScheduleBriefCard,
  type CopilotStudySprintCard,
  type CopilotTaskDraftCard,
  type CopilotNoteClarifyCard,
} from "@/lib/aiService";
import type { Course, Priority, TaskSource } from "@/lib/types";

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
  cards?: CopilotActionCard[];
  followUps?: string[];
  provider?: string;
  model?: string;
}

const nowId = () => `${Date.now()}-${Math.round(Math.random() * 1e6)}`;

export interface FlightCopilotDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function FlightCopilotDrawer({ open, onClose }: FlightCopilotDrawerProps) {
  const supabase = createClient();
  const router = useRouter();
  const toast = useToast();
  const { currentSemesterId, currentSemester } = useSemesters();
  const { lang, t } = useLanguage();
  const { prefs } = useUserPrefs();
  const copy = t.ai.copilot;

  const [userId, setUserId] = useState<string>("");
  const userIdRef = useRef<string>("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [contextLoading, setContextLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noKey, setNoKey] = useState(false);
  const [contextStats, setContextStats] = useState<{ courses: number; tasks: number; minutes: number } | null>(null);
  const contextRef = useRef<CopilotContext | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries, thinking]);

  const buildContext = useCallback(async () => {
    setContextLoading(true);
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) setUserId(user.id);
    if (user) userIdRef.current = user.id;

    let courseQuery = supabase
      .from("courses")
      .select("*")
      .order("name", { ascending: true });
    let taskQuery = supabase
      .from("tasks")
      .select("title, course, due_date, priority, status")
      .neq("status", "done")
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(12);
    let noteQuery = supabase
      .from("lecture_notes")
      .select("course, topic, unclear_points, note_date")
      .not("unclear_points", "is", null)
      .order("note_date", { ascending: false, nullsFirst: false })
      .limit(8);
    const sessionQuery = supabase
      .from("course_study_sessions")
      .select("course_id, duration_minutes, study_date")
      .gte("study_date", getWibMondayKey());

    if (currentSemesterId) {
      courseQuery = courseQuery.eq("semester_id", currentSemesterId);
      taskQuery = taskQuery.eq("semester_id", currentSemesterId);
      noteQuery = noteQuery.eq("semester_id", currentSemesterId);
    }

    const [{ data: courseRows }, { data: taskRows }, { data: noteRows }, { data: sessionRows }] =
      await Promise.all([courseQuery, taskQuery, noteQuery, sessionQuery]);

    const courseList = ((courseRows as Course[]) ?? []).filter(Boolean);
    setCourses(courseList);

    // `course_study_sessions` has no `semester_id`; when a semester is active,
    // only sum sessions belonging to that semester's courses so the study quota
    // never blends hours from other semesters.
    const activeCourseIds = new Set(courseList.map((course) => course.id));
    const scopedSessionRows = (
      (sessionRows ?? []) as Array<{ course_id: string | null; duration_minutes: number }>
    ).filter((row) => !currentSemesterId || (row.course_id ? activeCourseIds.has(row.course_id) : false));

    const loggedMinutes = scopedSessionRows.reduce(
      (total, row) => total + (row.duration_minutes || 0),
      0
    );
    const targetMinutes = courseList.reduce(
      (total, course) => total + (course.weekly_study_target_hours ?? 2) * 60,
      0
    );

    const context: CopilotContext = {
      semesterLabel: currentSemester
        ? currentSemester.label ||
          `${currentSemester.academic_year} · Smt ${currentSemester.semester_number}`
        : null,
      program: prefs.program || null,
      university: prefs.university || null,
      todayWib: getWibDateKey(),
      courses: courseList.map((course) => ({
        id: course.id,
        name: course.name,
        code: course.code,
        dayOfWeek: course.day_of_week,
        startTime: course.start_time,
        endTime: course.end_time,
        room: course.room,
        absentCount: course.absent_count ?? 0,
        totalMeetings: course.total_meetings ?? 0,
      })),
      openTasks: (
        (taskRows ?? []) as Array<{
          title: string;
          course: string | null;
          due_date: string | null;
          priority: Priority;
        }>
      )
        .filter((task) => task.title)
        .map((task) => ({
          title: task.title,
          courseName: task.course ?? null,
          dueDate: task.due_date,
          priority: task.priority ?? "medium",
        })),
      unclearPoints: (
        (noteRows ?? []) as Array<{
          course: string;
          topic: string | null;
          unclear_points: string | null;
        }>
      )
        .filter((note) => (note.unclear_points ?? "").trim().length > 0)
        .slice(0, 6)
        .map((note) => ({
          courseName: note.course,
          topic: note.topic,
          text: (note.unclear_points ?? "").slice(0, 400),
        })),
      studyQuota: {
        loggedHours: Math.round((loggedMinutes / 60) * 10) / 10,
        targetHours: Math.round((targetMinutes / 60) * 10) / 10,
      },
    };

    contextRef.current = context;
    setContextStats({
      courses: courseList.length,
      tasks: context.openTasks.length,
      minutes: loggedMinutes,
    });
    setContextLoading(false);
    return context;
  }, [supabase, currentSemesterId, currentSemester, prefs.program, prefs.university]);

  useEffect(() => {
    if (open) {
      buildContext();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, currentSemesterId]);

  async function send(rawText: string) {
    const text = rawText.trim();
    if (!text || thinking) return;

    setError(null);
    setNoKey(false);
    setInput("");

    const userEntry: ChatEntry = { id: nowId(), role: "user", text };
    const history = [...entries, userEntry];
    setEntries(history);
    setThinking(true);

    try {
      const context = contextRef.current ?? (await buildContext());
      if (!context) throw new Error(t.ai.genericError);

      const result = await runFlightCopilotTurn({
        messages: history.map((entry) => ({ role: entry.role, text: entry.text })),
        context,
        lang,
        userId: userId || userIdRef.current || undefined,
      });

      setEntries((prev) => [
        ...prev,
        {
          id: nowId(),
          role: "assistant",
          text: result.reply,
          cards: result.cards,
          followUps: result.followUps,
          provider: result.provider,
          model: result.model,
        },
      ]);
    } catch (err) {
      if (err instanceof AiServiceError && err.code === "NO_API_KEY") {
        setNoKey(true);
        setError(t.ai.noKeyHint);
      } else {
        setError(err instanceof Error ? err.message : t.ai.genericError);
      }
    } finally {
      setThinking(false);
    }
  }

  async function saveTaskDraft(card: CopilotTaskDraftCard, edited: CopilotTaskDraftCard) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error(t.common.sessionExpired);
      return false;
    }

    const courseName =
      edited.courseName ??
      courses.find((course) => course.id === edited.courseId)?.name ??
      null;

    const { error: insertError } = await supabase.from("tasks").insert({
      user_id: user.id,
      semester_id: currentSemesterId,
      title: edited.title.trim() || card.title,
      source: edited.source,
      course: courseName,
      course_id: edited.courseId,
      submission_state: "not_started",
      due_date: edited.dueDate ? parseDeadline(edited.dueDate).toISOString() : null,
      status: "planned",
      priority: edited.priority,
      description: edited.description.trim() || null,
    });

    if (insertError) {
      toast.error(`${copy.taskSaveErr}: ${insertError.message}`);
      return false;
    }
    toast.success(copy.taskSavedToast);
    return true;
  }

  async function logSprint(card: CopilotStudySprintCard) {
    if (!card.courseId) {
      onClose();
      router.push("/learning");
      return false;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error(t.common.sessionExpired);
      return false;
    }

    const { error: insertError } = await supabase.from("course_study_sessions").insert({
      user_id: user.id,
      course_id: card.courseId,
      lecture_note_id: null,
      study_date: getWibDateKey(),
      duration_minutes: card.durationMinutes,
      topic_covered: card.topic,
      notes: card.reason || null,
      is_unclear_resolved: false,
      source: "manual",
    });

    if (insertError) {
      toast.error(`${copy.sprintSaveErr}: ${insertError.message}`);
      return false;
    }
    toast.success(copy.sprintSavedToast);
    return true;
  }

  if (!open) return null;

  const starterChips = [
    { label: copy.starterScheduleChip, prompt: copy.starterScheduleChip },
    { label: copy.starterTaskChip, prompt: copy.starterTaskChip },
    { label: copy.starterPrioritiesChip, prompt: copy.starterPrioritiesChip },
    { label: copy.starterClarifyChip, prompt: copy.starterClarifyChip },
  ];

  return (
    <div
      className="fixed inset-0 z-[70] flex justify-end bg-slate-950/70 backdrop-blur-xs kh-backdrop-in"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={copy.drawerTitle}
        className="kh-drawer-in flex h-dvh w-full max-w-full flex-col border-l border-slate-800 bg-[#0B1120] text-slate-100 shadow-2xl sm:max-w-md"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 px-3.5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-950/70 text-blue-300">
              <Sparkles size={17} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{copy.drawerTitle}</p>
              <p className="truncate text-[10px] text-slate-400">{copy.drawerSubtitle}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {entries.length > 0 && (
              <button
                type="button"
                onClick={() => setEntries([])}
                aria-label={copy.clearChatBtn}
                title={copy.clearChatBtn}
                className="min-h-10 min-w-10 rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
              >
                <Trash2 size={16} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.closeDrawerAria}
              className="min-h-10 min-w-10 rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Live Telemetry Context Bar */}
        <div className="flex shrink-0 items-center gap-2 border-b border-slate-800/80 bg-[#070B14]/60 px-3.5 py-2 text-[10px] font-medium text-slate-300">
          <span className="kh-beacon h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(56,189,248,0.9)]" />
          {contextStats ? (
            <>
              <span className="rounded-full border border-slate-800 bg-slate-900/80 px-2 py-0.5 font-mono tabular-nums">
                {copy.contextCourses(contextStats.courses)}
              </span>
              <span className="rounded-full border border-slate-800 bg-slate-900/80 px-2 py-0.5 font-mono tabular-nums">
                {copy.contextTasks(contextStats.tasks)}
              </span>
              <span className="rounded-full border border-slate-800 bg-slate-900/80 px-2 py-0.5 font-mono tabular-nums">
                {copy.contextFocusMinutes(contextStats.minutes)}
              </span>
            </>
          ) : (
            <span className="truncate">{copy.contextLoading}</span>
          )}
          <button
            type="button"
            onClick={() => buildContext()}
            aria-label={copy.contextLoading}
            className="ml-auto shrink-0 rounded-md border border-slate-800 p-1 text-slate-400 transition hover:border-blue-500/40 hover:text-blue-300 cursor-pointer"
          >
            <Loader2 size={12} className={contextLoading ? "animate-spin" : ""} />
          </button>
        </div>

        {/* Conversation */}
        <div
          ref={scrollRef}
          className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3.5 py-3 [scrollbar-width:thin]"
        >
          {entries.length === 0 && !thinking && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-slate-800 bg-[#0F172A] p-4">
                <p className="text-sm font-bold text-slate-100">{copy.emptyStateTitle}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {copy.emptyStateDesc}
                </p>
                {contextLoading && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-blue-300">
                    <Loader2 size={12} className="animate-spin" /> {copy.contextLoading}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {starterChips.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => send(chip.prompt)}
                    className="flex min-h-10 items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0F172A] px-3 py-2 text-left text-xs font-medium text-slate-200 transition hover:border-blue-500/50 hover:text-white cursor-pointer"
                  >
                    <span className="min-w-0 truncate">{chip.label}</span>
                    <ArrowRight size={13} className="shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {entries.map((entry) =>
            entry.role === "user" ? (
              <div key={entry.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-blue-600 px-3 py-2 text-xs leading-relaxed text-white">
                  {entry.text}
                </div>
              </div>
            ) : (
              <div key={entry.id} className="kh-fade-up space-y-2">
                <div className="max-w-[92%] rounded-2xl rounded-bl-sm border border-slate-800 bg-[#0F172A] px-3 py-2 text-xs leading-relaxed text-slate-200 whitespace-pre-line">
                  {entry.text}
                </div>

                {entry.cards?.map((card, index) => (
                  <div key={`${entry.id}-${index}`} className="kh-fade-up" style={{ animationDelay: `${120 + index * 90}ms` }}>
                    <CopilotCardView
                      card={card}
                      courses={courses}
                      onSaveTask={saveTaskDraft}
                      onLogSprint={logSprint}
                    />
                  </div>
                ))}

                {entry.followUps && entry.followUps.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {copy.followUpsLabel}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {entry.followUps.map((followUp) => (
                        <button
                          key={followUp}
                          type="button"
                          onClick={() => send(followUp)}
                          className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:border-blue-500/50 hover:text-white cursor-pointer"
                        >
                          {followUp}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {entry.provider && entry.model && (
                  <p className="text-[10px] font-mono text-slate-400">
                    {copy.poweredByShort(entry.provider, entry.model)}
                  </p>
                )}
              </div>
            )
          )}

          {thinking && (
            <div className="kh-fade-up inline-flex items-center gap-2.5 rounded-2xl border border-slate-800 bg-[#0F172A] px-3 py-2.5 text-xs text-slate-300">
              <span className="flex items-end gap-0.5" aria-hidden="true">
                <span className="kh-radar-bar h-3 w-0.5 rounded-full bg-blue-400" />
                <span className="kh-radar-bar h-3 w-0.5 rounded-full bg-cyan-300" style={{ animationDelay: "150ms" }} />
                <span className="kh-radar-bar h-3 w-0.5 rounded-full bg-blue-400" style={{ animationDelay: "300ms" }} />
              </span>
              {copy.thinkingText}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 p-3 text-xs text-rose-200">
              <p className="break-words">{error}</p>
              {noKey && (
                <Link
                  href="/settings"
                  className="mt-1 inline-flex items-center gap-1 font-semibold text-blue-300 hover:underline"
                >
                  {t.ai.goToSettings} <ArrowRight size={12} />
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="shrink-0 border-t border-slate-800 px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              send(input);
            }}
            className="flex items-end gap-1.5"
          >
            <Textarea
              rows={2}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  send(input);
                }
              }}
              placeholder={copy.inputPlaceholder}
              className="!min-h-11 !resize-none !text-xs"
            />
            <Button
              type="submit"
              disabled={thinking || !input.trim()}
              className="!min-h-11 !min-w-11 !px-2.5"
              aria-label={copy.sendBtn}
            >
              {thinking ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Send size={15} />
              )}
            </Button>
          </form>
          <p className="mt-1 flex items-center justify-between text-[9px] text-slate-400">
            <span>{copy.shortcutHint}</span>
            <span className="truncate">BYOK · {prefs.program || "—"}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

function CopilotCardView({
  card,
  courses,
  onSaveTask,
  onLogSprint,
}: {
  card: CopilotActionCard;
  courses: Course[];
  onSaveTask: (original: CopilotTaskDraftCard, edited: CopilotTaskDraftCard) => Promise<boolean>;
  onLogSprint: (card: CopilotStudySprintCard) => Promise<boolean>;
}) {
  if (card.type === "task_draft") {
    return <TaskDraftCard card={card} courses={courses} onSave={onSaveTask} />;
  }
  if (card.type === "schedule_brief") {
    return <ScheduleBriefCard card={card} />;
  }
  if (card.type === "study_sprint") {
    return <StudySprintCard card={card} onLog={onLogSprint} />;
  }
  return <NoteClarifyCard card={card} />;
}

function CardShell({
  title,
  children,
  tone = "blue",
}: {
  title: string;
  children: React.ReactNode;
  tone?: "blue" | "emerald" | "amber" | "violet";
}) {
  const tones: Record<string, string> = {
    blue: "border-blue-500/30 bg-blue-950/15",
    emerald: "border-emerald-500/30 bg-emerald-950/15",
    amber: "border-amber-500/30 bg-amber-950/20",
    violet: "border-violet-500/30 bg-violet-950/15",
  };
  return (
    <div className={`rounded-xl border p-3 space-y-2 ${tones[tone]}`}>
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">{title}</p>
      {children}
    </div>
  );
}

function TaskDraftCard({
  card,
  courses,
  onSave,
}: {
  card: CopilotTaskDraftCard;
  courses: Course[];
  onSave: (original: CopilotTaskDraftCard, edited: CopilotTaskDraftCard) => Promise<boolean>;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotTaskDraftCard>(() => ({
    ...card,
    courseId: card.courseId ?? "",
    dueDate: card.dueDate
      ? card.dueDate.includes("T")
        ? card.dueDate
        : `${card.dueDate}T23:59`
      : "",
  }));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(card, draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardTaskTitle}>
      <Input
        value={draft.title}
        onChange={(event) => setDraft({ ...draft, title: event.target.value })}
        placeholder={copy.fieldTitle}
        aria-label={copy.fieldTitle}
        className="!py-1.5 !text-xs"
      />
      <div className="grid grid-cols-2 gap-1.5">
        <Select
          value={draft.courseId ?? ""}
          onChange={(event) => {
            const id = event.target.value || null;
            setDraft({
              ...draft,
              courseId: id,
              courseName: courses.find((course) => course.id === id)?.name ?? null,
            });
          }}
          aria-label={copy.fieldCourse}
          className="!py-1.5 !text-xs"
        >
          <option value="">{copy.noCourseOption}</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.code ? `[${course.code}] ` : ""}
              {course.name}
            </option>
          ))}
        </Select>
        <Select
          value={draft.priority}
          onChange={(event) =>
            setDraft({ ...draft, priority: event.target.value as Priority })
          }
          aria-label={copy.fieldPriority}
          className="!py-1.5 !text-xs"
        >
          <option value="low">{t.priorities.low}</option>
          <option value="medium">{t.priorities.medium}</option>
          <option value="high">{t.priorities.high}</option>
        </Select>
      </div>
      <Input
        type="datetime-local"
        value={draft.dueDate}
        onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })}
        aria-label={copy.fieldDueDate}
        className="!py-1.5 !text-xs"
      />
      <Textarea
        rows={2}
        value={draft.description}
        onChange={(event) => setDraft({ ...draft, description: event.target.value })}
        placeholder={copy.fieldDescription}
        aria-label={copy.fieldDescription}
        className="!text-xs"
      />
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <Select
          value={draft.source}
          onChange={(event) =>
            setDraft({ ...draft, source: event.target.value as TaskSource })
          }
          aria-label="source"
          className="!w-auto !py-1 !text-[11px]"
        >
          <option value="elearning">{t.taskSources.elearning}</option>
          <option value="dosen">{t.taskSources.dosen}</option>
          <option value="personal">{t.taskSources.personal}</option>
        </Select>
        {saved ? (
          <Badge color="emerald" className="kh-save-pulse">
            <CheckCircle2 size={11} className="mr-1" /> {copy.savedTaskBadge}
          </Badge>
        ) : (
          <Button
            onClick={handleSave}
            disabled={saving || !draft.title.trim()}
            className="!text-[11px] !py-1"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
            {copy.saveTaskBtn}
          </Button>
        )}
      </div>
    </CardShell>
  );
}

function ScheduleBriefCard({ card }: { card: CopilotScheduleBriefCard }) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  return (
    <CardShell title={copy.cardScheduleTitle} tone="amber">
      <ul className="space-y-1.5">
        {card.items.map((item, index) => {
          const risk = Boolean(item.alert);
          return (
            <li
              key={`${item.courseName}-${index}`}
              className="flex items-start justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-2.5 py-1.5"
            >
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-slate-100">
                  {item.courseName}
                </p>
                <p className="text-[10px] text-slate-400">
                  {item.time}
                  {item.room ? ` · ${item.room}` : ""}
                </p>
              </div>
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                  risk
                    ? "border border-rose-500/30 bg-rose-950/50 text-rose-300"
                    : "border border-emerald-500/30 bg-emerald-950/40 text-emerald-300"
                }`}
              >
                {risk ? copy.attendanceRiskLabel : copy.attendanceSafeLabel}
              </span>
            </li>
          );
        })}
      </ul>
      {card.items.some((item) => item.alert) && (
        <p className="flex items-start gap-1 text-[10px] text-amber-300">
          <CalendarClock size={11} className="mt-0.5 shrink-0" />
          {card.items.find((item) => item.alert)?.alert}
        </p>
      )}
    </CardShell>
  );
}

function StudySprintCard({
  card,
  onLog,
}: {
  card: CopilotStudySprintCard;
  onLog: (card: CopilotStudySprintCard) => Promise<boolean>;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleLog() {
    setSaving(true);
    const ok = await onLog(card);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardSprintTitle} tone="violet">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold text-slate-100">{card.courseName}</p>
          <p className="truncate text-[10px] text-slate-400">{card.topic}</p>
        </div>
        <Badge color="blue">{card.durationMinutes} {t.common.minutesShort}</Badge>
      </div>
      {card.reason && <p className="text-[10px] leading-relaxed text-slate-400">{card.reason}</p>}
      <div className="flex justify-end">
        {saved ? (
          <Badge color="emerald" className="kh-save-pulse">
            <CheckCircle2 size={11} className="mr-1" /> {copy.sprintSavedToast}
          </Badge>
        ) : (
          <Button onClick={handleLog} disabled={saving} className="!text-[11px] !py-1">
            {saving ? (
              <Loader2 size={12} className="animate-spin" />
            ) : card.courseId ? (
              <BookOpenCheck size={12} />
            ) : (
              <ArrowRight size={12} />
            )}
            {card.courseId ? copy.sprintLogBtn : copy.sprintOpenLearningBtn}
          </Button>
        )}
      </div>
    </CardShell>
  );
}

function NoteClarifyCard({ card }: { card: CopilotNoteClarifyCard }) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  return (
    <CardShell title={copy.cardNoteTitle} tone="emerald">
      <p className="text-[11px] font-semibold text-emerald-200">{card.topic}</p>
      <p className="whitespace-pre-line text-[11px] leading-relaxed text-slate-200">
        {card.summary}
      </p>
      {card.actionTip && (
        <p className="rounded-lg border border-slate-800 bg-[#0B1120] px-2 py-1.5 text-[10px] leading-relaxed text-slate-300">
          {card.actionTip}
        </p>
      )}
    </CardShell>
  );
}
