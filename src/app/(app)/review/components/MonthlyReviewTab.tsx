"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { useLanguage } from "@/context/LanguageContext";
import { Button, Card, Field, Modal, Textarea, Input, useToast } from "@/components/ui";
import type { MonthlyPlan, MonthlyReview } from "@/lib/types";
import { getWibMonthStart } from "@/lib/date";
import { computePeriodBounds, synthesizeReviewDraft } from "@/lib/review-telemetry";
import { format } from "date-fns";
import { enUS, id as idLocale } from "date-fns/locale";
import {
  Pencil,
  BookOpen,
  AlertTriangle,
  Target,
  ClipboardList,
  Sparkles,
  Compass,
  Rocket,
  ChevronLeft,
  ChevronRight,
  DownloadCloud,
  Loader2,
} from "lucide-react";

const emptyMonthlyPlan: MonthlyPlan = {
  semester_id: null,
  month_start: "",
  focus: "",
  academic_goals: "",
  project_goals: "",
  priorities: "",
  notes: "",
};

const emptyMonthlyReview: MonthlyReview = {
  id: "",
  semester_id: null,
  month_start: "",
  academic_done: "",
  academic_pending: "",
  academic_unclear: "",
  learning_summary: "",
  project_progress: "",
  problems: "",
  improvements: "",
  next_focus: "",
};

export default function MonthlyReviewTab() {
  const supabase = createClient();
  const toast = useToast();
  const { currentSemesterId } = useSemesters();
  const { lang, t } = useLanguage();

  const [plans, setPlans] = useState<MonthlyPlan[]>([]);
  const [reviews, setReviews] = useState<MonthlyReview[]>([]);
  const [loading, setLoading] = useState(true);

  // Two independent modals
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const [planForm, setPlanForm] = useState(emptyMonthlyPlan);
  const [reviewForm, setReviewForm] = useState(emptyMonthlyReview);

  const [selectedMonthStart, setSelectedMonthStart] = useState(() =>
    getWibMonthStart()
  );
  const [telemetryBusy, setTelemetryBusy] = useState(false);

  const selectedYear = Number(selectedMonthStart.slice(0, 4));
  const selectedMonth = Number(selectedMonthStart.slice(5, 7));

  const monthOptions = t.review.monthly.months.map((label, idx) => ({
    value: idx + 1,
    label,
  }));

  const yearOptions = Array.from(
    { length: 7 },
    (_, index) => new Date().getFullYear() - 3 + index
  );

  const selectedPlan = plans.find(
    (item) => item.month_start === selectedMonthStart
  );

  const selectedReview = reviews.find(
    (item) => item.month_start === selectedMonthStart
  );

  async function load() {
    setLoading(true);

    let planQuery = supabase
      .from("monthly_plans")
      .select("*")
      .order("month_start", { ascending: false });

    let reviewQuery = supabase
      .from("monthly_reviews")
      .select("*")
      .order("month_start", { ascending: false });

    if (currentSemesterId) {
      planQuery = planQuery.eq("semester_id", currentSemesterId);
      reviewQuery = reviewQuery.eq("semester_id", currentSemesterId);
    }

    const [{ data: planData, error: planError }, { data: reviewData, error: reviewError }] =
      await Promise.all([planQuery, reviewQuery]);

    if (planError) {
      console.error("Failed to load Monthly Plan:", planError);
    }
    if (reviewError) {
      console.error("Failed to load Monthly Review:", reviewError);
    }

    setPlans((planData as MonthlyPlan[]) ?? []);
    setReviews((reviewData as MonthlyReview[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSemesterId]);

  function openPlanModal() {
    setPlanForm({
      id: selectedPlan?.id,
      semester_id: currentSemesterId,
      month_start: selectedMonthStart,
      focus: selectedPlan?.focus ?? "",
      academic_goals: selectedPlan?.academic_goals ?? "",
      project_goals: selectedPlan?.project_goals ?? "",
      priorities: selectedPlan?.priorities ?? "",
      notes: selectedPlan?.notes ?? "",
    });
    setPlanModalOpen(true);
  }

  function openReviewModal() {
    setReviewForm({
      id: selectedReview?.id ?? "",
      semester_id: currentSemesterId,
      month_start: selectedMonthStart,
      academic_done: selectedReview?.academic_done ?? "",
      academic_pending: selectedReview?.academic_pending ?? "",
      academic_unclear: selectedReview?.academic_unclear ?? "",
      learning_summary: selectedReview?.learning_summary ?? "",
      project_progress: selectedReview?.project_progress ?? "",
      problems: selectedReview?.problems ?? "",
      improvements: selectedReview?.improvements ?? "",
      next_focus: selectedReview?.next_focus ?? "",
    });
    setReviewModalOpen(true);
  }

  function shiftMonth(delta: number) {
    const [year, month] = selectedMonthStart.split("-").map(Number);
    if (!Number.isFinite(year) || !Number.isFinite(month)) return;
    const shifted = new Date(Date.UTC(year, month - 1 + delta, 1));
    setSelectedMonthStart(
      `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}-01`
    );
  }

  async function pullTelemetry(target: "plan" | "review") {
    if (!currentSemesterId) {
      toast.error(t.common.selectActiveSemesterFirst);
      return;
    }

    const bounds = computePeriodBounds("month", selectedMonthStart);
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
        toast.error(`${t.review.monthly.telemetryPullErr}: ${firstError.message}`);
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
          toast.info(t.review.monthly.telemetryNoData);
          return;
        }
        const planHasContent = Boolean(
          planForm.priorities?.trim() ||
            planForm.focus?.trim() ||
            planForm.academic_goals?.trim() ||
            planForm.project_goals?.trim()
        );
        if (
          planHasContent &&
          !window.confirm(t.review.monthly.telemetryOverwriteConfirm)
        ) {
          return;
        }
        setPlanForm({ ...planForm, priorities: draft.openTasksSummary });
        toast.success(t.review.monthly.telemetryFilled);
        return;
      }

      const reviewHasContent = Boolean(
        reviewForm.academic_done?.trim() ||
          reviewForm.learning_summary?.trim() ||
          reviewForm.project_progress?.trim() ||
          reviewForm.academic_unclear?.trim() ||
          reviewForm.problems?.trim() ||
          reviewForm.improvements?.trim()
      );
      const hasDraft = Boolean(
        draft.doneSummary ||
          draft.unclearSummary ||
          draft.projectSummary ||
          draft.learningSummary
      );
      if (!hasDraft) {
        toast.info(t.review.monthly.telemetryNoData);
        return;
      }
      if (
        reviewHasContent &&
        !window.confirm(t.review.monthly.telemetryOverwriteConfirm)
      ) {
        return;
      }

      setReviewForm({
        ...reviewForm,
        academic_done: draft.doneSummary || reviewForm.academic_done,
        academic_unclear: draft.unclearSummary || reviewForm.academic_unclear,
        project_progress: draft.projectSummary || reviewForm.project_progress,
        learning_summary: draft.learningSummary || reviewForm.learning_summary,
      });
      toast.success(t.review.monthly.telemetryFilled);
    } catch (err) {
      toast.error(
        `${t.review.monthly.telemetryPullErr}: ${err instanceof Error ? err.message : ""}`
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
      month_start: selectedMonthStart,
      focus: planForm.focus?.trim() || null,
      academic_goals: planForm.academic_goals?.trim() || null,
      project_goals: planForm.project_goals?.trim() || null,
      priorities: planForm.priorities?.trim() || null,
      notes: planForm.notes?.trim() || null,
    };

    const { error } = await supabase.from("monthly_plans").upsert(payload, {
      onConflict: "user_id,month_start",
    });

    if (error) {
      toast.error(`${t.review.monthly.toastSavePlanErr}: ${error.message}`);
      return;
    }

    toast.success(t.review.monthly.toastPlanSaved);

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
      month_start: selectedMonthStart,
      academic_done: reviewForm.academic_done?.trim() || null,
      academic_pending: reviewForm.academic_pending?.trim() || null,
      academic_unclear: reviewForm.academic_unclear?.trim() || null,
      learning_summary: reviewForm.learning_summary?.trim() || null,
      project_progress: reviewForm.project_progress?.trim() || null,
      problems: reviewForm.problems?.trim() || null,
      improvements: reviewForm.improvements?.trim() || null,
      next_focus: reviewForm.next_focus?.trim() || null,
    };

    const { error } = await supabase.from("monthly_reviews").upsert(payload, {
      onConflict: "user_id,month_start",
    });

    if (error) {
      toast.error(`${t.review.monthly.toastSaveReviewErr}: ${error.message}`);
      return;
    }

    toast.success(t.review.monthly.toastReviewSaved);

    setReviewModalOpen(false);
    await load();
  }

  const currentMonthLabel = format(new Date(`${selectedMonthStart}T00:00:00`), "MMMM yyyy", {
    locale: lang === "id" ? idLocale : enUS,
  });

  // Content-Driven checks
  const hasFocus = Boolean(selectedPlan?.focus?.trim());
  const hasAcademicGoals = Boolean(selectedPlan?.academic_goals?.trim());
  const hasProjectGoals = Boolean(selectedPlan?.project_goals?.trim());
  const hasPriorities = Boolean(selectedPlan?.priorities?.trim());
  const hasPlan = hasFocus || hasAcademicGoals || hasProjectGoals || hasPriorities;

  const hasAcademicDone = Boolean(
    selectedReview?.academic_done?.trim() ||
      selectedReview?.learning_summary?.trim() ||
      selectedReview?.project_progress?.trim()
  );
  const hasProblems = Boolean(
    selectedReview?.problems?.trim() ||
      selectedReview?.improvements?.trim() ||
      selectedReview?.academic_unclear?.trim()
  );
  const hasNextFocus = Boolean(selectedReview?.next_focus?.trim());
  const hasReview = hasAcademicDone || hasProblems || hasNextFocus;

  return (
    <div className="space-y-6">
      {/* 1. Horizontal Header: Select Month + Action Buttons */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-800/80 pb-4">
        <div className="w-full sm:w-auto">
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            {t.review.monthly.selectMonthLabel}
          </label>

          <div className="flex w-full items-center gap-1.5 sm:w-auto">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label={t.review.monthly.prevMonthBtn}
              title={t.review.monthly.prevMonthBtn}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-700/90 bg-[#0B1120] text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer sm:h-8 sm:w-8"
            >
              <ChevronLeft size={16} />
            </button>

            <div className="grid flex-1 grid-cols-2 gap-2 sm:flex sm:items-center">
              <select
              value={selectedMonth}
              onChange={(e) => {
                const month = Number(e.target.value);
                setSelectedMonthStart(
                  `${selectedYear}-${String(month).padStart(2, "0")}-01`
                );
              }}
              className="w-full sm:w-auto rounded-lg border border-slate-700/90 bg-[#0B1120] px-2.5 py-1.5 text-center [text-align-last:center] text-sm font-medium text-slate-100 shadow-2xs focus:border-blue-500 focus:outline-none cursor-pointer"
            >
              {monthOptions.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>

            <select
              value={selectedYear}
              onChange={(e) => {
                const year = Number(e.target.value);
                setSelectedMonthStart(
                  `${year}-${String(selectedMonth).padStart(2, "0")}-01`
                );
              }}
              className="w-full sm:w-auto rounded-lg border border-slate-700/90 bg-[#0B1120] px-2.5 py-1.5 text-center [text-align-last:center] text-sm font-medium text-slate-100 shadow-2xs focus:border-blue-500 focus:outline-none cursor-pointer"
            >
              {yearOptions.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
            </div>

            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label={t.review.monthly.nextMonthBtn}
              title={t.review.monthly.nextMonthBtn}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-700/90 bg-[#0B1120] text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer sm:h-8 sm:w-8"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:items-center">
          <Button
            variant="secondary"
            onClick={openPlanModal}
            className="!text-xs !py-1.5 w-full sm:w-auto shrink-0 whitespace-nowrap"
          >
            <Target size={14} className="text-blue-400 shrink-0" /> {t.review.monthly.setPlanBtn}
          </Button>

          <Button
            onClick={openReviewModal}
            className="!text-xs !py-1.5 w-full sm:w-auto shrink-0 whitespace-nowrap"
          >
            <ClipboardList size={14} className="shrink-0" /> {t.review.monthly.logReviewBtn}
          </Button>

          <Link
            href={`/ai?prompt=${encodeURIComponent(t.ai.copilot.aiEvaluateMonthPrompt)}&autorun=1`}
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-950/35 px-3 py-2 sm:py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-900/45 hover:text-white active:scale-[0.97] whitespace-nowrap"
          >
            <Sparkles size={13} className="text-cyan-400 shrink-0" />
            {t.ai.copilot.aiEvaluateWeekBtn}
          </Link>
        </div>
      </div>

      <div className="text-xs text-slate-400 font-medium">
        {t.review.monthly.monthlyPeriodLabel} <span className="text-slate-200 font-semibold">{currentMonthLabel}</span>
      </div>

      {/* 2. DUAL-PANEL LAYOUT (Side-by-side: Monthly Plan Left vs Monthly Review Right) */}
      {loading ? (
        <p className="text-sm text-slate-400 py-6">{t.review.monthly.loading}</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* ======================================================== */}
          {/* LEFT PANEL: Monthly Plan (Target Formulation)            */}
          {/* ======================================================== */}
          <Card interactive className="!p-5 h-full flex flex-col min-w-0 max-w-full overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3 mb-3.5 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-950/70 border border-blue-500/30 text-blue-400 shrink-0">
                  <Target size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-100 leading-tight truncate">
                    {t.review.monthly.planTitle}
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                    {t.review.monthly.planSubtitle}
                  </span>
                </div>
              </div>

              {hasPlan && (
                <button
                  onClick={openPlanModal}
                  className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-blue-400 hover:bg-blue-950/50 border border-blue-500/30 transition cursor-pointer"
                  title={t.review.monthly.editPlanBtn}
                >
                  <Pencil size={12} className="shrink-0" /> {t.review.monthly.editPlanBtn}
                </button>
              )}
            </div>

            <div className="flex-1 flex flex-col justify-between min-w-0">
              {!hasPlan ? (
                /* Compact Adaptive Empty State */
                <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center min-h-[240px]">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-200">
                    <Target size={15} className="text-blue-400" />
                    <span>{t.review.monthly.planEmptyTitle(currentMonthLabel)}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 mb-3">
                    {t.review.monthly.planEmptyDesc}
                  </p>
                  <div>
                    <Button
                      variant="secondary"
                      onClick={openPlanModal}
                      className="!text-xs !py-1"
                    >
                      <Sparkles size={12} /> {t.review.monthly.formulatePlanBtn}
                    </Button>
                  </div>
                </div>
              ) : (
                /* Content-Driven Plan Display (Only Render Non-Empty Sections) */
                <div className="space-y-3 text-xs min-w-0">
                  {/* 1. Core Focus */}
                  {hasFocus && (
                    <div className="rounded-xl border border-blue-900/60 bg-blue-950/30 p-3.5 space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 text-blue-300 font-bold text-xs">
                        <Compass size={14} className="text-blue-400 shrink-0" />
                        <span>{t.review.monthly.primaryFocusTitle}</span>
                      </div>
                      <p className="text-slate-100 font-bold text-sm leading-snug break-words">
                        {selectedPlan?.focus}
                      </p>
                    </div>
                  )}

                  {/* 2. Academic Goals */}
                  {hasAcademicGoals && (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 text-slate-200 font-bold text-xs">
                        <BookOpen size={14} className="text-slate-400 shrink-0" />
                        <span>{t.review.monthly.academicGoalsTitle}</span>
                      </div>
                      <p className="text-slate-300 whitespace-pre-wrap leading-relaxed break-words">
                        {selectedPlan?.academic_goals}
                      </p>
                    </div>
                  )}

                  {/* 3. Project Goals */}
                  {hasProjectGoals && (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 text-slate-200 font-bold text-xs">
                        <Rocket size={14} className="text-amber-400 shrink-0" />
                        <span>{t.review.monthly.projectGoalsTitle}</span>
                      </div>
                      <p className="text-slate-300 whitespace-pre-wrap leading-relaxed break-words">
                        {selectedPlan?.project_goals}
                      </p>
                    </div>
                  )}

                  {/* 4. Priorities */}
                  {hasPriorities && (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 space-y-1 min-w-0">
                      <span className="font-semibold text-slate-300 block">
                        {t.review.monthly.prioritiesNotesTitle}
                      </span>
                      <p className="text-slate-400 whitespace-pre-wrap break-words">
                        {selectedPlan?.priorities}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>

          {/* ======================================================== */}
          {/* RIGHT PANEL: Monthly Review (Retrospective)              */}
          {/* ======================================================== */}
          <Card interactive className="!p-5 h-full flex flex-col min-w-0 max-w-full overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3 mb-3.5 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-950/70 border border-emerald-500/30 text-emerald-400 shrink-0">
                  <ClipboardList size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-100 leading-tight truncate">
                    {t.review.monthly.reviewTitle}
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                    {t.review.monthly.reviewSubtitle}
                  </span>
                </div>
              </div>

              {hasReview && (
                <button
                  onClick={openReviewModal}
                  className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-emerald-400 hover:bg-emerald-950/50 border border-emerald-500/30 transition cursor-pointer"
                  title={t.review.monthly.editReviewBtn}
                >
                  <Pencil size={12} className="shrink-0" /> {t.review.monthly.editReviewBtn}
                </button>
              )}
            </div>

            <div className="flex-1 flex flex-col justify-between min-w-0">
              {!hasReview ? (
                /* Compact Adaptive Empty State */
                <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center min-h-[240px]">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-200">
                    <ClipboardList size={15} className="text-emerald-400" />
                    <span>{t.review.monthly.reviewEmptyTitle(currentMonthLabel)}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 mb-3">
                    {t.review.monthly.reviewEmptyDesc}
                  </p>
                  <div>
                    <Button onClick={openReviewModal} className="!text-xs !py-1">
                      <Sparkles size={12} /> {t.review.monthly.logReviewShortBtn}
                    </Button>
                  </div>
                </div>
              ) : (
                /* Content-Driven Review Display (Only Render Non-Empty Sections) */
                <div className="space-y-3 text-xs min-w-0">
                  {/* 1. Academic Accomplishments */}
                  {hasAcademicDone && (
                    <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/30 p-3.5 space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 text-emerald-300 font-bold text-xs">
                        <BookOpen size={14} className="text-emerald-400 shrink-0" />
                        <span>{t.review.monthly.accomplishmentsTitle}</span>
                      </div>
                      {selectedReview?.academic_done && (
                        <p className="text-slate-200 whitespace-pre-wrap leading-relaxed break-words">
                          {selectedReview.academic_done}
                        </p>
                      )}
                      {selectedReview?.learning_summary && (
                        <p className="text-[11px] text-slate-400 pt-1 border-t border-emerald-900/60 break-words">
                          {t.review.monthly.skillPrefix} {selectedReview.learning_summary}
                        </p>
                      )}
                      {selectedReview?.project_progress && (
                        <p className="text-[11px] text-slate-400 pt-1 border-t border-emerald-900/60 break-words">
                          {t.review.monthly.projectPrefix} {selectedReview.project_progress}
                        </p>
                      )}
                    </div>
                  )}

                  {/* 2. Roadblocks & Improvements */}
                  {hasProblems && (
                    <div className="rounded-xl border border-amber-900/60 bg-amber-950/30 p-3.5 space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 text-amber-300 font-bold text-xs">
                        <AlertTriangle size={14} className="text-amber-400 shrink-0" />
                        <span>{t.review.monthly.obstaclesTitle}</span>
                      </div>
                      {selectedReview?.problems && (
                        <p className="text-slate-200 whitespace-pre-wrap leading-relaxed break-words">
                          {selectedReview.problems}
                        </p>
                      )}
                      {selectedReview?.improvements && (
                        <p className="text-[11px] text-slate-400 pt-1 border-t border-amber-900/60 break-words">
                          {t.review.monthly.solutionPrefix} {selectedReview.improvements}
                        </p>
                      )}
                      {selectedReview?.academic_unclear && (
                        <p className="text-[11px] text-amber-300 pt-1 border-t border-amber-900/60 break-words">
                          {t.review.monthly.unresolvedPrefix} {selectedReview.academic_unclear}
                        </p>
                      )}
                    </div>
                  )}

                  {/* 3. Next Month Focus */}
                  {hasNextFocus && (
                    <div className="rounded-xl border border-blue-900/60 bg-blue-950/30 p-3.5 space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 text-blue-300 font-bold text-xs">
                        <Target size={14} className="text-blue-400 shrink-0" />
                        <span>{t.review.monthly.nextFocusTitle}</span>
                      </div>
                      <p className="text-slate-200 font-medium whitespace-pre-wrap leading-relaxed break-words">
                        {selectedReview?.next_focus}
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
      {/* MODAL 1: SET MONTHLY TARGETS (MONTHLY PLAN)              */}
      {/* ======================================================== */}
      <Modal
        open={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title={t.review.monthly.modalPlanTitle}
      >
        <form onSubmit={savePlan} className="space-y-4">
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
                ? t.review.monthly.telemetryBusy
                : t.review.monthly.pullTelemetryBtn}
            </Button>

            <Link
              href={`/ai?prompt=${encodeURIComponent(t.ai.copilot.aiPlanMonthPrompt(selectedMonthStart))}&autorun=1`}
              onClick={() => setPlanModalOpen(false)}
              className="inline-flex min-h-10 sm:min-h-0 w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-950/35 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-900/45 hover:text-white active:scale-[0.97]"
            >
              <Sparkles size={13} className="text-cyan-400 shrink-0" />
              {t.ai.copilot.aiPlanMonthBtn}
            </Link>
          </div>

          <Field label={t.review.monthly.fieldFocus}>
            <Input
              value={planForm.focus ?? ""}
              onChange={(e) =>
                setPlanForm({ ...planForm, focus: e.target.value })
              }
              placeholder={t.review.monthly.focusPlaceholder}
              required
            />
          </Field>

          <Field label={t.review.monthly.fieldAcademicGoals}>
            <Textarea
              rows={3}
              value={planForm.academic_goals ?? ""}
              onChange={(e) =>
                setPlanForm({ ...planForm, academic_goals: e.target.value })
              }
              placeholder={t.review.monthly.academicGoalsPlaceholder}
            />
          </Field>

          <Field label={t.review.monthly.fieldProjectGoals}>
            <Textarea
              rows={2}
              value={planForm.project_goals ?? ""}
              onChange={(e) =>
                setPlanForm({ ...planForm, project_goals: e.target.value })
              }
              placeholder={t.review.monthly.projectGoalsPlaceholder}
            />
          </Field>

          <Field label={t.review.monthly.fieldPriorities}>
            <Textarea
              rows={2}
              value={planForm.priorities ?? ""}
              onChange={(e) =>
                setPlanForm({ ...planForm, priorities: e.target.value })
              }
              placeholder={t.review.monthly.prioritiesPlaceholder}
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
              <Target size={14} /> {t.review.monthly.savePlanBtn}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ======================================================== */}
      {/* MODAL 2: LOG MONTHLY REVIEW                              */}
      {/* ======================================================== */}
      <Modal
        open={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        title={t.review.monthly.modalReviewTitle}
      >
        <form onSubmit={saveReview} className="space-y-4">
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
                ? t.review.monthly.telemetryBusy
                : t.review.monthly.pullTelemetryBtn}
            </Button>

            <Link
              href={`/ai?prompt=${encodeURIComponent(t.ai.copilot.aiReviewMonthPrompt(selectedMonthStart))}&autorun=1`}
              onClick={() => setReviewModalOpen(false)}
              className="inline-flex min-h-10 sm:min-h-0 w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-950/35 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-900/45 hover:text-white active:scale-[0.97]"
            >
              <Sparkles size={13} className="text-cyan-400 shrink-0" />
              {t.ai.copilot.aiReviewMonthBtn}
            </Link>
          </div>

          <Field label={t.review.monthly.fieldDone}>
            <Textarea
              rows={3}
              value={reviewForm.academic_done ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, academic_done: e.target.value })
              }
              placeholder={t.review.monthly.donePlaceholder}
              required
            />
          </Field>

          <Field label={t.review.monthly.fieldLearningSummary}>
            <Textarea
              rows={2}
              value={reviewForm.learning_summary ?? ""}
              onChange={(e) =>
                setReviewForm({
                  ...reviewForm,
                  learning_summary: e.target.value,
                })
              }
              placeholder={t.review.monthly.learningSummaryPlaceholder}
            />
          </Field>

          <Field label={t.review.monthly.fieldProblems}>
            <Textarea
              rows={2}
              value={reviewForm.problems ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, problems: e.target.value })
              }
              placeholder={t.review.monthly.problemsPlaceholder}
            />
          </Field>

          <Field label={t.review.monthly.fieldImprovements}>
            <Textarea
              rows={2}
              value={reviewForm.improvements ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, improvements: e.target.value })
              }
              placeholder={t.review.monthly.improvementsPlaceholder}
            />
          </Field>

          <Field label={t.review.monthly.fieldNextFocus}>
            <Textarea
              rows={2}
              value={reviewForm.next_focus ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, next_focus: e.target.value })
              }
              placeholder={t.review.monthly.nextFocusPlaceholder}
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
              <ClipboardList size={14} /> {t.review.monthly.saveReviewBtn}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
