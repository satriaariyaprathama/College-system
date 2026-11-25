"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { useUserPrefs } from "@/context/UserPrefsContext";
import { Badge, Button, Card, Field, Modal, Textarea, Input, useToast } from "@/components/ui";
import type { SemesterReview, SemesterPlan, Course } from "@/lib/types";
import {
  calculateCoursesGpa,
  calculateProjectedCumulativeGpa,
  evaluateSksWorkload,
  DEFAULT_SEMESTER_SKS,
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
      // Load saved simulator roadmap SKS from localStorage
      try {
        const saved = localStorage.getItem(`kh_roadmap_sks_${user.id}`);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === "object") {
            setCustomSks((prev) => ({ ...prev, ...parsed.sks }));
            if (parsed.ipk) {
              setCustomTargetIpk(parsed.ipk);
            }
          }
        }
      } catch (err) {
        console.error("Failed to load local roadmap configuration:", err);
      }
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

  // Real course GPA calculation from src/lib/gpa.ts
  const activeCourseGpa = calculateCoursesGpa(courses);
  const activeTargetGpa =
    customTargetIpk[activeSmtNumber] ||
    (courses.length > 0 ? activeCourseGpa.formatted : "3.85");

  // Projected cumulative GPA across semesters (SKS-weighted)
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
      customTargetIpk[num] ||
        (num === activeSmtNumber && courses.length > 0
          ? activeCourseGpa.formatted
          : "3.85")
    );
    setSimulatorModalOpen(true);
  }

  // Save simulator changes
  function saveSimulator(e: React.FormEvent) {
    e.preventDefault();
    const updatedSks = {
      ...customSks,
      [selectedSimSemester]: Number(tempSimSks) || 20,
    };
    const updatedIpk = {
      ...customTargetIpk,
      [selectedSimSemester]: tempSimIpk.trim() || "3.85",
    };

    setCustomSks(updatedSks);
    setCustomTargetIpk(updatedIpk);

    if (userId) {
      try {
        localStorage.setItem(
          `kh_roadmap_sks_${userId}`,
          JSON.stringify({ sks: updatedSks, ipk: updatedIpk })
        );
      } catch (err) {
        console.error("Failed to save roadmap config locally:", err);
      }
    }

    setSimulatorModalOpen(false);
  }

  // Cumulative SKS calculation
  function getCumulativeSks(smtNum: number) {
    let total = 0;
    for (let i = 1; i <= smtNum; i++) {
      if (i === activeSmtNumber && currentSksTotal > 0) {
        total += currentSksTotal;
      } else {
        total += customSks[i] || DEFAULT_SEMESTER_SKS[i] || 20;
      }
    }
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
      toast.error(`Gagal menyimpan Semester Compass: ${error.message}`);
      return;
    }

    toast.success("Semester Compass tersimpan.");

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
      toast.error(`Gagal menyimpan Semester Review: ${error.message}`);
      return;
    }

    toast.success("Semester Review tersimpan.");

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
                Semester Compass Mind Map
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Strategic compass architecture: primary focus, academic targets, skill acquisition,
              and tangible portfolio milestones.
            </p>
          </div>

          <Button
            onClick={openCompassModal}
            disabled={!currentSemesterId}
            className="w-full sm:w-auto justify-center shrink-0 whitespace-nowrap !text-xs !py-1.5"
          >
            <Pencil size={13} className="shrink-0" /> Configure Semester Compass
          </Button>
        </div>

        {/* Visual Linked Mind Map Presentation */}
        <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0F172A] via-[#0F172A] to-[#131C31] p-4 sm:p-5 shadow-xs">
          {/* CENTER HUB: PRIMARY SEMESTER FOCUS */}
          <div className="relative mx-auto max-w-md rounded-2xl border border-slate-800 bg-[#0F172A] p-4 text-center shadow-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-2xs uppercase">
              <Sparkles size={11} />
              SEMESTER {activeSmtNumber} CORE FOCUS
            </span>
            <h3 className="mt-2 text-base sm:text-lg font-black text-slate-100 tracking-tight leading-snug">
              {semesterPlan?.focus || (
                <span className="text-slate-400 font-medium italic text-xs sm:text-sm">
                  &ldquo;Click &apos;Configure Semester Compass&apos; to define the primary strategic focus for this semester&rdquo;
                </span>
              )}
            </h3>
            {currentSemester && (
              <p className="text-[11px] text-slate-400 mt-1">
                {currentSemester.label ||
                  `${currentSemester.academic_year} · Semester ${currentSemester.semester_number}`}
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
                  <span className="truncate">Academic & Grades</span>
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
                    No academic targets defined.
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
                  <span className="truncate">Skills & Self-Study</span>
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
                    No technical skills defined.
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
                  <span className="truncate">Projects & Portfolio</span>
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
                    No project targets defined.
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
                  <span className="truncate">Discipline & DPA</span>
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
                    No discipline commitments defined.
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
                <span>Academic & Grades Target</span>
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
                  No academic targets defined.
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
                <span>Skills & Self-Study</span>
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
                  No technical skills defined.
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
                <span>Projects & Portfolio</span>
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
                  No project targets defined.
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
                <span>Discipline & DPA Guidance</span>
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
                  No discipline commitments defined.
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
                Academic Graduation Roadmap (8-Semester Bachelor Plan)
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
              <Settings2 size={12} className="text-blue-400 shrink-0" />
              <span>Tap any semester card to simulate SKS & GPA targets.</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-300 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-md">
              Projected GPA:{" "}
              <span className="font-mono tabular-nums font-bold text-blue-400">
                {projectedGpa.formatted}
              </span>
            </span>
            <span className="text-xs font-semibold text-slate-300 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-md">
              Target: {grandTotalSks}/{targetGraduationSks} SKS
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
            const targetIpk =
              customTargetIpk[num] ||
              (isActive && courses.length > 0 ? activeCourseGpa.formatted : "3.85");
            const workload = evaluateSksWorkload(smtSks, num);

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
                title="Tap to adjust targeted SKS and GPA for this semester"
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-[11px] font-black uppercase text-slate-200">
                      Semester {num}
                    </span>
                    {isActive ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-blue-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
                        Active
                      </span>
                    ) : isPast ? (
                      <span className="inline-flex items-center rounded bg-emerald-950/70 border border-emerald-500/30 px-1 py-0.5 text-[9px] font-semibold text-emerald-300">
                        Done
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded bg-slate-800 px-1 py-0.5 text-[9px] font-medium text-slate-400">
                        Plan
                      </span>
                    )}
                  </div>

                  <div className="mt-2">
                    <p className="text-lg font-black tracking-tight text-slate-100 leading-none">
                      {smtSks}{" "}
                      <span className="text-[10px] font-normal text-slate-400">
                        SKS
                      </span>
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400 truncate">
                      Cumul: {cumulative}/{targetGraduationSks}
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
                  <span className="font-mono tabular-nums truncate">Target: {targetIpk}</span>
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
                Semester Retrospective & Outcomes
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Comprehensive evaluation of academic performance, skill growth, portfolio deliverables,
              and strategic improvement commitments.
            </p>
          </div>

          <Button
            onClick={openReviewModal}
            disabled={!currentSemesterId}
            className="w-full sm:w-auto justify-center shrink-0 whitespace-nowrap !text-xs !py-1.5"
          >
            <Pencil size={13} className="shrink-0" />{" "}
            {currentReview ? "Edit Semester Review" : "Review This Semester"}
          </Button>
        </div>

        {!currentSemesterId ? (
          <p className="text-xs text-amber-400">
            Please select a semester in the header/sidebar to view and log reviews.
          </p>
        ) : loading ? (
          <p className="text-sm text-slate-400 py-6">Loading semester review...</p>
        ) : !currentReview ? (
          /* Engaging Empty State */
          <Card className="!p-8 text-center border-dashed border-2 border-slate-800 bg-[#0B1120]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-950/70 border border-blue-500/30 text-blue-400 mb-3">
              <Award size={22} />
            </div>
            <h3 className="text-sm font-bold text-slate-100">
              Semester {activeSmtNumber} retrospective not logged yet
            </h3>
            <p className="mt-1 text-xs text-slate-400 max-w-md mx-auto">
              Complete the end-of-semester evaluation to archive GPA achievements,
              portfolio growth, and strategic commitments for the upcoming semester.
            </p>
            <div className="mt-4">
              <Button onClick={openReviewModal}>
                <Sparkles size={14} /> Create Semester Review Now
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
                    <CheckCircle2 size={13} /> Retrospective Saved
                  </span>
                  <Badge color="indigo">Target GPA: {activeTargetGpa}</Badge>
                  <Badge color="emerald">Catalog GPA: {activeCourseGpa.formatted}</Badge>
                  <span className="text-xs font-semibold text-slate-300">
                    {currentSksTotal} SKS Enrolled
                  </span>
                </div>
                <h2 className="mt-1.5 text-base font-bold text-slate-100">
                  Retrospective Report:{" "}
                  {currentSemester?.label ||
                    `${currentSemester?.academic_year} · Semester ${currentSemester?.semester_number}`}
                </h2>
              </div>

              <Button
                variant="secondary"
                onClick={openReviewModal}
                className="shrink-0 !text-xs !py-1.5"
              >
                <Pencil size={13} /> Edit Semester Review
              </Button>
            </div>

            {/* Three Pillars of Semester Evaluation */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Pillar 1: Academic Accomplishments */}
              <div className="rounded-xl border border-blue-500/30 bg-blue-950/20 p-4 space-y-3">
                <div className="flex items-center gap-2 text-blue-300">
                  <GraduationCap size={18} className="shrink-0 text-blue-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider">
                    Academic Mastery & Performance
                  </h3>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-200 block mb-0.5">
                      Coursework Progress & Grade Trajectory:
                    </span>
                    <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {currentReview.academic_progress || (
                        <span className="text-slate-500 italic">
                          Not recorded.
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
                    Skills & Project Portfolio
                  </h3>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-200 block mb-0.5">
                      Independent Skill Growth:
                    </span>
                    <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {currentReview.skill_growth ||
                        currentReview.self_learning || (
                          <span className="text-slate-500 italic">
                            Not recorded.
                          </span>
                        )}
                    </p>
                  </div>

                  {(currentReview.project_summary ||
                    currentReview.portfolio_summary) && (
                    <div className="pt-2 border-t border-emerald-500/20">
                      <span className="font-semibold text-slate-200 block mb-0.5">
                        Portfolio & Project Summary:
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
                    Evaluation & Actionable Improvements
                  </h3>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-200 block mb-0.5">
                      Roadblocks Encountered:
                    </span>
                    <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {currentReview.problems || (
                        <span className="text-slate-500 italic">
                          No major obstacles reported.
                        </span>
                      )}
                    </p>
                  </div>

                  {currentReview.improvements && (
                    <div className="pt-2 border-t border-amber-500/20">
                      <span className="font-semibold text-slate-200 block mb-0.5">
                        Actionable Self-Improvements:
                      </span>
                      <p className="text-slate-300 whitespace-pre-wrap">
                        {currentReview.improvements}
                      </p>
                    </div>
                  )}

                  {currentReview.next_focus && (
                    <div className="pt-2 border-t border-amber-500/20">
                      <span className="font-semibold text-slate-200 block mb-0.5">
                        Next Semester Strategic Focus:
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
        title={`Configure Semester ${activeSmtNumber} Compass`}
      >
        <form onSubmit={saveCompass} className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          <Field label="Semester Core Focus (Center Hub)">
            <p className="text-[11px] text-slate-400 mb-1">
              Provide a 1-sentence overarching vision or strategic theme for this semester.
            </p>
            <Input
              value={compassForm.focus ?? ""}
              onChange={(e) =>
                setCompassForm({ ...compassForm, focus: e.target.value })
              }
              placeholder="e.g. Master Software Engineering Foundations & Secure High-Impact Research Internship"
              required
            />
          </Field>

          <Field label="1. Academic & Grades Target (Max 2-3 Bullet Points)">
            <p className="text-[11px] text-slate-400 mb-1">
              Use newlines or hyphen &apos;-&apos; to separate concise bullet points.
            </p>
            <Textarea
              rows={2}
              value={compassForm.academic_goals ?? ""}
              onChange={(e) =>
                setCompassForm({ ...compassForm, academic_goals: e.target.value })
              }
              placeholder="- Target Semester GPA ≥ 3.85&#10;- Grade A across all lab courses&#10;- Master core algorithm complexities"
            />
          </Field>

          <Field label="2. Skills & Self-Study (Max 2-3 Bullet Points)">
            <p className="text-[11px] text-slate-400 mb-1">
              Technical proficiencies outside class curriculum (e.g. Docker, Go, Next.js).
            </p>
            <Textarea
              rows={2}
              value={compassForm.learning_goals ?? ""}
              onChange={(e) =>
                setCompassForm({ ...compassForm, learning_goals: e.target.value })
              }
              placeholder="- Master Docker containerization&#10;- Next.js 16 App Router architecture&#10;- Cloud certification roadmap"
            />
          </Field>

          <Field label="3. Projects & Portfolio Milestones (Max 2-3 Bullet Points)">
            <p className="text-[11px] text-slate-400 mb-1">
              Flagship software projects to publish on your public portfolio / GitHub.
            </p>
            <Textarea
              rows={2}
              value={compassForm.project_goals ?? ""}
              onChange={(e) =>
                setCompassForm({ ...compassForm, project_goals: e.target.value })
              }
              placeholder="- Ship Kuliah Hub platform to production&#10;- Deploy personal portfolio showcase&#10;- Build open-source CLI utility"
            />
          </Field>

          <Field label="4. Discipline & DPA Guidance Commitments (Max 2-3 Bullet Points)">
            <p className="text-[11px] text-slate-400 mb-1">
              Lecture attendance standards and academic advisory consultations.
            </p>
            <Textarea
              rows={2}
              value={compassForm.priorities ?? ""}
              onChange={(e) =>
                setCompassForm({ ...compassForm, priorities: e.target.value })
              }
              placeholder="- 100% lecture attendance&#10;- 3x timely DPA advisor meetings&#10;- Submit assignments 24h before deadline"
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCompassModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">
              <Compass size={14} /> Save Semester Compass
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
        title={`Study Plan Simulator: Semester ${selectedSimSemester}`}
      >
        <form onSubmit={saveSimulator} className="space-y-4">
          <p className="text-xs text-slate-400">
            Adjust the planned SKS credit allocation and targeted GPA for Semester {selectedSimSemester}.
            The system dynamically updates your {targetGraduationSks}-SKS graduation projection.
          </p>

          <Field label="Targeted Credit Load (SKS)">
            <Input
              type="number"
              min={1}
              max={24}
              value={tempSimSks}
              onChange={(e) => setTempSimSks(Number(e.target.value))}
              required
            />
          </Field>

          <Field label="Targeted Semester GPA">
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
              Cancel
            </Button>
            <Button type="submit">
              <CheckCircle2 size={14} /> Apply Simulation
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
        title={`Semester ${activeSmtNumber} Retrospective`}
      >
        <form onSubmit={saveReview} className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          <Field label="Coursework Performance & Subject Mastery">
            <Textarea
              rows={3}
              value={reviewForm.academic_progress ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, academic_progress: e.target.value })
              }
              placeholder="Summary of learning outcomes across enrolled courses, GPA milestones achieved..."
              required
            />
          </Field>

          <Field label="Acquired Technical Skills & Competencies">
            <Textarea
              rows={2}
              value={reviewForm.skill_growth ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, skill_growth: e.target.value })
              }
              placeholder="New frameworks, architectures, certifications, or programming languages mastered..."
            />
          </Field>

          <Field label="Shipped Projects & Portfolio Deliverables">
            <Textarea
              rows={2}
              value={reviewForm.project_summary ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, project_summary: e.target.value })
              }
              placeholder="Flagship projects developed this semester worthy of professional showcase..."
            />
          </Field>

          <Field label="Challenges & Roadblocks Encountered">
            <Textarea
              rows={2}
              value={reviewForm.problems ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, problems: e.target.value })
              }
              placeholder="Time allocation bottlenecks, team collaboration frictions, complex theoretical topics..."
            />
          </Field>

          <Field label="Actionable Self-Improvements">
            <Textarea
              rows={2}
              value={reviewForm.improvements ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, improvements: e.target.value })
              }
              placeholder="Study regimen enhancements, attendance discipline, proactive deadline staging..."
            />
          </Field>

          <Field label="Next Semester Strategic Objectives">
            <Textarea
              rows={2}
              value={reviewForm.next_focus ?? ""}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, next_focus: e.target.value })
              }
              placeholder="Target SKS load, elective courses to pursue, industry internship aspirations..."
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
              <Award size={14} /> Save Semester Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
