"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { useLanguage } from "@/context/LanguageContext";
import { useUserPrefs } from "@/context/UserPrefsContext";
import { Badge, Button, Card, Field, Modal, Textarea, Input, useToast } from "@/components/ui";
import type { SemesterReview, SemesterPlan, Course } from "@/lib/types";
import {
  calculateCoursesGpa,
  calculateCumulativeSks,
  calculateProjectedCumulativeGpa,
  evaluateSksWorkload,
  resolveSemesterTargetGpa,
  DEFAULT_SEMESTER_SKS,
  getRoadmapConfig,
  fetchSyncedRoadmapConfig,
  persistRoadmapConfig,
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
  BookOpen,
  Wrench,
  ShieldCheck,
  Settings2,
} from "lucide-react";

// Helper to extract concise bullet points (max 2-3 items) for the mind map diagram
function parseBulletPoints(text: string | null | undefined, maxItems = 3): string[] {
  if (!text || !text.trim()) return [];

  // Split by newlines first
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^[-*•–—\d.)\s]+/, "").trim())
    .filter((line) => line.length > 0);

  if (lines.length > 1) {
    return lines.slice(0, maxItems);
  }

  // If a single line separated by bullet symbols
  if (text.includes("•") || text.includes("* ")) {
    return text
      .split(/[•*]\s+/)
      .map((s) => s.trim().replace(/^[-*•–—\d.)\s]+/, "").trim())
      .filter((s) => s.length > 0)
      .slice(0, maxItems);
  }

  return [text.trim().replace(/^[-*•–—\d.)\s]+/, "").trim()].slice(0, maxItems);
}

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

const emptySemesterPlan: SemesterPlan = {
  semester_id: "",
  focus: "",
  academic_goals: "",
  learning_goals: "",
  project_goals: "",
  priorities: "",
  notes: "",
};

export default function SemesterReviewTab() {
  const supabase = createClient();
  const toast = useToast();
  const { currentSemesterId, currentSemester } = useSemesters();
  const { lang, t } = useLanguage();
  const { prefs } = useUserPrefs();
  const targetGraduationSks = prefs.targetGraduationSks || 144;

  const [reviews, setReviews] = useState<SemesterReview[]>([]);
  const [semesterPlan, setSemesterPlan] = useState<SemesterPlan | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string>("");

  // Modals state
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [compassModalOpen, setCompassModalOpen] = useState(false);
  const [simulatorModalOpen, setSimulatorModalOpen] = useState(false);

  // Form states
  const [reviewForm, setReviewForm] = useState(emptySemesterReview);
  const [compassForm, setCompassForm] = useState(emptySemesterPlan);

  // Simulator state: Target SKS per semester (1..8)
  const [customSks, setCustomSks] = useState<Record<number, number>>(DEFAULT_SEMESTER_SKS);
  const [customTargetIpk, setCustomTargetIpk] = useState<Record<number, string>>({});
  const [selectedSimSemester, setSelectedSimSemester] = useState<number>(1);
  const [tempSimSks, setTempSimSks] = useState<number>(20);
  const [tempSimIpk, setTempSimIpk] = useState<string>("3.85");

  async function loadData() {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      setUserId(user.id);
      // 1. Baca localStorage terlebih dahulu untuk render cepat
      const localRoadmap = getRoadmapConfig(user.id);
      setCustomSks(localRoadmap.sks);
      setCustomTargetIpk(localRoadmap.ipk);

      // 2. Sinkronkan dari user.user_metadata?.graduation_roadmap (jika ada di cloud)
      const syncedRoadmap = await fetchSyncedRoadmapConfig(
        supabase,
        user.id,
        user.user_metadata?.graduation_roadmap
      );
      setCustomSks(syncedRoadmap.sks);
      setCustomTargetIpk(syncedRoadmap.ipk);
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
    customTargetIpk,
    courses.length > 0 ? activeCourseGpa.gpa : undefined
  ).formatted;

  // Projected cumulative GPA across semesters (SKS-weighted, SSOT-consistent)
  const projectedGpa = calculateProjectedCumulativeGpa(
    customTargetIpk,
    activeSmtNumber,
    courses.length > 0 ? activeCourseGpa.gpa : undefined,
    customSks,
    currentSksTotal
  );

  // Satellite node bullet points for Mind Map
  const academicBullets = parseBulletPoints(semesterPlan?.academic_goals, 3);
  const learningBullets = parseBulletPoints(semesterPlan?.learning_goals, 3);
  const projectBullets = parseBulletPoints(semesterPlan?.project_goals, 3);
  const priorityBullets = parseBulletPoints(semesterPlan?.priorities, 3);

  // Simulator modal handler
  function openSimulator(num: number) {
    setSelectedSimSemester(num);
    setTempSimSks(customSks[num] || DEFAULT_SEMESTER_SKS[num] || 20);
    setTempSimIpk(
      resolveSemesterTargetGpa(
        num,
        customTargetIpk,
        num === activeSmtNumber && courses.length > 0 ? activeCourseGpa.gpa : undefined
      ).formatted
    );
    setSimulatorModalOpen(true);
  }

  // Save simulator changes
  async function saveSimulator(e: React.FormEvent) {
    e.preventDefault();
    const clampedSks = Math.max(1, Math.min(24, Math.round(Number(tempSimSks) || 20)));
    const parsedIpk = Number(tempSimIpk.trim().replace(",", "."));
    const normalizedIpk =
      Number.isFinite(parsedIpk) && parsedIpk > 0
        ? (Math.min(400, Math.round(parsedIpk * 100)) / 100).toFixed(2)
        : "3.85";

    const updatedSks = {
      ...customSks,
      [selectedSimSemester]: clampedSks,
    };
    const updatedIpk = {
      ...customTargetIpk,
      [selectedSimSemester]: normalizedIpk,
    };

    setCustomSks(updatedSks);
    setCustomTargetIpk(updatedIpk);
    setSimulatorModalOpen(false);

    let targetUserId = userId;
    if (!targetUserId) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        targetUserId = user.id;
        setUserId(user.id);
      }
    }

    if (targetUserId) {
      const res = await persistRoadmapConfig(supabase, targetUserId, {
        sks: updatedSks,
        ipk: updatedIpk,
      });
      if (res.ok) {
        toast.success(t.review.semester.toastSimSaved);
      } else {
        toast.error(`${t.review.semester.toastSimSaveErr}: ${res.error}`);
      }
    }
  }

  // Cumulative SKS calculation (via SSOT helper in src/lib/gpa.ts)
  function getCumulativeSks(smtNum: number) {
    const total = calculateCumulativeSks(
      smtNum,
      smtNum >= activeSmtNumber ? currentSksTotal : 0,
      customSks,
      false
    );
    return Math.min(targetGraduationSks, total);
  }

  const grandTotalSks = Object.keys(DEFAULT_SEMESTER_SKS).reduce((sum, key) => {
    const k = Number(key);
    if (k === activeSmtNumber && currentSksTotal > 0) {
      return sum + currentSksTotal;
    }
    return sum + (customSks[k] || DEFAULT_SEMESTER_SKS[k] || 20);
  }, 0);

  // Modal Semester Compass
  function openCompassModal() {
    setCompassForm({
      semester_id: currentSemesterId ?? "",
      focus: semesterPlan?.focus ?? "",
      academic_goals: semesterPlan?.academic_goals ?? "",
      learning_goals: semesterPlan?.learning_goals ?? "",
      project_goals: semesterPlan?.project_goals ?? "",
      priorities: semesterPlan?.priorities ?? "",
      notes: semesterPlan?.notes ?? "",
    });
    setCompassModalOpen(true);
  }

  async function saveCompass(e: React.FormEvent) {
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
      focus: compassForm.focus?.trim() || null,
      academic_goals: compassForm.academic_goals?.trim() || null,
      learning_goals: compassForm.learning_goals?.trim() || null,
      project_goals: compassForm.project_goals?.trim() || null,
      priorities: compassForm.priorities?.trim() || null,
      notes: compassForm.notes?.trim() || null,
    };

    const { error } = await supabase.from("semester_plans").upsert(payload, {
      onConflict: "user_id,semester_id",
    });

    if (error) {
      toast.error(`${t.review.semester.toastSaveCompassErr}: ${error.message}`);
      return;
    }

    toast.success(t.review.semester.toastCompassSaved);

    setCompassModalOpen(false);
    await loadData();
  }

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
      {/* 1. VISUAL MIND MAP: SEMESTER COMPASS (SEMESTER PLAN)     */}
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
            <p className="text-xs text-slate-400 mt-0.5">
              {t.review.semester.compassDesc}
            </p>
          </div>

          <Button
            onClick={openCompassModal}
            disabled={!currentSemesterId}
            className="w-full sm:w-auto justify-center shrink-0 whitespace-nowrap !text-xs !py-1.5"
          >
            <Pencil size={13} className="shrink-0" /> {t.review.semester.configureCompassBtn}
          </Button>
        </div>

        {/* Visual Linked Mind Map Presentation */}
        <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0F172A] via-[#0F172A] to-[#131C31] p-4 sm:p-5 shadow-xs">
          {/* CENTER HUB: PRIMARY SEMESTER FOCUS */}
          <div className="relative mx-auto max-w-md rounded-2xl border border-slate-800 bg-[#0F172A] p-4 text-center shadow-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-2xs uppercase">
              <Sparkles size={11} />
              {t.review.semester.coreFocusBadge(activeSmtNumber)}
            </span>
            <h3 className="mt-2 text-base sm:text-lg font-black text-slate-100 tracking-tight leading-snug">
              {semesterPlan?.focus || (
                <span className="text-slate-400 font-medium italic text-xs sm:text-sm">
                  &ldquo;{t.review.semester.compassEmptyFocus}&rdquo;
                </span>
              )}
            </h3>
            {currentSemester && (
              <p className="text-[11px] text-slate-400 mt-1">
                {currentSemester.label ||
                  `${currentSemester.academic_year} · ${t.common.semesterLabel} ${currentSemester.semester_number}`}
              </p>
            )}
          </div>

          {/* DESKTOP VIEW (>= md): PRECISION RESPONSIVE SVG & ANCHORED SATELLITE CARDS */}
          <div className="hidden md:block">
            {/* Precision Responsive SVG Connectors with vectorEffect="non-scaling-stroke" */}
            <svg
              viewBox="0 0 1000 60"
              preserveAspectRatio="none"
              className="w-full h-14 pointer-events-none overflow-visible"
              fill="none"
            >
              {/* Center Origin Node */}
              <circle cx="500" cy="0" r="4" fill="#4f46e5" />

              {/* Branch 1 -> Card 1 (Academic & Coursework) */}
              <path
                d="M 500 0 C 500 32, 125 24, 125 60"
                stroke="#3b82f6"
                strokeWidth="2"
                strokeDasharray="4 3"
                vectorEffect="non-scaling-stroke"
              />

              {/* Branch 2 -> Card 2 (Skills & Independent Study) */}
              <path
                d="M 500 0 C 500 32, 375 24, 375 60"
                stroke="#10b981"
                strokeWidth="2"
                strokeDasharray="4 3"
                vectorEffect="non-scaling-stroke"
              />

              {/* Branch 3 -> Card 3 (Projects & Portfolio) */}
              <path
                d="M 500 0 C 500 32, 625 24, 625 60"
                stroke="#f59e0b"
                strokeWidth="2"
                strokeDasharray="4 3"
                vectorEffect="non-scaling-stroke"
              />

              {/* Branch 4 -> Card 4 (Discipline & Advisory DPA) */}
              <path
                d="M 500 0 C 500 32, 875 24, 875 60"
                stroke="#6366f1"
                strokeWidth="2"
                strokeDasharray="4 3"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {/* 4 Satellite Cards Grid */}
            <div className="grid grid-cols-4 gap-4">
              {/* Branch 1: Academic & Target GPA */}
              <div className="relative rounded-xl border border-blue-500/30 bg-[#0B1120] p-3.5 space-y-2.5 shadow-2xs hover:border-blue-500/50 transition">
                <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rounded-full border-2 border-[#0F172A] shadow-xs bg-blue-500" />
                <div className="flex items-center gap-2 text-blue-300 font-bold text-xs">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-blue-950/80 border border-blue-500/30 text-blue-400 shrink-0">
                    <BookOpen size={12} />
                  </span>
                  <span className="truncate">{t.review.semester.branchAcademic}</span>
                </div>
                {academicBullets.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {academicBullets.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-blue-400 shrink-0" />
                        <span className="leading-snug">{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-slate-500 italic">
                    {t.review.semester.noAcademicTargets}
                  </p>
                )}
              </div>

              {/* Branch 2: Skills & Independent Study */}
              <div className="relative rounded-xl border border-emerald-500/30 bg-[#0B1120] p-3.5 space-y-2.5 shadow-2xs hover:border-emerald-500/50 transition">
                <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rounded-full border-2 border-[#0F172A] shadow-xs bg-emerald-500" />
                <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-950/80 border border-emerald-500/30 text-emerald-400 shrink-0">
                    <Wrench size={12} />
                  </span>
                  <span className="truncate">{t.review.semester.branchSkills}</span>
                </div>
                {learningBullets.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {learningBullets.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                        <span className="leading-snug">{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-slate-500 italic">
                    {t.review.semester.noSkillsTargets}
                  </p>
                )}
              </div>

              {/* Branch 3: Projects & Portfolio */}
              <div className="relative rounded-xl border border-amber-500/30 bg-[#0B1120] p-3.5 space-y-2.5 shadow-2xs hover:border-amber-500/50 transition">
                <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rounded-full border-2 border-[#0F172A] shadow-xs bg-amber-500" />
                <div className="flex items-center gap-2 text-amber-300 font-bold text-xs">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-amber-950/80 border border-amber-500/30 text-amber-400 shrink-0">
                    <Rocket size={12} />
                  </span>
                  <span className="truncate">{t.review.semester.branchProjects}</span>
                </div>
                {projectBullets.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {projectBullets.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
                        <span className="leading-snug">{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-slate-500 italic">
                    {t.review.semester.noProjectsTargets}
                  </p>
                )}
              </div>

              {/* Branch 4: Discipline & DPA Guidance */}
              <div className="relative rounded-xl border border-indigo-500/30 bg-[#0B1120] p-3.5 space-y-2.5 shadow-2xs hover:border-indigo-500/50 transition">
                <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rounded-full border-2 border-[#0F172A] shadow-xs bg-indigo-500" />
                <div className="flex items-center gap-2 text-indigo-300 font-bold text-xs">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-indigo-950/80 border border-indigo-500/30 text-indigo-400 shrink-0">
                    <ShieldCheck size={12} />
                  </span>
                  <span className="truncate">{t.review.semester.branchDiscipline}</span>
                </div>
                {priorityBullets.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {priorityBullets.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-400 shrink-0" />
                        <span className="leading-snug">{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-slate-500 italic">
                    {t.review.semester.noDisciplineTargets}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* MOBILE VIEW (< md): VERTICAL LINKED TREE */}
          <div className="mt-4 block md:hidden relative pl-5 space-y-3 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-blue-500/30">
            {/* Branch 1: Academic & Grades */}
            <div className="relative rounded-xl border border-blue-500/30 bg-[#0B1120] p-3 shadow-2xs space-y-1.5">
              <span className="absolute -left-[16px] top-4 h-2.5 w-2.5 rounded-full border-2 border-[#0F172A] bg-blue-500 shadow-xs" />
              <div className="flex items-center gap-2 text-blue-300 font-bold text-xs">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-blue-950/80 border border-blue-500/30 text-blue-400 shrink-0">
                  <BookOpen size={12} />
                </span>
                <span>{t.review.semester.branchAcademicMobile}</span>
              </div>
              {academicBullets.length > 0 ? (
                <ul className="space-y-1 text-xs text-slate-300">
                  {academicBullets.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-blue-400 shrink-0" />
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11px] text-slate-500 italic">
                  {t.review.semester.noAcademicTargets}
                </p>
              )}
            </div>

            {/* Branch 2: Skills & Self-Study */}
            <div className="relative rounded-xl border border-emerald-500/30 bg-[#0B1120] p-3 shadow-2xs space-y-1.5">
              <span className="absolute -left-[16px] top-4 h-2.5 w-2.5 rounded-full border-2 border-[#0F172A] bg-emerald-500 shadow-xs" />
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-950/80 border border-emerald-500/30 text-emerald-400 shrink-0">
                  <Wrench size={12} />
                </span>
                <span>{t.review.semester.branchSkills}</span>
              </div>
              {learningBullets.length > 0 ? (
                <ul className="space-y-1 text-xs text-slate-300">
                  {learningBullets.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11px] text-slate-500 italic">
                  {t.review.semester.noSkillsTargets}
                </p>
              )}
            </div>

            {/* Branch 3: Projects & Portfolio */}
            <div className="relative rounded-xl border border-amber-500/30 bg-[#0B1120] p-3 shadow-2xs space-y-1.5">
              <span className="absolute -left-[16px] top-4 h-2.5 w-2.5 rounded-full border-2 border-[#0F172A] bg-amber-500 shadow-xs" />
              <div className="flex items-center gap-2 text-amber-300 font-bold text-xs">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-amber-950/80 border border-amber-500/30 text-amber-400 shrink-0">
                  <Rocket size={12} />
                </span>
                <span>{t.review.semester.branchProjects}</span>
              </div>
              {projectBullets.length > 0 ? (
                <ul className="space-y-1 text-xs text-slate-300">
                  {projectBullets.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11px] text-slate-500 italic">
                  {t.review.semester.noProjectsTargets}
                </p>
              )}
            </div>

            {/* Branch 4: Discipline & DPA Guidance */}
            <div className="relative rounded-xl border border-indigo-500/30 bg-[#0B1120] p-3 shadow-2xs space-y-1.5">
              <span className="absolute -left-[16px] top-4 h-2.5 w-2.5 rounded-full border-2 border-[#0F172A] bg-indigo-500 shadow-xs" />
              <div className="flex items-center gap-2 text-indigo-300 font-bold text-xs">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-indigo-950/80 border border-indigo-500/30 text-indigo-400 shrink-0">
                  <ShieldCheck size={12} />
                </span>
                <span>{t.review.semester.branchDisciplineMobile}</span>
              </div>
              {priorityBullets.length > 0 ? (
                <ul className="space-y-1 text-xs text-slate-300">
                  {priorityBullets.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-400 shrink-0" />
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11px] text-slate-500 italic">
                  {t.review.semester.noDisciplineTargets}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 2. GRADUATION ROADMAP: 8-SEMESTER ROADMAP (INTERACTIVE)  */}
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
            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
              <Settings2 size={12} className="text-blue-400 shrink-0" />
              <span>{t.review.semester.roadmapDesc}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-300 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-md">
              {t.review.semester.projectedGpaLabel}{" "}
              <span className="font-mono tabular-nums font-bold text-blue-400">
                {projectedGpa.formatted}
              </span>
            </span>
            <span className="text-xs font-semibold text-slate-300 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-md">
              {t.review.semester.targetSksLabel(grandTotalSks, targetGraduationSks)}
            </span>
          </div>
        </div>

        {/* Responsive 8-Card Interactive Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2.5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => {
            const isActive = num === activeSmtNumber;
            const isPast = num < activeSmtNumber;
            const targetSks = customSks[num] || DEFAULT_SEMESTER_SKS[num] || 20;
            const smtSks = isActive && currentSksTotal > 0 ? currentSksTotal : targetSks;
            const cumulative = getCumulativeSks(num);
            const targetIpk = resolveSemesterTargetGpa(
              num,
              customTargetIpk,
              isActive && courses.length > 0 ? activeCourseGpa.gpa : undefined
            ).formatted;
            const workload = evaluateSksWorkload(smtSks, num, lang);

            return (
              <div
                key={num}
                onClick={() => openSimulator(num)}
                className={`relative flex flex-col justify-between rounded-xl border p-2.5 sm:p-3 cursor-pointer transition transform hover:-translate-y-0.5 select-none min-w-0 ${
                  isActive
                    ? "border-blue-500 bg-blue-950/40 ring-1 ring-blue-500/30 shadow-xs text-slate-100"
                    : isPast
                    ? "border-emerald-500/30 bg-emerald-950/20 text-slate-200 hover:border-emerald-500/50"
                    : "border-slate-800 bg-[#0F172A] text-slate-400 hover:border-slate-700"
                }`}
                title={t.review.semester.cardTooltip}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-[11px] font-black uppercase text-slate-200">
                      {t.common.semesterLabel} {num}
                    </span>
                    {isActive ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-blue-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
                        {t.review.semester.statusActive}
                      </span>
                    ) : isPast ? (
                      <span className="inline-flex items-center rounded bg-emerald-950/70 border border-emerald-500/30 px-1 py-0.5 text-[9px] font-semibold text-emerald-300">
                        {t.review.semester.statusDone}
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded bg-slate-800 px-1 py-0.5 text-[9px] font-medium text-slate-400">
                        {t.review.semester.statusPlan}
                      </span>
                    )}
                  </div>

                  <div className="mt-2">
                    <p className="text-lg font-black tracking-tight text-slate-100 leading-none">
                      {smtSks}{" "}
                      <span className="text-[10px] font-normal text-slate-400">
                        {t.common.sks}
                      </span>
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400 truncate">
                      {t.review.semester.cumulLabel(cumulative, targetGraduationSks)}
                    </p>
                  </div>

                  {isActive && (
                    <div className="mt-1.5">
                      <span
                        className={`inline-flex items-center rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                          workload.badgeColor === "emerald"
                            ? "bg-emerald-950/70 text-emerald-300 border border-emerald-500/30"
                            : workload.badgeColor === "indigo"
                            ? "bg-blue-950/70 text-blue-300 border border-blue-500/30"
                            : workload.badgeColor === "amber"
                            ? "bg-amber-950/70 text-amber-300 border border-amber-500/30"
                            : workload.badgeColor === "red"
                            ? "bg-rose-950/70 text-rose-300 border border-rose-500/30"
                            : "bg-slate-800 text-slate-300"
                        }`}
                      >
                        {workload.label}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-3 pt-1.5 border-t border-slate-800 flex items-center justify-between text-[9px] text-slate-400">
                  <span className="font-mono tabular-nums truncate">
                    {t.review.semester.targetIpkShort(targetIpk)}
                  </span>
                  <Settings2 size={10} className="text-slate-400 shrink-0" />
                </div>
              </div>
            );
          })}
        </div>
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
          <Card className="!p-8 text-center border-dashed border-2 border-slate-800 bg-[#0B1120]">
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
          <Card className="!p-6 space-y-6 border-slate-800 bg-[#0F172A] shadow-xs">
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
                        <span className="text-slate-500 italic">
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
                          <span className="text-slate-500 italic">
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
                        <span className="text-slate-500 italic">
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
      {/* MODAL 1: CONFIGURE SEMESTER COMPASS (SEMESTER PLAN)      */}
      {/* ======================================================== */}
      <Modal
        open={compassModalOpen}
        onClose={() => setCompassModalOpen(false)}
        title={t.review.semester.modalCompassTitle(activeSmtNumber)}
      >
        <form onSubmit={saveCompass} className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          <Field label={t.review.semester.fieldCoreFocus}>
            <p className="text-[11px] text-slate-400 mb-1">
              {t.review.semester.coreFocusHint}
            </p>
            <Input
              value={compassForm.focus ?? ""}
              onChange={(e) =>
                setCompassForm({ ...compassForm, focus: e.target.value })
              }
              placeholder={t.review.semester.coreFocusPlaceholder}
              required
            />
          </Field>

          <Field label={t.review.semester.fieldAcademicTarget}>
            <p className="text-[11px] text-slate-400 mb-1">
              {t.review.semester.bulletsHint}
            </p>
            <Textarea
              rows={2}
              value={compassForm.academic_goals ?? ""}
              onChange={(e) =>
                setCompassForm({ ...compassForm, academic_goals: e.target.value })
              }
              placeholder={t.review.semester.academicTargetPlaceholder}
            />
          </Field>

          <Field label={t.review.semester.fieldSkillsTarget}>
            <p className="text-[11px] text-slate-400 mb-1">
              {t.review.semester.skillsHint}
            </p>
            <Textarea
              rows={2}
              value={compassForm.learning_goals ?? ""}
              onChange={(e) =>
                setCompassForm({ ...compassForm, learning_goals: e.target.value })
              }
              placeholder={t.review.semester.skillsTargetPlaceholder}
            />
          </Field>

          <Field label={t.review.semester.fieldProjectsTarget}>
            <p className="text-[11px] text-slate-400 mb-1">
              {t.review.semester.projectsHint}
            </p>
            <Textarea
              rows={2}
              value={compassForm.project_goals ?? ""}
              onChange={(e) =>
                setCompassForm({ ...compassForm, project_goals: e.target.value })
              }
              placeholder={t.review.semester.projectsTargetPlaceholder}
            />
          </Field>

          <Field label={t.review.semester.fieldDisciplineTarget}>
            <p className="text-[11px] text-slate-400 mb-1">
              {t.review.semester.disciplineHint}
            </p>
            <Textarea
              rows={2}
              value={compassForm.priorities ?? ""}
              onChange={(e) =>
                setCompassForm({ ...compassForm, priorities: e.target.value })
              }
              placeholder={t.review.semester.disciplineTargetPlaceholder}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCompassModalOpen(false)}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit">
              <Compass size={14} /> {t.review.semester.saveCompassBtn}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ======================================================== */}
      {/* MODAL 2: STUDY PLAN & SKS SIMULATOR                      */}
      {/* ======================================================== */}
      <Modal
        open={simulatorModalOpen}
        onClose={() => setSimulatorModalOpen(false)}
        title={t.review.semester.modalSimTitle(selectedSimSemester)}
      >
        <form onSubmit={saveSimulator} className="space-y-4">
          <p className="text-xs text-slate-400">
            {t.review.semester.simDesc(selectedSimSemester, targetGraduationSks)}
          </p>

          <Field label={t.review.semester.fieldSimSks}>
            <Input
              type="number"
              min={1}
              max={24}
              value={tempSimSks}
              onChange={(e) => setTempSimSks(Number(e.target.value))}
              required
            />
          </Field>

          <Field label={t.review.semester.fieldSimGpa}>
            <Input
              value={tempSimIpk}
              onChange={(e) => setTempSimIpk(e.target.value)}
              placeholder="3.85"
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setSimulatorModalOpen(false)}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit">
              <CheckCircle2 size={14} /> {t.review.semester.applySimBtn}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ======================================================== */}
      {/* MODAL 3: SEMESTER RETROSPECTIVE (SEMESTER REVIEW)        */}
      {/* ======================================================== */}
      <Modal
        open={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        title={t.review.semester.modalRetroTitle(activeSmtNumber)}
      >
        <form onSubmit={saveReview} className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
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
