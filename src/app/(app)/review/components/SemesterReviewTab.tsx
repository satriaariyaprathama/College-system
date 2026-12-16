"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { useLanguage } from "@/context/LanguageContext";
import { useUserPrefs } from "@/context/UserPrefsContext";
import { Badge, Button, Card, Field, Modal, Textarea, useToast } from "@/components/ui";
import { CompassCanvas } from "@/components/CompassCanvas";
import { RoadmapSimulator } from "@/components/RoadmapSimulator";
import type { SemesterReview, SemesterPlan, Course } from "@/lib/types";
import {
  calculateCoursesGpa,
  resolveSemesterTargetGpa,
  DEFAULT_SEMESTER_SKS,
  getRoadmapConfig,
  fetchSyncedRoadmapConfig,
} from "@/lib/gpa";
import {
  Pencil,
  GraduationCap,
  Award,
  Rocket,
  Lightbulb,
  CheckCircle2,
  Sparkles,
  Compass,
} from "lucide-react";

const emptySemesterReview: SemesterReview = {
  id: "",
  user_id: "",
  semester_id: "",
  academic_progress: "",
  skill_growth: "",
  self_learning: "",
  project_summary: "",
  portfolio_summary: "",
  problems: "",
  improvements: "",
  next_focus: "",
  created_at: "",
};

export default function SemesterReviewTab() {
  const supabase = createClient();
  const toast = useToast();
  const { currentSemesterId, currentSemester } = useSemesters();
  const { t } = useLanguage();
  const { prefs } = useUserPrefs();
  const targetGraduationSks = prefs.targetGraduationSks || 144;

  const [reviews, setReviews] = useState<SemesterReview[]>([]);
  const [semesterPlan, setSemesterPlan] = useState<SemesterPlan | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string>("");

  // Modals state
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  // Form states
  const [reviewForm, setReviewForm] = useState(emptySemesterReview);

  // Roadmap config (SSOT for the simulator; persisted to localStorage + user_metadata)
  const [roadmapSks, setRoadmapSks] = useState<Record<number, number>>(DEFAULT_SEMESTER_SKS);
  const [roadmapIpk, setRoadmapIpk] = useState<Record<number, string>>({});

  async function loadData() {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      setUserId(user.id);
      // 1. Baca localStorage terlebih dahulu untuk render cepat
      const localRoadmap = getRoadmapConfig(user.id);
      setRoadmapSks(localRoadmap.sks);
      setRoadmapIpk(localRoadmap.ipk);

      // 2. Sinkronkan dari user.user_metadata?.graduation_roadmap (jika ada di cloud)
      const syncedRoadmap = await fetchSyncedRoadmapConfig(
        supabase,
        user.id,
        user.user_metadata?.graduation_roadmap
      );
      setRoadmapSks(syncedRoadmap.sks);
      setRoadmapIpk(syncedRoadmap.ipk);
    }

    let reviewQuery = supabase
      .from("semester_reviews")
      .select("*")
      .order("created_at", { ascending: false });

    let planQuery = supabase
      .from("semester_plans")
      .select("*");

    let courseQuery = supabase
      .from("courses")
      .select("*");

    if (currentSemesterId) {
      reviewQuery = reviewQuery.eq("semester_id", currentSemesterId);
      planQuery = planQuery.eq("semester_id", currentSemesterId);
      courseQuery = courseQuery.eq("semester_id", currentSemesterId);
    }

    const [
      { data: reviewData, error: reviewErr },
      { data: planData, error: planErr },
      { data: courseData, error: courseErr },
    ] = await Promise.all([reviewQuery, planQuery, courseQuery]);

    if (reviewErr) console.error("Failed to load semester reviews:", reviewErr);
    if (planErr) console.error("Failed to load semester plan:", planErr);
    if (courseErr) console.error("Failed to load courses:", courseErr);

    setReviews((reviewData as SemesterReview[]) ?? []);
    setSemesterPlan(planData && planData.length > 0 ? (planData[0] as SemesterPlan) : null);
    setCourses((courseData as Course[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSemesterId]);

  const currentSksTotal = courses.reduce(
    (sum, c) => sum + (c.credits || 0),
    0
  );

  const currentReview = reviews.find(
    (r) => r.semester_id === currentSemesterId
  );

  const activeSmtNumber = currentSemester?.semester_number ?? 1;

  // Real course GPA calculation & SSOT target GPA from src/lib/gpa.ts
  const activeCourseGpa = calculateCoursesGpa(courses);
  const activeTargetGpa = resolveSemesterTargetGpa(
    activeSmtNumber,
    roadmapIpk,
    courses.length > 0 ? activeCourseGpa.gpa : undefined
  ).formatted;

  // Modal Semester Review
  function openReviewModal() {
    if (currentReview) {
      setReviewForm({
        id: currentReview.id,
        user_id: currentReview.user_id,
        semester_id: currentReview.semester_id,
        academic_progress: currentReview.academic_progress ?? "",
        skill_growth: currentReview.skill_growth ?? "",
        self_learning: currentReview.self_learning ?? "",
        project_summary: currentReview.project_summary ?? "",
        portfolio_summary: currentReview.portfolio_summary ?? "",
        problems: currentReview.problems ?? "",
        improvements: currentReview.improvements ?? "",
        next_focus: currentReview.next_focus ?? "",
        created_at: currentReview.created_at,
      });
    } else {
      setReviewForm(emptySemesterReview);
    }
    setReviewModalOpen(true);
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
      academic_progress: reviewForm.academic_progress?.trim() || null,
      skill_growth: reviewForm.skill_growth?.trim() || null,
      self_learning: reviewForm.self_learning?.trim() || null,
      project_summary: reviewForm.project_summary?.trim() || null,
      portfolio_summary: reviewForm.portfolio_summary?.trim() || null,
      problems: reviewForm.problems?.trim() || null,
      improvements: reviewForm.improvements?.trim() || null,
      next_focus: reviewForm.next_focus?.trim() || null,
    };

    const { error } = await supabase.from("semester_reviews").upsert(payload, {
      onConflict: "user_id,semester_id",
    });

    if (error) {
      toast.error(`${t.review.semester.toastSaveReviewErr}: ${error.message}`);
      return;
    }

    toast.success(t.review.semester.toastReviewSaved);

    setReviewModalOpen(false);
    await loadData();
  }

  return (
    <div className="space-y-8">
      {/* ======================================================== */}
      {/* 1. SEMESTER COMPASS — CURATED SPATIAL CANVAS (OPTION A+)  */}
      {/* ======================================================== */}
      <section className="space-y-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800/80 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Compass className="text-blue-400 shrink-0" size={18} />
              <h2 className="text-sm sm:text-base font-bold text-slate-100">
                {t.review.semester.compassTitle}
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{t.review.semester.compassDesc}</p>
          </div>
        </div>

        <CompassCanvas
          userId={userId}
          semesterId={currentSemesterId}
          semesterNumber={activeSmtNumber}
          semesterLabel={
            currentSemester
              ? currentSemester.label ||
                `${currentSemester.academic_year} · ${t.common.semesterLabel} ${currentSemester.semester_number}`
              : null
          }
          plan={semesterPlan}
          courses={courses}
          onSaved={loadData}
        />
      </section>

      {/* ======================================================== */}
      {/* 2. 8-SEMESTER WHAT-IF FLIGHT SIMULATOR                   */}
      {/* ======================================================== */}
      <section className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800/80 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <GraduationCap className="text-blue-400 shrink-0" size={18} />
              <h2 className="text-sm sm:text-base font-bold text-slate-100">
                {t.review.semester.roadmapTitle}
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{t.review.semester.roadmapDesc}</p>
          </div>
        </div>

        <RoadmapSimulator
          userId={userId}
          activeSemesterNumber={activeSmtNumber}
          targetGraduationSks={targetGraduationSks}
          courses={courses}
          initialSks={roadmapSks}
          initialIpk={roadmapIpk}
        />
      </section>

      {/* ======================================================== */}
      {/* 3. SEMESTER RETROSPECTIVE (SEMESTER REVIEW)              */}
      {/* ======================================================== */}
      <section className="space-y-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800/80 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Award className="text-blue-400 shrink-0" size={18} />
              <h2 className="text-sm sm:text-base font-bold text-slate-100">
                {t.review.semester.retroTitle}
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {t.review.semester.retroDesc}
            </p>
          </div>

          <Button
            onClick={openReviewModal}
            disabled={!currentSemesterId}
            className="w-full sm:w-auto justify-center shrink-0 whitespace-nowrap !text-xs !py-1.5"
          >
            <Pencil size={13} className="shrink-0" />{" "}
            {currentReview ? t.review.semester.editReviewBtn : t.review.semester.createReviewBtn}
          </Button>
        </div>

        {!currentSemesterId ? (
          <p className="text-xs text-amber-400">
            {t.review.semester.selectSemesterHint}
          </p>
        ) : loading ? (
          <p className="text-sm text-slate-400 py-6">{t.review.semester.loadingReview}</p>
        ) : !currentReview ? (
          /* Engaging Empty State */
          <Card interactive className="!p-8 text-center border-dashed border-2 border-slate-800 bg-[#0B1120]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-950/70 border border-blue-500/30 text-blue-400 mb-3">
              <Award size={22} />
            </div>
            <h3 className="text-sm font-bold text-slate-100">
              {t.review.semester.emptyRetroTitle(activeSmtNumber)}
            </h3>
            <p className="mt-1 text-xs text-slate-400 max-w-md mx-auto">
              {t.review.semester.emptyRetroDesc}
            </p>
            <div className="mt-4">
              <Button onClick={openReviewModal}>
                <Sparkles size={14} /> {t.review.semester.createRetroNowBtn}
              </Button>
            </div>
          </Card>
        ) : (
          /* Rich Semester Retrospective Display Card */
          <Card interactive className="!p-6 space-y-6 border-slate-800 bg-[#0F172A] shadow-xs">
            {/* Retrospective Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-950/70 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                    <CheckCircle2 size={13} /> {t.review.semester.retroSavedBadge}
                  </span>
                  <Badge color="indigo">{t.review.semester.targetGpaBadge(activeTargetGpa)}</Badge>
                  <Badge color="emerald">{t.review.semester.catalogGpaBadge(activeCourseGpa.formatted)}</Badge>
                  <span className="text-xs font-semibold text-slate-300">
                    {t.review.semester.enrolledSksText(currentSksTotal)}
                  </span>
                </div>
                <h2 className="mt-1.5 text-base font-bold text-slate-100">
                  {t.review.semester.retroReportTitle}{" "}
                  {currentSemester?.label ||
                    `${currentSemester?.academic_year} · ${t.common.semesterLabel} ${currentSemester?.semester_number}`}
                </h2>
              </div>

              <Button
                variant="secondary"
                onClick={openReviewModal}
                className="shrink-0 !text-xs !py-1.5"
              >
                <Pencil size={13} /> {t.review.semester.editReviewBtn}
              </Button>
            </div>

            {/* Three Pillars of Semester Evaluation */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Pillar 1: Academic Accomplishments */}
              <div className="rounded-xl border border-blue-500/30 bg-blue-950/20 p-4 space-y-3">
                <div className="flex items-center gap-2 text-blue-300">
                  <GraduationCap size={18} className="shrink-0 text-blue-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider">
                    {t.review.semester.pillarAcademicTitle}
                  </h3>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-200 block mb-0.5">
                      {t.review.semester.pillarAcademicLabel}
                    </span>
                    <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {currentReview.academic_progress || (
                        <span className="text-slate-400 italic">
                          {t.review.semester.notRecorded}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Pillar 2: Skills & Project Portfolio */}
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-3">
                <div className="flex items-center gap-2 text-emerald-300">
                  <Rocket size={18} className="shrink-0 text-emerald-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider">
                    {t.review.semester.pillarSkillsTitle}
                  </h3>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-200 block mb-0.5">
                      {t.review.semester.pillarSkillsLabel}
                    </span>
                    <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {currentReview.skill_growth ||
                        currentReview.self_learning || (
                          <span className="text-slate-400 italic">
                            {t.review.semester.notRecorded}
                          </span>
                        )}
                    </p>
                  </div>

                  {(currentReview.project_summary ||
                    currentReview.portfolio_summary) && (
                    <div className="pt-2 border-t border-emerald-500/20">
                      <span className="font-semibold text-slate-200 block mb-0.5">
                        {t.review.semester.pillarPortfolioLabel}
                      </span>
                      <p className="text-slate-300 whitespace-pre-wrap">
                        {currentReview.project_summary ||
                          currentReview.portfolio_summary}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Pillar 3: Evaluation, Solutions & Commitments */}
              <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 space-y-3">
                <div className="flex items-center gap-2 text-amber-300">
                  <Lightbulb size={18} className="shrink-0 text-amber-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider">
                    {t.review.semester.pillarEvalTitle}
                  </h3>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-200 block mb-0.5">
                      {t.review.semester.pillarProblemsLabel}
                    </span>
                    <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {currentReview.problems || (
                        <span className="text-slate-400 italic">
                          {t.review.semester.noProblems}
                        </span>
                      )}
                    </p>
                  </div>

                  {currentReview.improvements && (
                    <div className="pt-2 border-t border-amber-500/20">
                      <span className="font-semibold text-slate-200 block mb-0.5">
                        {t.review.semester.pillarImprovementsLabel}
                      </span>
                      <p className="text-slate-300 whitespace-pre-wrap">
                        {currentReview.improvements}
                      </p>
                    </div>
                  )}

                  {currentReview.next_focus && (
                    <div className="pt-2 border-t border-amber-500/20">
                      <span className="font-semibold text-slate-200 block mb-0.5">
                        {t.review.semester.pillarNextFocusLabel}
                      </span>
                      <p className="text-slate-100 font-medium whitespace-pre-wrap">
                        {currentReview.next_focus}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Card>
        )}
      </section>


      {/* ======================================================== */}
      {/* MODAL 3: SEMESTER RETROSPECTIVE (SEMESTER REVIEW)        */}
      {/* ======================================================== */}
      <Modal
        open={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        title={t.review.semester.modalRetroTitle(activeSmtNumber)}
      >
        <form onSubmit={saveReview} className="space-y-4">
          <Link
            href={`/ai?prompt=${encodeURIComponent(
              t.ai.copilot.aiReviewSemesterPrompt(activeSmtNumber)
            )}&autorun=1`}
            onClick={() => setReviewModalOpen(false)}
            className="inline-flex min-h-10 sm:min-h-0 w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-950/35 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-900/45 hover:text-white active:scale-[0.97]"
          >
            <Sparkles size={13} className="text-cyan-400 shrink-0" />
            {t.ai.copilot.aiReviewSemesterBtn}
          </Link>
          <Field label={t.review.semester.fieldRetroAcademic}>
            <Textarea
              rows={3}
              value={reviewForm.academic_progress ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, academic_progress: e.target.value })
              }
              placeholder={t.review.semester.retroAcademicPlaceholder}
              required
            />
          </Field>

          <Field label={t.review.semester.fieldRetroSkills}>
            <Textarea
              rows={2}
              value={reviewForm.skill_growth ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, skill_growth: e.target.value })
              }
              placeholder={t.review.semester.retroSkillsPlaceholder}
            />
          </Field>

          <Field label={t.review.semester.fieldRetroProjects}>
            <Textarea
              rows={2}
              value={reviewForm.project_summary ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, project_summary: e.target.value })
              }
              placeholder={t.review.semester.retroProjectsPlaceholder}
            />
          </Field>

          <Field label={t.review.semester.fieldRetroProblems}>
            <Textarea
              rows={2}
              value={reviewForm.problems ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, problems: e.target.value })
              }
              placeholder={t.review.semester.retroProblemsPlaceholder}
            />
          </Field>

          <Field label={t.review.semester.fieldRetroImprovements}>
            <Textarea
              rows={2}
              value={reviewForm.improvements ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, improvements: e.target.value })
              }
              placeholder={t.review.semester.retroImprovementsPlaceholder}
            />
          </Field>

          <Field label={t.review.semester.fieldRetroNextFocus}>
            <Textarea
              rows={2}
              value={reviewForm.next_focus ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, next_focus: e.target.value })
              }
              placeholder={t.review.semester.retroNextFocusPlaceholder}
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
              <Award size={14} /> {t.review.semester.saveRetroBtn}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
