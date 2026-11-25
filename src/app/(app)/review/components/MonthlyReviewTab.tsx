"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { Button, Card, Field, Modal, Textarea, Input, useToast } from "@/components/ui";
import type { MonthlyPlan, MonthlyReview } from "@/lib/types";
import { getMonthStart, formatMonthLabel } from "@/lib/date";
import {
  Pencil,
  BookOpen,
  AlertTriangle,
  Target,
  ClipboardList,
  Sparkles,
  Compass,
  Rocket,
} from "lucide-react";

const emptyMonthlyPlan: MonthlyPlan = {
  semester_id: null,
  month_start: getMonthStart(new Date()),
  focus: "",
  academic_goals: "",
  project_goals: "",
  priorities: "",
  notes: "",
};

const emptyMonthlyReview: MonthlyReview = {
  id: "",
  semester_id: null,
  month_start: getMonthStart(new Date()),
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

  const [plans, setPlans] = useState<MonthlyPlan[]>([]);
  const [reviews, setReviews] = useState<MonthlyReview[]>([]);
  const [loading, setLoading] = useState(true);

  // Two independent modals
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const [planForm, setPlanForm] = useState(emptyMonthlyPlan);
  const [reviewForm, setReviewForm] = useState(emptyMonthlyReview);

  const [selectedMonthStart, setSelectedMonthStart] = useState(() =>
    getMonthStart(new Date())
  );

  const selectedYear = Number(selectedMonthStart.slice(0, 4));
  const selectedMonth = Number(selectedMonthStart.slice(5, 7));

  const monthOptions = [
    { value: 1, label: "January" },
    { value: 2, label: "February" },
    { value: 3, label: "March" },
    { value: 4, label: "April" },
    { value: 5, label: "May" },
    { value: 6, label: "June" },
    { value: 7, label: "July" },
    { value: 8, label: "August" },
    { value: 9, label: "September" },
    { value: 10, label: "October" },
    { value: 11, label: "November" },
    { value: 12, label: "December" },
  ];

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

  async function savePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!currentSemesterId) {
      toast.error("Pilih semester aktif pada sidebar terlebih dahulu.");
      return;
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      toast.error("Sesi berakhir. Silakan login kembali.");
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
      toast.error(`Gagal menyimpan Monthly Plan: ${error.message}`);
      return;
    }

    toast.success("Monthly Plan tersimpan.");

    setPlanModalOpen(false);
    await load();
  }

  async function saveReview(e: React.FormEvent) {
    e.preventDefault();
    if (!currentSemesterId) {
      toast.error("Pilih semester aktif pada sidebar terlebih dahulu.");
      return;
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      toast.error("Sesi berakhir. Silakan login kembali.");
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
      toast.error(`Gagal menyimpan Monthly Review: ${error.message}`);
      return;
    }

    toast.success("Monthly Review tersimpan.");

    setReviewModalOpen(false);
    await load();
  }

  const currentMonthLabel = formatMonthLabel(selectedMonthStart);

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
            Select Review Month
          </label>

          <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:items-center">
            <select
              value={selectedMonth}
              onChange={(e) => {
                const month = Number(e.target.value);
                setSelectedMonthStart(
                  `${selectedYear}-${String(month).padStart(2, "0")}-01`
                );
              }}
              className="w-full sm:w-auto rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-1.5 text-sm font-medium text-slate-100 shadow-2xs focus:border-blue-500 focus:outline-none cursor-pointer"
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
              className="w-full sm:w-auto rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-1.5 text-sm font-medium text-slate-100 shadow-2xs focus:border-blue-500 focus:outline-none cursor-pointer"
            >
              {yearOptions.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex">
          <Button
            variant="secondary"
            onClick={openPlanModal}
            className="!text-xs !py-1.5 w-full sm:w-auto shrink-0 whitespace-nowrap"
          >
            <Target size={14} className="text-blue-400 shrink-0" /> Set Monthly Plan
          </Button>

          <Button
            onClick={openReviewModal}
            className="!text-xs !py-1.5 w-full sm:w-auto shrink-0 whitespace-nowrap"
          >
            <ClipboardList size={14} className="shrink-0" /> Log Monthly Review
          </Button>
        </div>
      </div>

      <div className="text-xs text-slate-400 font-medium">
        Monthly Period: <span className="text-slate-200 font-semibold">{currentMonthLabel}</span>
      </div>

      {/* 2. DUAL-PANEL LAYOUT (Side-by-side: Monthly Plan Left vs Monthly Review Right) */}
      {loading ? (
        <p className="text-sm text-slate-400 py-6">Loading monthly data...</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* ======================================================== */}
          {/* LEFT PANEL: 🎯 Monthly Plan (Target Formulation)        */}
          {/* ======================================================== */}
          <Card className="!p-5 h-full flex flex-col min-w-0 max-w-full overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3 mb-3.5 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-950/70 border border-blue-500/30 text-blue-400 shrink-0">
                  <Target size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-100 leading-tight truncate">
                    Monthly Plan (Strategic Objectives)
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                    Formulated at the start of the month
                  </span>
                </div>
              </div>

              {hasPlan && (
                <button
                  onClick={openPlanModal}
                  className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-blue-400 hover:bg-blue-950/50 border border-blue-500/30 transition cursor-pointer"
                  title="Edit Plan"
                >
                  <Pencil size={12} className="shrink-0" /> Edit Plan
                </button>
              )}
            </div>

            <div className="flex-1 flex flex-col justify-between min-w-0">
              {!hasPlan ? (
                /* Compact Adaptive Empty State */
                <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center min-h-[240px]">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-200">
                    <Target size={15} className="text-blue-400" />
                    <span>No strategic objectives set for {currentMonthLabel}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 mb-3">
                    Define your primary focus, coursework milestones, and project deliverables for the upcoming month.
                  </p>
                  <div>
                    <Button
                      variant="secondary"
                      onClick={openPlanModal}
                      className="!text-xs !py-1"
                    >
                      <Sparkles size={12} /> + Formulate Monthly Plan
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
                        <span>Primary Monthly Focus</span>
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
                        <span>Academic & Coursework Goals</span>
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
                        <span>Projects & Skill Milestones</span>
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
                        Strategic Priorities & Notes:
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
          {/* RIGHT PANEL: 📋 Monthly Review (Retrospective)           */}
          {/* ======================================================== */}
          <Card className="!p-5 h-full flex flex-col min-w-0 max-w-full overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3 mb-3.5 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-950/70 border border-emerald-500/30 text-emerald-400 shrink-0">
                  <ClipboardList size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-100 leading-tight truncate">
                    Monthly Review (End-of-Month Retrospective)
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                    Evaluated at month end
                  </span>
                </div>
              </div>

              {hasReview && (
                <button
                  onClick={openReviewModal}
                  className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-emerald-400 hover:bg-emerald-950/50 border border-emerald-500/30 transition cursor-pointer"
                  title="Edit Review"
                >
                  <Pencil size={12} className="shrink-0" /> Edit Review
                </button>
              )}
            </div>

            <div className="flex-1 flex flex-col justify-between min-w-0">
              {!hasReview ? (
                /* Compact Adaptive Empty State */
                <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center min-h-[240px]">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-200">
                    <ClipboardList size={15} className="text-emerald-400" />
                    <span>No review logged for {currentMonthLabel} yet</span>
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 mb-3">
                    Compare realized achievements against targeted objectives on the left for strategic reflection.
                  </p>
                  <div>
                    <Button onClick={openReviewModal} className="!text-xs !py-1">
                      <Sparkles size={12} /> + Log Monthly Review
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
                        <span>Academic Accomplishments & Self-Study</span>
                      </div>
                      {selectedReview?.academic_done && (
                        <p className="text-slate-200 whitespace-pre-wrap leading-relaxed break-words">
                          {selectedReview.academic_done}
                        </p>
                      )}
                      {selectedReview?.learning_summary && (
                        <p className="text-[11px] text-slate-400 pt-1 border-t border-emerald-900/60 break-words">
                          Skill: {selectedReview.learning_summary}
                        </p>
                      )}
                      {selectedReview?.project_progress && (
                        <p className="text-[11px] text-slate-400 pt-1 border-t border-emerald-900/60 break-words">
                          Project: {selectedReview.project_progress}
                        </p>
                      )}
                    </div>
                  )}

                  {/* 2. Roadblocks & Improvements */}
                  {hasProblems && (
                    <div className="rounded-xl border border-amber-900/60 bg-amber-950/30 p-3.5 space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 text-amber-300 font-bold text-xs">
                        <AlertTriangle size={14} className="text-amber-400 shrink-0" />
                        <span>Obstacles & Improvement Actions</span>
                      </div>
                      {selectedReview?.problems && (
                        <p className="text-slate-200 whitespace-pre-wrap leading-relaxed break-words">
                          {selectedReview.problems}
                        </p>
                      )}
                      {selectedReview?.improvements && (
                        <p className="text-[11px] text-slate-400 pt-1 border-t border-amber-900/60 break-words">
                          Solution: {selectedReview.improvements}
                        </p>
                      )}
                      {selectedReview?.academic_unclear && (
                        <p className="text-[11px] text-amber-300 pt-1 border-t border-amber-900/60 break-words">
                          Unresolved topics: {selectedReview.academic_unclear}
                        </p>
                      )}
                    </div>
                  )}

                  {/* 3. Next Month Focus */}
                  {hasNextFocus && (
                    <div className="rounded-xl border border-blue-900/60 bg-blue-950/30 p-3.5 space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 text-blue-300 font-bold text-xs">
                        <Target size={14} className="text-blue-400 shrink-0" />
                        <span>Next Month Commitment & Focus</span>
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
        title="Monthly Strategic Plan (Target Formulation)"
      >
        <form onSubmit={savePlan} className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          <Field label="Primary Monthly Focus">
            <Input
              value={planForm.focus ?? ""}
              onChange={(e) =>
                setPlanForm({ ...planForm, focus: e.target.value })
              }
              placeholder="e.g. Master Complex SQL & Ship Web Engineering Project"
              required
            />
          </Field>

          <Field label="Academic & Coursework Goals">
            <Textarea
              rows={3}
              value={planForm.academic_goals ?? ""}
              onChange={(e) =>
                setPlanForm({ ...planForm, academic_goals: e.target.value })
              }
              placeholder="Quiz score targets, Midterm/Final preparation, 100% lecture attendance..."
            />
          </Field>

          <Field label="Projects & Skill Milestones">
            <Textarea
              rows={2}
              value={planForm.project_goals ?? ""}
              onChange={(e) =>
                setPlanForm({ ...planForm, project_goals: e.target.value })
              }
              placeholder="Key product features to ship, new technologies to research..."
            />
          </Field>

          <Field label="Strategic Priorities & Action Steps">
            <Textarea
              rows={2}
              value={planForm.priorities ?? ""}
              onChange={(e) =>
                setPlanForm({ ...planForm, priorities: e.target.value })
              }
              placeholder="Key priority deliverables this month..."
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPlanModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">
              <Target size={14} /> Save Monthly Plan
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
        title="Monthly Retrospective (Evaluation & Review)"
      >
        <form onSubmit={saveReview} className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          <Field label="Academic Milestones & Mastered Concepts">
            <Textarea
              rows={3}
              value={reviewForm.academic_done ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, academic_done: e.target.value })
              }
              placeholder="Completed coursework chapters, exams/quizzes successfully taken..."
              required
            />
          </Field>

          <Field label="Self-Study & Project Deliverables Summary">
            <Textarea
              rows={2}
              value={reviewForm.learning_summary ?? ""}
              onChange={(e) =>
                setReviewForm({
                  ...reviewForm,
                  learning_summary: e.target.value,
                })
              }
              placeholder="New technical skills acquired, GitHub repositories/projects completed..."
            />
          </Field>

          <Field label="Challenges & Obstacles Encountered">
            <Textarea
              rows={2}
              value={reviewForm.problems ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, problems: e.target.value })
              }
              placeholder="Time management bottlenecks, complex theoretical concepts..."
            />
          </Field>

          <Field label="Solutions & Strategic Adjustments">
            <Textarea
              rows={2}
              value={reviewForm.improvements ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, improvements: e.target.value })
              }
              placeholder="Tactical adjustments to overcome difficulties and maintain velocity..."
            />
          </Field>

          <Field label="Commitments & Key Focus for Next Month">
            <Textarea
              rows={2}
              value={reviewForm.next_focus ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, next_focus: e.target.value })
              }
              placeholder="Core strategic focal points for the upcoming month..."
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setReviewModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">
              <ClipboardList size={14} /> Save Monthly Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
