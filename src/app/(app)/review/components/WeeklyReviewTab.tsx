"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { Button, Card, Field, Modal, Textarea, useToast } from "@/components/ui";
import type { WeeklyReview } from "@/lib/types";
import { getMondayOfWeek } from "@/lib/date";
import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import {
  Pencil,
  Trophy,
  AlertTriangle,
  Compass,
  Clock,
  Sparkles,
  Target,
  ClipboardList,
} from "lucide-react";

const emptyWeekly = {
  id: "" as string | null,
  week_start: getMondayOfWeek(new Date()),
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
  const [items, setItems] = useState<WeeklyReview[]>([]);
  const [loading, setLoading] = useState(true);

  // Two independent modals
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const [form, setForm] = useState(emptyWeekly);
  const [selectedWeekStart, setSelectedWeekStart] = useState(() =>
    getMondayOfWeek(new Date())
  );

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
      toast.error(`Gagal memuat Weekly Review: ${error.message}`);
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
      toast.error(`Gagal menyimpan Weekly Plan: ${error.message}`);
      return;
    }

    toast.success("Weekly Plan tersimpan.");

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
      toast.error(`Gagal menyimpan Weekly Review: ${error.message}`);
      return;
    }

    toast.success("Weekly Review tersimpan.");

    setReviewModalOpen(false);
    await load();
  }

  // Display date formatting
  const weekDateObj = new Date(`${selectedWeekStart}T00:00:00`);
  const formattedWeekLabel = !isNaN(weekDateObj.getTime())
    ? format(weekDateObj, "EEEE, MMMM d, yyyy", { locale: enUS })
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
            Select Evaluation Week
          </label>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <input
              type="date"
              value={selectedWeekStart}
              onChange={(e) => {
                if (!e.target.value) return;
                setSelectedWeekStart(
                  getMondayOfWeek(new Date(`${e.target.value}T00:00:00`))
                );
              }}
              className="w-full sm:w-auto rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-1.5 text-sm font-medium text-slate-100 shadow-2xs focus:border-blue-500 focus:outline-none"
            />
            <span className="text-xs text-slate-400">
              (Monday: {selectedWeekStart})
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex">
          <Button
            variant="secondary"
            onClick={openPlanModal}
            className="!text-xs !py-1.5 w-full sm:w-auto shrink-0 whitespace-nowrap"
          >
            <Target size={14} className="text-blue-400 shrink-0" /> Set Weekly Plan
          </Button>

          <Button
            onClick={openReviewModal}
            className="!text-xs !py-1.5 w-full sm:w-auto shrink-0 whitespace-nowrap"
          >
            <ClipboardList size={14} className="shrink-0" /> Log Weekly Review
          </Button>
        </div>
      </div>

      <div className="text-xs text-slate-400 font-medium">
        Week Period: <span className="text-slate-200 font-semibold">{formattedWeekLabel}</span>
      </div>

      {/* 2. DUAL-PANEL LAYOUT (Side-by-side: Plan Left vs Review Right) */}
      {loading ? (
        <p className="text-sm text-slate-400 py-6">Loading weekly data...</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* ======================================================== */}
          {/* LEFT PANEL: 🎯 Weekly Plan (Early Week Targets - Monday) */}
          {/* ======================================================== */}
          <Card className="!p-5 h-full flex flex-col min-w-0 max-w-full overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3 mb-3.5 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-950/70 border border-blue-500/30 text-blue-400 shrink-0">
                  <Target size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-100 leading-tight truncate">
                    Weekly Plan (Early Week Targets)
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                    Formulated every Monday morning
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
                    <span>No strategic plan set for this week</span>
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 mb-3">
                    Define core objectives and priorities early to guide your academic focus throughout the week.
                  </p>
                  <div>
                    <Button
                      variant="secondary"
                      onClick={openPlanModal}
                      className="!text-xs !py-1"
                    >
                      <Sparkles size={12} /> + Set Weekly Targets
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
                        <span>Top 3 Strategic Priorities</span>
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
                        Key Assignments & Deadlines:
                      </span>
                      {selectedWeek?.task_open && (
                        <p className="text-slate-400 whitespace-pre-wrap break-words">
                          {selectedWeek.task_open}
                        </p>
                      )}
                      {selectedWeek?.task_next_deadline && (
                        <p className="text-[11px] text-amber-300 font-medium pt-1 border-t border-slate-800">
                          ⏰ Deadline: {selectedWeek.task_next_deadline}
                        </p>
                      )}
                    </div>
                  )}

                  {/* 3. Independent Study & Concepts */}
                  {hasLearning && (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 space-y-1 min-w-0">
                      <span className="font-semibold text-slate-300 block">
                        Self-Study & Conceptual Focus:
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
          {/* RIGHT PANEL: 📋 Weekly Review (Evaluation - Sunday)      */}
          {/* ======================================================== */}
          <Card className="!p-5 h-full flex flex-col min-w-0 max-w-full overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3 mb-3.5 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-950/70 border border-emerald-500/30 text-emerald-400 shrink-0">
                  <ClipboardList size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-100 leading-tight truncate">
                    Weekly Review (Retrospective & Outcomes)
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                    Evaluated every Sunday evening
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
                    <Clock size={15} className="text-emerald-400" />
                    <span>No weekly review logged yet</span>
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 mb-3">
                    Compare realized outcomes against the targeted objectives on the left for objective reflection.
                  </p>
                  <div>
                    <Button onClick={openReviewModal} className="!text-xs !py-1">
                      <Sparkles size={12} /> + Log Weekly Review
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
                        <span>Weekly Wins & Milestones</span>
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
                        <span>Roadblocks & Unresolved Topics</span>
                      </div>
                      {selectedWeek?.academic_unclear && (
                        <p className="text-slate-200 whitespace-pre-wrap leading-relaxed break-words">
                          {selectedWeek.academic_unclear}
                        </p>
                      )}
                      {(selectedWeek?.academic_pending ||
                        selectedWeek?.project_blocked) && (
                        <p className="text-[11px] text-amber-300 pt-1 border-t border-amber-900/60 break-words">
                          Pending:{" "}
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
                        Self-Improvement Commitment:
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
        title="Weekly Strategic Plan (Early Week Targets)"
      >
        <form onSubmit={savePlan} className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          <div className="rounded-lg bg-blue-950/40 p-2.5 text-xs text-blue-200 border border-blue-500/30">
            Define 3 core priorities and impending deadlines early in the week to structure your study schedule with executive focus.
          </div>

          <Field label="Top 3 Strategic Priorities This Week">
            <Textarea
              rows={3}
              value={form.next_priorities}
              onChange={(e) =>
                setForm({ ...form, next_priorities: e.target.value })
              }
              placeholder="1. Complete lab report draft before Thursday&#10;2. Semester advisory consultation with DPA&#10;3. Deep-dive into graph algorithms"
              required
            />
          </Field>

          <Field label="Key Assignments & Open Obligations">
            <Textarea
              rows={2}
              value={form.task_open}
              onChange={(e) =>
                setForm({ ...form, task_open: e.target.value })
              }
              placeholder="Assignments to draft, coursework deliverables, or projects due this week..."
            />
          </Field>

          <Field label="Imminent Deadlines (Optional)">
            <Textarea
              rows={1}
              value={form.task_next_deadline}
              onChange={(e) =>
                setForm({ ...form, task_next_deadline: e.target.value })
              }
              placeholder="e.g. Wednesday 11:59 PM - E-Learning Online Quiz"
            />
          </Field>

          <Field label="Self-Study & Conceptual Focus">
            <Textarea
              rows={2}
              value={form.learning_what}
              onChange={(e) =>
                setForm({ ...form, learning_what: e.target.value })
              }
              placeholder="Technical skills, chapters, or concepts to master this week..."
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
              <Target size={14} /> Save Weekly Plan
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
        title="Weekly Retrospective (Outcomes Evaluation)"
      >
        <form onSubmit={saveReview} className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          <div className="rounded-lg bg-emerald-950/40 p-2.5 text-xs text-emerald-200 border border-emerald-500/30">
            Reflect on week-ending outcomes: mastery achieved, conceptual roadblocks, and honest self-critique.
          </div>

          <Field label="Completed Tasks & Mastered Concepts">
            <Textarea
              rows={3}
              value={form.academic_done}
              onChange={(e) =>
                setForm({ ...form, academic_done: e.target.value })
              }
              placeholder="Lab tasks submitted, quiz distinctions, tree data structures understood..."
              required
            />
          </Field>

          <Field label="Unresolved Topics & Conceptual Roadblocks">
            <Textarea
              rows={2}
              value={form.academic_unclear}
              onChange={(e) =>
                setForm({ ...form, academic_unclear: e.target.value })
              }
              placeholder="Theoretical concepts that remain unclear and require lecturer/TA guidance..."
            />
          </Field>

          <Field label="Deferred Tasks & Blockers">
            <Textarea
              rows={2}
              value={form.academic_pending}
              onChange={(e) =>
                setForm({ ...form, academic_pending: e.target.value })
              }
              placeholder="Assignments or project deliverables postponed or obstructed this week..."
            />
          </Field>

          <Field label="Self-Improvement Commitments for Next Week">
            <Textarea
              rows={2}
              value={form.next_improve}
              onChange={(e) =>
                setForm({ ...form, next_improve: e.target.value })
              }
              placeholder="Habits to refine: avoid late nights, commence assignments early on Monday..."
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
              <ClipboardList size={14} /> Save Weekly Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
