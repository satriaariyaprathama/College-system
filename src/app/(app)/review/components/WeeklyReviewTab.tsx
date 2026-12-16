"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { useLanguage } from "@/context/LanguageContext";
import { Button, Card, Field, Modal, Textarea, useToast } from "@/components/ui";
import type { WeeklyReview } from "@/lib/types";
import { getWibMondayKey } from "@/lib/date";
import { computePeriodBounds, synthesizeReviewDraft } from "@/lib/review-telemetry";
import { format } from "date-fns";
import { enUS, id as idLocale } from "date-fns/locale";
import {
  Pencil,
  Trophy,
  AlertTriangle,
  Compass,
  Clock,
  Sparkles,
  Target,
  ClipboardList,
  ChevronLeft,
  ChevronRight,
  DownloadCloud,
  Loader2,
} from "lucide-react";

const emptyWeekly = {
  id: "" as string | null,
  week_start: "",
  academic_done: "",
  academic_pending: "",
  academic_unclear: "",
  task_open: "",
  task_next_deadline: "",
  learning_what: "",
  learning_progress: "",
  project_progress: "",
  project_blocked: "",
  next_priorities: "",
  next_improve: "",
};

export default function WeeklyReviewTab() {
  const supabase = createClient();
  const toast = useToast();
  const { currentSemesterId } = useSemesters();
  const { lang, t } = useLanguage();
  const [items, setItems] = useState<WeeklyReview[]>([]);
  const [loading, setLoading] = useState(true);

  // Two independent modals
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const [form, setForm] = useState(emptyWeekly);
  const [selectedWeekStart, setSelectedWeekStart] = useState<string>(() =>
    getWibMondayKey()
  );
  const [telemetryBusy, setTelemetryBusy] = useState(false);

  const selectedWeek = items.find(
    (item) => item.week_start === selectedWeekStart
  );

  async function load() {
    setLoading(true);

    let query = supabase
      .from("weekly_reviews")
      .select("*")
      .order("week_start", { ascending: false });

    if (currentSemesterId) {
      query = query.eq("semester_id", currentSemesterId);
    }

    const { data, error } = await query;

    if (error) {
      toast.error(`${t.review.weekly.toastLoadErr}: ${error.message}`);
      setItems([]);
    } else {
      setItems((data as WeeklyReview[]) ?? []);
    }

    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSemesterId]);

  // Open modal plan
  function openPlanModal() {
    setForm({
      id: selectedWeek?.id ?? null,
      week_start: selectedWeekStart,
      academic_done: selectedWeek?.academic_done ?? "",
      academic_pending: selectedWeek?.academic_pending ?? "",
      academic_unclear: selectedWeek?.academic_unclear ?? "",
      task_open: selectedWeek?.task_open ?? "",
      task_next_deadline: selectedWeek?.task_next_deadline ?? "",
      learning_what: selectedWeek?.learning_what ?? "",
      learning_progress: selectedWeek?.learning_progress ?? "",
      project_progress: selectedWeek?.project_progress ?? "",
      project_blocked: selectedWeek?.project_blocked ?? "",
      next_priorities: selectedWeek?.next_priorities ?? "",
      next_improve: selectedWeek?.next_improve ?? "",
    });
    setPlanModalOpen(true);
  }

  // Open modal review
  function openReviewModal() {
    setForm({
      id: selectedWeek?.id ?? null,
      week_start: selectedWeekStart,
      academic_done: selectedWeek?.academic_done ?? "",
      academic_pending: selectedWeek?.academic_pending ?? "",
      academic_unclear: selectedWeek?.academic_unclear ?? "",
      task_open: selectedWeek?.task_open ?? "",
      task_next_deadline: selectedWeek?.task_next_deadline ?? "",
      learning_what: selectedWeek?.learning_what ?? "",
      learning_progress: selectedWeek?.learning_progress ?? "",
      project_progress: selectedWeek?.project_progress ?? "",
      project_blocked: selectedWeek?.project_blocked ?? "",
      next_priorities: selectedWeek?.next_priorities ?? "",
      next_improve: selectedWeek?.next_improve ?? "",
    });
    setReviewModalOpen(true);
  }

  function shiftWeek(delta: number) {
    const base = new Date(`${selectedWeekStart}T12:00:00+07:00`);
    if (Number.isNaN(base.getTime())) return;
    base.setUTCDate(base.getUTCDate() + delta * 7);
    setSelectedWeekStart(getWibMondayKey(base));
  }

  async function pullTelemetry(target: "plan" | "review") {
    if (!currentSemesterId) {
      toast.error(t.common.selectActiveSemesterFirst);
      return;
    }

    const bounds = computePeriodBounds("week", selectedWeekStart);
    setTelemetryBusy(true);

    try {
      const tasksQuery = supabase
        .from("tasks")
        .select("title, status, completed_at, due_date, course")
        .eq("semester_id", currentSemesterId);
      const notesQuery = supabase
        .from("lecture_notes")
        .select("course, topic, unclear_points, note_date")
        .eq("semester_id", currentSemesterId);
      const sessionsQuery = supabase
        .from("course_study_sessions")
        .select("course_id, study_date, duration_minutes, topic_covered")
        .gte("study_date", bounds.start)
        .lte("study_date", bounds.end);
      const updatesQuery = supabase
        .from("project_updates")
        .select("update_date, content, project_id")
        .gte("update_date", bounds.start)
        .lte("update_date", bounds.end);
      const projectsQuery = supabase
        .from("projects")
        .select("id, name")
        .eq("semester_id", currentSemesterId);
      const coursesQuery = supabase
        .from("courses")
        .select("id")
        .eq("semester_id", currentSemesterId);

      const [tasksRes, notesRes, sessionsRes, updatesRes, projectsRes, coursesRes] =
        await Promise.all([
          tasksQuery,
          notesQuery,
          sessionsQuery,
          updatesQuery,
          projectsQuery,
          coursesQuery,
        ]);

      const firstError = [
        tasksRes.error,
        notesRes.error,
        sessionsRes.error,
        updatesRes.error,
        projectsRes.error,
        coursesRes.error,
      ].find(Boolean);
      if (firstError) {
        toast.error(`${t.review.weekly.telemetryPullErr}: ${firstError.message}`);
        return;
      }

      const courseIds = new Set(
        ((coursesRes.data ?? []) as Array<{ id: string }>).map((row) => row.id)
      );
      const studySessions = (
        (sessionsRes.data ?? []) as Array<{
          course_id: string | null;
          study_date: string;
          duration_minutes: number;
          topic_covered: string;
        }>
      )
        .filter((row) => (row.course_id ? courseIds.has(row.course_id) : false))
        .map((row) => ({
          study_date: row.study_date,
          duration_minutes: row.duration_minutes,
          topic_covered: row.topic_covered,
        }));

      const projectsById = new Map(
        ((projectsRes.data ?? []) as Array<{ id: string; name: string }>).map(
          (project) => [project.id, project.name]
        )
      );
      const projectUpdates = (
        (updatesRes.data ?? []) as Array<{
          update_date: string;
          content: string;
          project_id: string | null;
        }>
      )
        .filter((row) => (row.project_id ? projectsById.has(row.project_id) : false))
        .map((row) => ({
          update_date: row.update_date,
          content: row.content,
          projectName: row.project_id ? projectsById.get(row.project_id) : undefined,
        }));

      const draft = synthesizeReviewDraft({
        tasks: (tasksRes.data ?? []) as Array<{
          title: string;
          status: string;
          completed_at: string | null;
          due_date: string | null;
          course: string | null;
        }>,
        studySessions,
        projectUpdates,
        unclearNotes: (notesRes.data ?? []) as Array<{
          course: string;
          topic: string | null;
          unclear_points: string | null;
          note_date: string | null;
        }>,
        periodStart: bounds.start,
        periodEnd: bounds.end,
        lang,
      });

      if (target === "plan") {
        if (!draft.openTasksSummary) {
          toast.info(t.review.weekly.telemetryNoData);
          return;
        }
        const planHasContent = Boolean(
          form.task_open.trim() ||
            form.next_priorities.trim() ||
            form.task_next_deadline.trim() ||
            form.learning_what.trim()
        );
        if (planHasContent && !window.confirm(t.review.weekly.telemetryOverwriteConfirm)) {
          return;
        }
        setForm({ ...form, task_open: draft.openTasksSummary });
        toast.success(t.review.weekly.telemetryFilled);
        return;
      }

      const reviewHasContent = Boolean(
        form.academic_done.trim() ||
          form.academic_unclear.trim() ||
          form.project_progress.trim() ||
          form.learning_progress.trim() ||
          form.academic_pending.trim() ||
          form.next_improve.trim()
      );
      const hasDraft = Boolean(
        draft.doneSummary ||
          draft.unclearSummary ||
          draft.projectSummary ||
          draft.learningSummary
      );
      if (!hasDraft) {
        toast.info(t.review.weekly.telemetryNoData);
        return;
      }
      if (reviewHasContent && !window.confirm(t.review.weekly.telemetryOverwriteConfirm)) {
        return;
      }

      setForm({
        ...form,
        academic_done: draft.doneSummary || form.academic_done,
        academic_unclear: draft.unclearSummary || form.academic_unclear,
        project_progress: draft.projectSummary || form.project_progress,
        learning_progress: draft.learningSummary || form.learning_progress,
      });
      toast.success(t.review.weekly.telemetryFilled);
    } catch (err) {
      toast.error(
        `${t.review.weekly.telemetryPullErr}: ${err instanceof Error ? err.message : ""}`
      );
    } finally {
      setTelemetryBusy(false);
    }
  }

  async function savePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!currentSemesterId) {
      toast.error(t.common.selectActiveSemesterFirst);
      return;
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      toast.error(t.common.sessionExpired);
      return;
    }

    const payload = {
      user_id: user.id,
      semester_id: currentSemesterId,
      week_start: selectedWeekStart,
      next_priorities: form.next_priorities.trim() || null,
      task_open: form.task_open.trim() || null,
      task_next_deadline: form.task_next_deadline.trim() || null,
      learning_what: form.learning_what.trim() || null,
      academic_done: selectedWeek?.academic_done ?? null,
      academic_pending: selectedWeek?.academic_pending ?? null,
      academic_unclear: selectedWeek?.academic_unclear ?? null,
      learning_progress: selectedWeek?.learning_progress ?? null,
      project_progress: selectedWeek?.project_progress ?? null,
      project_blocked: selectedWeek?.project_blocked ?? null,
      next_improve: selectedWeek?.next_improve ?? null,
    };

    const { error } = await supabase.from("weekly_reviews").upsert(payload, {
      onConflict: "user_id,week_start",
    });

    if (error) {
      toast.error(`${t.review.weekly.toastSavePlanErr}: ${error.message}`);
      return;
    }

    toast.success(t.review.weekly.toastPlanSaved);

    setPlanModalOpen(false);
    await load();
  }

  async function saveReview(e: React.FormEvent) {
    e.preventDefault();
    if (!currentSemesterId) {
      toast.error(t.common.selectActiveSemesterFirst);
      return;
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      toast.error(t.common.sessionExpired);
      return;
    }

    const payload = {
      user_id: user.id,
      semester_id: currentSemesterId,
      week_start: selectedWeekStart,
      academic_done: form.academic_done.trim() || null,
      academic_unclear: form.academic_unclear.trim() || null,
      academic_pending: form.academic_pending.trim() || null,
      next_improve: form.next_improve.trim() || null,
      learning_progress: form.learning_progress.trim() || null,
      project_progress: form.project_progress.trim() || null,
      project_blocked: form.project_blocked.trim() || null,
      next_priorities: selectedWeek?.next_priorities ?? null,
      task_open: selectedWeek?.task_open ?? null,
      task_next_deadline: selectedWeek?.task_next_deadline ?? null,
      learning_what: selectedWeek?.learning_what ?? null,
    };

    const { error } = await supabase.from("weekly_reviews").upsert(payload, {
      onConflict: "user_id,week_start",
    });

    if (error) {
      toast.error(`${t.review.weekly.toastSaveReviewErr}: ${error.message}`);
      return;
    }

    toast.success(t.review.weekly.toastReviewSaved);

    setReviewModalOpen(false);
    await load();
  }

  // Display date formatting
  const weekDateObj = new Date(`${selectedWeekStart}T00:00:00`);
  const formattedWeekLabel = !isNaN(weekDateObj.getTime())
    ? format(weekDateObj, "EEEE, MMMM d, yyyy", { locale: lang === "id" ? idLocale : enUS })
    : selectedWeekStart;

  // Content-Driven checks
  const hasPriorities = Boolean(selectedWeek?.next_priorities?.trim());
  const hasTasks = Boolean(
    selectedWeek?.task_open?.trim() || selectedWeek?.task_next_deadline?.trim()
  );
  const hasLearning = Boolean(selectedWeek?.learning_what?.trim());
  const hasPlan = hasPriorities || hasTasks || hasLearning;

  const hasAcademicDone = Boolean(
    selectedWeek?.academic_done?.trim() ||
      selectedWeek?.learning_progress?.trim() ||
      selectedWeek?.project_progress?.trim()
  );
  const hasHambatan = Boolean(
    selectedWeek?.academic_unclear?.trim() ||
      selectedWeek?.academic_pending?.trim() ||
      selectedWeek?.project_blocked?.trim()
  );
  const hasImprove = Boolean(selectedWeek?.next_improve?.trim());
  const hasReview = hasAcademicDone || hasHambatan || hasImprove;

  return (
    <div className="space-y-6">
      {/* 1. Horizontal Header: Select Week + Action Buttons */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-800/80 pb-4">
        <div className="w-full sm:w-auto">
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            {t.review.weekly.selectWeekLabel}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftWeek(-1)}
                aria-label={t.review.weekly.prevWeekBtn}
                title={t.review.weekly.prevWeekBtn}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-700/90 bg-[#0B1120] text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer sm:h-8 sm:w-8"
              >
                <ChevronLeft size={16} />
              </button>

              <input
                type="date"
                value={selectedWeekStart}
                onChange={(e) => {
                  if (!e.target.value) return;
                  setSelectedWeekStart(
                    getWibMondayKey(new Date(`${e.target.value}T12:00:00+07:00`))
                  );
                }}
                className="min-w-0 flex-1 sm:flex-none rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-1.5 text-center text-sm font-medium text-slate-100 shadow-2xs focus:border-blue-500 focus:outline-none [&::-webkit-date-and-time-value]:text-center [&::-webkit-datetime-edit]:text-center"
              />

              <button
                type="button"
                onClick={() => shiftWeek(1)}
                aria-label={t.review.weekly.nextWeekBtn}
                title={t.review.weekly.nextWeekBtn}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-700/90 bg-[#0B1120] text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer sm:h-8 sm:w-8"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <span className="text-xs text-slate-400">
              {t.review.weekly.mondayPrefix(selectedWeekStart)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:items-center">
          <Button
            variant="secondary"
            onClick={openPlanModal}
            className="!text-xs !py-1.5 w-full sm:w-auto shrink-0 whitespace-nowrap"
          >
            <Target size={14} className="text-blue-400 shrink-0" /> {t.review.weekly.setPlanBtn}
          </Button>

          <Button
            onClick={openReviewModal}
            className="!text-xs !py-1.5 w-full sm:w-auto shrink-0 whitespace-nowrap"
          >
            <ClipboardList size={14} className="shrink-0" /> {t.review.weekly.logReviewBtn}
          </Button>

          <Link
            href={`/ai?prompt=${encodeURIComponent(t.ai.copilot.aiEvaluateWeekPrompt)}&autorun=1`}
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-950/35 px-3 py-2 sm:py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-900/45 hover:text-white active:scale-[0.97] whitespace-nowrap"
          >
            <Sparkles size={13} className="text-cyan-400 shrink-0" />
            {t.ai.copilot.aiEvaluateWeekBtn}
          </Link>
        </div>
      </div>

      <div className="text-xs text-slate-400 font-medium">
        {t.review.weekly.weekPeriodLabel} <span className="text-slate-200 font-semibold">{formattedWeekLabel}</span>
      </div>

      {/* 2. DUAL-PANEL LAYOUT (Side-by-side: Plan Left vs Review Right) */}
      {loading ? (
        <p className="text-sm text-slate-400 py-6">{t.review.weekly.loading}</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* ======================================================== */}
          {/* LEFT PANEL: Weekly Plan (Early Week Targets - Monday)    */}
          {/* ======================================================== */}
          <Card interactive className="!p-5 h-full flex flex-col min-w-0 max-w-full overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3 mb-3.5 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-950/70 border border-blue-500/30 text-blue-400 shrink-0">
                  <Target size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-100 leading-tight truncate">
                    {t.review.weekly.planTitle}
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                    {t.review.weekly.planSubtitle}
                  </span>
                </div>
              </div>

              {hasPlan && (
                <button
                  onClick={openPlanModal}
                  className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-blue-400 hover:bg-blue-950/50 border border-blue-500/30 transition cursor-pointer"
                  title={t.review.weekly.editPlanBtn}
                >
                  <Pencil size={12} className="shrink-0" /> {t.review.weekly.editPlanBtn}
                </button>
              )}
            </div>

            <div className="flex-1 flex flex-col justify-between min-w-0">
              {!hasPlan ? (
                /* Compact Adaptive Empty State */
                <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center min-h-[240px]">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-200">
                    <Target size={15} className="text-blue-400" />
                    <span>{t.review.weekly.planEmptyTitle}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 mb-3">
                    {t.review.weekly.planEmptyDesc}
                  </p>
                  <div>
                    <Button
                      variant="secondary"
                      onClick={openPlanModal}
                      className="!text-xs !py-1"
                    >
                      <Sparkles size={12} /> {t.review.weekly.setTargetsBtn}
                    </Button>
                  </div>
                </div>
              ) : (
                /* Content-Driven Plan Display (Only Render Non-Empty Sections) */
                <div className="space-y-3 text-xs min-w-0">
                  {/* 1. Top Priorities */}
                  {hasPriorities && (
                    <div className="rounded-xl border border-blue-900/60 bg-blue-950/30 p-3.5 space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 text-blue-300 font-bold text-xs">
                        <Compass size={14} className="text-blue-400 shrink-0" />
                        <span>{t.review.weekly.topPrioritiesTitle}</span>
                      </div>
                      <p className="text-slate-200 font-medium whitespace-pre-wrap leading-relaxed break-words">
                        {selectedWeek?.next_priorities}
                      </p>
                    </div>
                  )}

                  {/* 2. Tasks & Deadlines */}
                  {hasTasks && (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 space-y-1.5 min-w-0">
                      <span className="font-semibold text-slate-300 block">
                        {t.review.weekly.keyAssignmentsTitle}
                      </span>
                      {selectedWeek?.task_open && (
                        <p className="text-slate-400 whitespace-pre-wrap break-words">
                          {selectedWeek.task_open}
                        </p>
                      )}
                      {selectedWeek?.task_next_deadline && (
                        <p className="text-[11px] text-amber-300 font-medium pt-1 border-t border-slate-800 flex items-center gap-1.5">
                          <Clock size={12} className="shrink-0" />
                          <span>{t.review.weekly.deadlinePrefix} {selectedWeek.task_next_deadline}</span>
                        </p>
                      )}
                    </div>
                  )}

                  {/* 3. Independent Study & Concepts */}
                  {hasLearning && (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 space-y-1 min-w-0">
                      <span className="font-semibold text-slate-300 block">
                        {t.review.weekly.studyFocusTitle}
                      </span>
                      <p className="text-slate-400 whitespace-pre-wrap break-words">
                        {selectedWeek?.learning_what}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>

          {/* ======================================================== */}
          {/* RIGHT PANEL: Weekly Review (Evaluation - Sunday)         */}
          {/* ======================================================== */}
          <Card interactive className="!p-5 h-full flex flex-col min-w-0 max-w-full overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3 mb-3.5 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-950/70 border border-emerald-500/30 text-emerald-400 shrink-0">
                  <ClipboardList size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-100 leading-tight truncate">
                    {t.review.weekly.reviewTitle}
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                    {t.review.weekly.reviewSubtitle}
                  </span>
                </div>
              </div>

              {hasReview && (
                <button
                  onClick={openReviewModal}
                  className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-emerald-400 hover:bg-emerald-950/50 border border-emerald-500/30 transition cursor-pointer"
                  title={t.review.weekly.editReviewBtn}
                >
                  <Pencil size={12} className="shrink-0" /> {t.review.weekly.editReviewBtn}
                </button>
              )}
            </div>

            <div className="flex-1 flex flex-col justify-between min-w-0">
              {!hasReview ? (
                /* Compact Adaptive Empty State */
                <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center min-h-[240px]">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-200">
                    <Clock size={15} className="text-emerald-400" />
                    <span>{t.review.weekly.reviewEmptyTitle}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 mb-3">
                    {t.review.weekly.reviewEmptyDesc}
                  </p>
                  <div>
                    <Button onClick={openReviewModal} className="!text-xs !py-1">
                      <Sparkles size={12} /> {t.review.weekly.logReviewShortBtn}
                    </Button>
                  </div>
                </div>
              ) : (
                /* Content-Driven Review Display (Only Render Non-Empty Sections) */
                <div className="space-y-3 text-xs min-w-0">
                  {/* 1. Wins & Achievements */}
                  {hasAcademicDone && (
                    <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/30 p-3.5 space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 text-emerald-300 font-bold text-xs">
                        <Trophy size={14} className="text-emerald-400 shrink-0" />
                        <span>{t.review.weekly.winsTitle}</span>
                      </div>
                      {selectedWeek?.academic_done && (
                        <p className="text-slate-200 whitespace-pre-wrap leading-relaxed break-words">
                          {selectedWeek.academic_done}
                        </p>
                      )}
                      {(selectedWeek?.learning_progress ||
                        selectedWeek?.project_progress) && (
                        <p className="text-[11px] text-slate-400 pt-1 border-t border-emerald-900/60 break-words">
                          {selectedWeek.learning_progress || selectedWeek.project_progress}
                        </p>
                      )}
                    </div>
                  )}

                  {/* 2. Blockers & Doubts */}
                  {hasHambatan && (
                    <div className="rounded-xl border border-amber-900/60 bg-amber-950/30 p-3.5 space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 text-amber-300 font-bold text-xs">
                        <AlertTriangle size={14} className="text-amber-400 shrink-0" />
                        <span>{t.review.weekly.blockersTitle}</span>
                      </div>
                      {selectedWeek?.academic_unclear && (
                        <p className="text-slate-200 whitespace-pre-wrap leading-relaxed break-words">
                          {selectedWeek.academic_unclear}
                        </p>
                      )}
                      {(selectedWeek?.academic_pending ||
                        selectedWeek?.project_blocked) && (
                        <p className="text-[11px] text-amber-300 pt-1 border-t border-amber-900/60 break-words">
                          {t.review.weekly.pendingPrefix}{" "}
                          {selectedWeek.academic_pending ||
                            selectedWeek.project_blocked}
                        </p>
                      )}
                    </div>
                  )}

                  {/* 3. Self-Improvement Commitment */}
                  {hasImprove && (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 space-y-1 min-w-0">
                      <span className="font-semibold text-slate-300 block">
                        {t.review.weekly.improveTitle}
                      </span>
                      <p className="text-slate-400 whitespace-pre-wrap break-words">
                        {selectedWeek?.next_improve}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 1: SET WEEKLY TARGETS (WEEKLY PLAN)                */}
      {/* ======================================================== */}
      <Modal
        open={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title={t.review.weekly.modalPlanTitle}
      >
        <form onSubmit={savePlan} className="space-y-4">
          <div className="rounded-lg bg-blue-950/40 p-2.5 text-xs text-blue-200 border border-blue-500/30">
            {t.review.weekly.modalPlanHint}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => pullTelemetry("plan")}
              disabled={telemetryBusy}
              className="w-full min-h-10 !text-xs sm:min-h-0"
            >
              {telemetryBusy ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <DownloadCloud size={14} className="text-blue-300" />
              )}
              {telemetryBusy
                ? t.review.weekly.telemetryBusy
                : t.review.weekly.pullTelemetryBtn}
            </Button>

            <Link
              href={`/ai?prompt=${encodeURIComponent(t.ai.copilot.aiPlanWeekPrompt(selectedWeekStart))}&autorun=1`}
              onClick={() => setPlanModalOpen(false)}
              className="inline-flex min-h-10 sm:min-h-0 w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-950/35 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-900/45 hover:text-white active:scale-[0.97]"
            >
              <Sparkles size={13} className="text-cyan-400 shrink-0" />
              {t.ai.copilot.aiPlanWeekBtn}
            </Link>
          </div>

          <Field label={t.review.weekly.fieldPriorities}>
            <Textarea
              rows={3}
              value={form.next_priorities}
              onChange={(e) =>
                setForm({ ...form, next_priorities: e.target.value })
              }
              placeholder={t.review.weekly.prioritiesPlaceholder}
              required
            />
          </Field>

          <Field label={t.review.weekly.fieldTasksOpen}>
            <Textarea
              rows={2}
              value={form.task_open}
              onChange={(e) =>
                setForm({ ...form, task_open: e.target.value })
              }
              placeholder={t.review.weekly.tasksOpenPlaceholder}
            />
          </Field>

          <Field label={t.review.weekly.fieldDeadline}>
            <Textarea
              rows={1}
              value={form.task_next_deadline}
              onChange={(e) =>
                setForm({ ...form, task_next_deadline: e.target.value })
              }
              placeholder={t.review.weekly.deadlinePlaceholder}
            />
          </Field>

          <Field label={t.review.weekly.fieldLearning}>
            <Textarea
              rows={2}
              value={form.learning_what}
              onChange={(e) =>
                setForm({ ...form, learning_what: e.target.value })
              }
              placeholder={t.review.weekly.learningPlaceholder}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPlanModalOpen(false)}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit">
              <Target size={14} /> {t.review.weekly.savePlanBtn}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ======================================================== */}
      {/* MODAL 2: LOG WEEKLY REVIEW                               */}
      {/* ======================================================== */}
      <Modal
        open={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        title={t.review.weekly.modalReviewTitle}
      >
        <form onSubmit={saveReview} className="space-y-4">
          <div className="rounded-lg bg-emerald-950/40 p-2.5 text-xs text-emerald-200 border border-emerald-500/30">
            {t.review.weekly.modalReviewHint}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => pullTelemetry("review")}
              disabled={telemetryBusy}
              className="w-full min-h-10 !text-xs sm:min-h-0"
            >
              {telemetryBusy ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <DownloadCloud size={14} className="text-emerald-300" />
              )}
              {telemetryBusy
                ? t.review.weekly.telemetryBusy
                : t.review.weekly.pullTelemetryBtn}
            </Button>

            <Link
              href={`/ai?prompt=${encodeURIComponent(t.ai.copilot.aiReviewWeekPrompt(selectedWeekStart))}&autorun=1`}
              onClick={() => setReviewModalOpen(false)}
              className="inline-flex min-h-10 sm:min-h-0 w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-950/35 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-900/45 hover:text-white active:scale-[0.97]"
            >
              <Sparkles size={13} className="text-cyan-400 shrink-0" />
              {t.ai.copilot.aiReviewWeekBtn}
            </Link>
          </div>

          <Field label={t.review.weekly.fieldDone}>
            <Textarea
              rows={3}
              value={form.academic_done}
              onChange={(e) =>
                setForm({ ...form, academic_done: e.target.value })
              }
              placeholder={t.review.weekly.donePlaceholder}
              required
            />
          </Field>

          <Field label={t.review.weekly.fieldUnclear}>
            <Textarea
              rows={2}
              value={form.academic_unclear}
              onChange={(e) =>
                setForm({ ...form, academic_unclear: e.target.value })
              }
              placeholder={t.review.weekly.unclearPlaceholder}
            />
          </Field>

          <Field label={t.review.weekly.fieldPending}>
            <Textarea
              rows={2}
              value={form.academic_pending}
              onChange={(e) =>
                setForm({ ...form, academic_pending: e.target.value })
              }
              placeholder={t.review.weekly.pendingPlaceholder}
            />
          </Field>

          <Field label={t.review.weekly.fieldImprove}>
            <Textarea
              rows={2}
              value={form.next_improve}
              onChange={(e) =>
                setForm({ ...form, next_improve: e.target.value })
              }
              placeholder={t.review.weekly.improvePlaceholder}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setReviewModalOpen(false)}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit">
              <ClipboardList size={14} /> {t.review.weekly.saveReviewBtn}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
