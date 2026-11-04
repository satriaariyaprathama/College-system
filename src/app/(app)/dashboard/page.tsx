"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { Badge, Card, EmptyState } from "@/components/ui";
import type { Task, Course, LectureNote, DpaGuidance, SubmissionState } from "@/lib/types";
import { computeAcademicHeuristic } from "@/lib/heuristic";
import {
  evaluateSksWorkload,
  calculateCoursesGpa,
  calculateCumulativeSks,
  DEFAULT_SEMESTER_SKS,
  getRoadmapConfig,
} from "@/lib/gpa";
import { sanitizeUrl } from "@/lib/utils";
import { addDays, subDays, format } from "date-fns";
import { enUS } from "date-fns/locale";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  GraduationCap,
  MapPin,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const SUBMISSION_OPTIONS: { id: SubmissionState; label: string; color: string }[] = [
  { id: "not_started", label: "Not Started", color: "bg-slate-100 text-slate-700" },
  { id: "drafting", label: "Drafting", color: "bg-blue-50 text-blue-700" },
  { id: "ready_to_upload", label: "Ready to Upload", color: "bg-amber-50 text-amber-800 font-semibold" },
  { id: "submitted", label: "Submitted ✓", color: "bg-emerald-50 text-emerald-800 font-semibold" },
];

const DEFAULT_DPA_TOPICS = [
  "Session 1: Initial Semester Academic Plan (KRS)",
  "Session 2: Mid-Semester Progress Review (UTS)",
  "Session 3: Final Evaluation & Next Semester Enrollment",
];

function getDatabaseDayOfWeek(date: Date): number {
  const day = date.getDay();
  return day === 0 ? 7 : day;
}

export default function DashboardPage() {
  const supabase = createClient();
  const { currentSemesterId, currentSemester } = useSemesters();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [notes, setNotes] = useState<LectureNote[]>([]);
  const [dpaGuidances, setDpaGuidances] = useState<DpaGuidance[]>([]);
  const [roadmapSks, setRoadmapSks] = useState<Record<number, number>>(DEFAULT_SEMESTER_SKS);
  const [roadmapIpk, setRoadmapIpk] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [targetDate, setTargetDate] = useState<Date>(() => new Date());

  async function loadDashboardData() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const roadmapConfig = getRoadmapConfig(user.id);
    setRoadmapSks(roadmapConfig.sks);
    setRoadmapIpk(roadmapConfig.ipk);

    const { data: profile, error: profileErr } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .single();
    if (profileErr && profileErr.code !== "PGRST116") {
      console.error("Failed to load user profile:", profileErr);
    }
    setName(profile?.full_name?.split(" ")[0] ?? "");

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
      .select("*")
      .order("note_date", { ascending: false });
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

    const [
      { data: t, error: tErr },
      { data: c, error: cErr },
      { data: n, error: nErr },
      { data: dpa, error: dpaErr },
    ] = await Promise.all([
      taskQuery,
      courseQuery,
      noteQuery,
      dpaQuery,
    ]);

    if (tErr) console.error("Failed to load dashboard tasks:", tErr);
    if (cErr) console.error("Failed to load dashboard courses:", cErr);
    if (nErr) console.error("Failed to load dashboard lecture notes:", nErr);
    if (dpaErr) console.error("Failed to load DPA guidance:", dpaErr);

    setTasks((t as Task[]) ?? []);
    setCourses((c as Course[]) ?? []);
    setNotes((n as LectureNote[]) ?? []);
    setDpaGuidances((dpa as DpaGuidance[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSemesterId]);

  // Compute Heuristic based on snapshot date
  const heuristic = useMemo(() => {
    return computeAcademicHeuristic({
      tasks,
      courses,
      notes,
      dpaGuidances,
      targetDate,
    });
  }, [tasks, courses, notes, dpaGuidances, targetDate]);

  // Critical tasks radar: overdue OR due within 48h OR elearning unsubmitted
  const criticalTasks = useMemo(() => {
    return tasks
      .filter((t) => {
        if (t.status === "done") return false;
        if (!t.due_date) return false;
        const due = new Date(t.due_date);
        const isPast = due < targetDate;
        const diffHours = (due.getTime() - targetDate.getTime()) / (1000 * 60 * 60);
        const isNear = diffHours >= 0 && diffHours <= 48;
        const isElearningPending = t.source === "elearning" && t.submission_state !== "submitted";
        return isPast || isNear || isElearningPending;
      })
      .slice(0, 6);
  }, [tasks, targetDate]);

  // Courses today
  const targetDay = getDatabaseDayOfWeek(targetDate);
  const classesToday = useMemo(() => {
    return courses.filter((c) => c.day_of_week === targetDay);
  }, [courses, targetDay]);

  // Attendance danger / warnings
  const attendanceAlerts = useMemo(() => {
    return courses.filter((c) => {
      const maxAbsent = Math.floor((c.total_meetings || 14) * 0.25);
      const remaining = maxAbsent - (c.absent_count || 0);
      return remaining <= 1;
    });
  }, [courses]);

  async function updateSubmissionState(taskId: string, submission_state: SubmissionState) {
    const { error } = await supabase
      .from("tasks")
      .update({ submission_state })
      .eq("id", taskId);

    if (error) {
      alert(`Failed to update submission status: ${error.message}`);
      return;
    }

    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, submission_state } : t))
    );
  }

  async function toggleTaskDone(taskId: string, currentStatus: string) {
    const nextStatus = currentStatus === "done" ? "inbox" : "done";
    const { error } = await supabase
      .from("tasks")
      .update({
        status: nextStatus,
        completed_at: nextStatus === "done" ? new Date().toISOString() : null,
      })
      .eq("id", taskId);

    if (error) {
      alert(`Failed to update task status: ${error.message}`);
      return;
    }

    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: nextStatus as Task["status"],
              completed_at: nextStatus === "done" ? new Date().toISOString() : null,
            }
          : t
      )
    );
  }

  async function toggleDpaMeeting(meetingNumber: number, currentCompleted: boolean) {
    if (!currentSemesterId) return;

    const existing = dpaGuidances.find((d) => d.meeting_number === meetingNumber);
    const nextState = !currentCompleted;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    if (existing) {
      const { error } = await supabase
        .from("dpa_guidance")
        .update({ is_completed: nextState })
        .eq("id", existing.id);

      if (error) {
        alert(`Failed to update DPA guidance: ${error.message}`);
        return;
      }

      setDpaGuidances((prev) =>
        prev.map((d) => (d.meeting_number === meetingNumber ? { ...d, is_completed: nextState } : d))
      );
    } else {
      const { error, data } = await supabase
        .from("dpa_guidance")
        .insert({
          user_id: user.id,
          semester_id: currentSemesterId,
          meeting_number: meetingNumber,
          topic: DEFAULT_DPA_TOPICS[meetingNumber - 1],
          is_completed: nextState,
          guidance_date: new Date().toISOString().slice(0, 10),
        })
        .select()
        .single();

      if (error) {
        alert(`Failed to save DPA milestone: ${error.message}`);
        return;
      }

      if (data) {
        setDpaGuidances((prev) => [...prev, data as DpaGuidance]);
      }
    }
  }

  const activeSmtNumber = currentSemester?.semester_number ?? 1;
  const hasActiveCourses = courses.length > 0;
  const displayedSks = hasActiveCourses
    ? heuristic.metrics.totalActiveSks
    : (roadmapSks[activeSmtNumber] || DEFAULT_SEMESTER_SKS[activeSmtNumber] || 20);

  const workloadRisk = evaluateSksWorkload(displayedSks, activeSmtNumber);
  const coursesGpa = calculateCoursesGpa(courses);
  const cumulativeSks = calculateCumulativeSks(activeSmtNumber, hasActiveCourses ? displayedSks : 0, roadmapSks);
  const gradProgressPct = Math.min(100, Math.round((cumulativeSks / 144) * 100));

  const isToday =
    format(targetDate, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");

  return (
    <div className="space-y-6">
      {/* Top Header & Flight Deck Badge */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/70 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 border border-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Flight Deck
            </span>
            <span className="text-xs text-slate-400">
              {currentSemester
                ? `${currentSemester.academic_year} · Semester ${currentSemester.semester_number}`
                : "All Semesters"}
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 mt-1">
            {name ? `Welcome back, ${name}` : "Academic Command Center"}
          </h1>
        </div>

        {/* Time-Travel Stepper Controls */}
        <div className="w-full sm:w-auto flex items-center justify-between rounded-xl border border-slate-800 bg-[#0F172A] p-1.5 shadow-2xs">
          <button
            onClick={() => setTargetDate((prev) => subDays(prev, 1))}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
            title="Previous Day"
            aria-label="Previous Day"
          >
            <ChevronLeft size={16} />
          </button>

          <div className="px-2 text-center min-w-[130px]">
            <p className="text-[11px] font-bold text-slate-100 leading-tight">
              {format(targetDate, "EEEE, d MMM yyyy", { locale: enUS })}
            </p>
            <p className="text-[10px] text-slate-400">
              {isToday ? "Today's Snapshot" : "Date Simulation"}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setTargetDate((prev) => addDays(prev, 1))}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
              title="Next Day"
              aria-label="Next Day"
            >
              <ChevronRight size={16} />
            </button>

            {!isToday && (
              <button
                onClick={() => setTargetDate(new Date())}
                className="ml-1 flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-700 transition cursor-pointer"
                title="Reset to Today"
              >
                <RotateCcw size={11} />
                Today
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400 py-12 text-center">Preparing academic telemetry...</p>
      ) : (
        <>
          {/* ============================================================== */}
          {/* BLOK 1 — TOP TELEMETRY & DAILY RADAR GRID (8 Col Left + 4 Col Right) */}
          {/* ============================================================== */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
            {/* Kolom Kiri (8 col): Academic Health Telemetry */}
            <div className="lg:col-span-8 flex flex-col">
              <Card className="!p-5 h-full flex flex-col justify-between bg-gradient-to-br from-[#0F172A] via-[#0F172A] to-[#131C31] border-slate-800 shadow-xs">
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3.5 border-b border-slate-800/80 pb-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
                          <Sparkles size={13} />
                        </span>
                        <div className="min-w-0">
                          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-100 leading-snug">
                            Academic Health Telemetry (Heuristic Engine)
                          </h2>
                          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                            Real-time analysis of 75% attendance threshold, deadline precision, and academic pacing.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Responsive Score Display: Full-width structured bar on Mobile, Right-aligned KPI on Desktop */}
                    <div className="flex items-center justify-between sm:flex-col sm:items-end sm:justify-start rounded-xl sm:rounded-none bg-slate-900/90 sm:bg-transparent border border-slate-800 sm:border-0 px-3.5 py-2.5 sm:p-0 shrink-0">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 sm:hidden">
                        Health Score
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
                            ? "Optimal Zone"
                            : heuristic.status === "attention"
                            ? "Needs Attention"
                            : "Critical State"}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Diagnosis & Prescriptive Action Plan */}
                  <div className="mt-4 rounded-xl border border-blue-900/60 bg-blue-950/30 p-3.5 shadow-2xs">
                    <div className="flex items-start gap-2.5">
                      <Compass className="text-blue-400 shrink-0 mt-0.5" size={17} />
                      <div>
                        <p className="text-xs font-bold text-slate-100">
                          Prescriptive Action Plan:
                        </p>
                        <p className="mt-0.5 text-xs text-slate-300 leading-relaxed font-medium">
                          {heuristic.prescription}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Evidence Telemetry */}
                  <div className="mt-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Telemetry Evidence ({heuristic.evidence.length} Records):
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {heuristic.evidence.map((ev, idx) => (
                        <div
                          key={idx}
                          className={`rounded-lg border p-2.5 text-xs transition ${
                            ev.severity === "danger"
                              ? "border-rose-200 bg-rose-50/70 text-rose-900"
                              : ev.severity === "warning"
                              ? "border-amber-200 bg-amber-50/70 text-amber-900"
                              : "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-bold text-[11px] mb-0.5">
                            {ev.severity === "danger" && <AlertCircle size={13} className="text-rose-600" />}
                            {ev.severity === "warning" && <AlertTriangle size={13} className="text-amber-600" />}
                            {ev.severity === "positive" && <CheckCircle2 size={13} className="text-emerald-600" />}
                            <span>{ev.title}</span>
                          </div>
                          <p className="text-[11px] opacity-90 leading-snug">{ev.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Quick Key Metrics Strip (With SKS Workload Indicator) */}
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5 border-t border-slate-800 pt-3 text-center">
                  <div className="rounded-lg bg-slate-800/60 border border-slate-800 p-2">
                    <p className="text-[10px] text-slate-400 font-medium uppercase">Active Tasks</p>
                    <p className="text-base font-bold text-slate-100 font-mono tabular-nums">{heuristic.metrics.activeTasks}</p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 border border-slate-800 p-2">
                    <p className="text-[10px] text-slate-400 font-medium uppercase">Overdue</p>
                    <p className={`text-base font-bold font-mono tabular-nums ${heuristic.metrics.overdueTasks > 0 ? "text-rose-400" : "text-slate-100"}`}>
                      {heuristic.metrics.overdueTasks}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 border border-slate-800 p-2">
                    <p className="text-[10px] text-slate-400 font-medium uppercase">Attendance Alerts</p>
                    <p className={`text-base font-bold font-mono tabular-nums ${heuristic.metrics.attendanceAlerts > 0 ? "text-amber-400" : "text-slate-100"}`}>
                      {heuristic.metrics.attendanceAlerts}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 border border-slate-800 p-2">
                    <p className="text-[10px] text-slate-400 font-medium uppercase">Pending Upload</p>
                    <p className={`text-base font-bold font-mono tabular-nums ${heuristic.metrics.pendingUploads > 0 ? "text-blue-400" : "text-slate-100"}`}>
                      {heuristic.metrics.pendingUploads}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1 rounded-lg bg-slate-800/60 border border-slate-800 p-2">
                    <p className="text-[10px] text-slate-400 font-medium uppercase">SKS Workload</p>
                    <p className="text-base font-bold font-mono tabular-nums text-emerald-400">
                      {displayedSks} <span className="text-[11px] font-sans font-medium text-slate-400">SKS</span>
                    </p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Kolom Kanan (4 col): Today's Schedule + 75% Attendance Radar */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              {/* Kartu Atas: Today's Schedule (SIMERU) */}
              <Card className="!p-4 flex-1 flex flex-col justify-start space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <Calendar size={16} className="text-blue-400" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      Today&apos;s Schedule (SIMERU)
                    </h3>
                  </div>
                  <Link
                    href="/academics"
                    className="text-[11px] font-semibold text-blue-400 hover:underline"
                  >
                    View All
                  </Link>
                </div>

                {classesToday.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-4 text-center">
                    <p className="text-xs font-bold text-slate-200">No Classes Today ☕</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      No scheduled lectures today. Ideal window for project progress or deep learning.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {classesToday.map((c) => {
                      const safeElearning = sanitizeUrl(c.elearning_url) || "https://elearning.uad.ac.id";
                      return (
                        <div
                          key={c.id}
                          className="rounded-xl border border-slate-800 bg-[#0B1120] p-3 hover:border-slate-700 transition"
                        >
                          <div className="flex items-start justify-between gap-1 mb-1">
                            <p className="text-xs font-bold text-slate-100 leading-snug">
                              {c.name}
                            </p>
                            <span className="rounded bg-blue-950/70 border border-blue-500/30 px-1.5 py-0.5 text-[10px] font-bold text-blue-300 shrink-0 font-mono tabular-nums">
                              {c.credits} SKS
                            </span>
                          </div>

                          <div className="space-y-0.5 text-[11px] text-slate-400 mb-2">
                            <p className="flex items-center gap-1 font-mono tabular-nums">
                              <Clock size={12} className="text-slate-400" />
                              {c.start_time?.slice(0, 5)} - {c.end_time?.slice(0, 5)}
                            </p>
                            <p className="flex items-center gap-1">
                              <MapPin size={12} className="text-slate-400" />
                              <span className="truncate">{c.room || "Room not specified"}</span>
                            </p>
                          </div>

                          <a
                            href={safeElearning}
                            target="_blank"
                            rel="noreferrer"
                            className="w-full rounded-md bg-slate-800/80 py-1 text-center text-[11px] font-semibold text-blue-400 hover:bg-slate-700 flex items-center justify-center gap-1 transition"
                          >
                            <ExternalLink size={11} /> Open E-Learning
                          </a>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* Kartu Bawah: 75% Attendance Radar */}
              <Card className="!p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-1.5">
                    <ShieldAlert size={16} className="text-amber-400" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      75% Attendance Radar
                    </h3>
                  </div>
                  <Link
                    href="/academics?tab=attendance"
                    className="text-[11px] font-semibold text-blue-400 hover:underline"
                  >
                    Manage
                  </Link>
                </div>

                {attendanceAlerts.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-lg bg-emerald-950/40 p-2.5 text-xs text-emerald-300 border border-emerald-500/30">
                    <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
                    <p className="text-[11px] font-medium leading-snug">
                      All enrolled courses are safely above the 75% attendance threshold.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {attendanceAlerts.map((c) => {
                      const maxAbsent = Math.floor((c.total_meetings || 14) * 0.25);
                      const remaining = maxAbsent - c.absent_count;
                      const isDanger = remaining < 0;

                      return (
                        <div
                          key={c.id}
                          className={`rounded-lg border p-2 text-xs flex items-center justify-between gap-2 ${
                            isDanger
                              ? "border-rose-500/30 bg-rose-950/40 text-rose-300"
                              : "border-amber-500/30 bg-amber-950/40 text-amber-300"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[11px] truncate">{c.name}</p>
                            <p className="text-[10px] opacity-80 font-mono tabular-nums">
                              {c.absent_count}/{maxAbsent} absences used
                            </p>
                          </div>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold shrink-0 font-mono tabular-nums ${
                              isDanger ? "bg-rose-600 text-white" : "bg-amber-600 text-white"
                            }`}
                          >
                            {isDanger ? "Exam Barred" : `${remaining} left`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          </div>

          {/* ============================================================== */}
          {/* BLOK 2 — FULL-WIDTH CRITICAL ASSIGNMENTS & LMS SUBMISSION RADAR */}
          {/* ============================================================== */}
          <Card className="!p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  <Clock size={15} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100 leading-none">
                    Critical Assignments & LMS Submission Radar
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Assignments approaching the 48-hour submission deadline without uploaded status.
                  </p>
                </div>
              </div>

              <Link
                href="/tasks"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 transition"
              >
                Open Tasks <ArrowRight size={13} />
              </Link>
            </div>

            {criticalTasks.length === 0 ? (
              <div className="flex items-center justify-center py-4">
                <EmptyState text="No critical tasks or pressing deadlines at this time. All systems optimal!" />
              </div>
            ) : (
              <div className="space-y-2.5">
                {criticalTasks.map((task) => {
                  const isDuePast = task.due_date ? new Date(task.due_date) < targetDate : false;
                  const courseObj = courses.find(
                    (c) =>
                      c.id === task.course_id ||
                      (task.course && c.name.trim().toLowerCase() === task.course.trim().toLowerCase())
                  );
                  const courseDisplay = courseObj
                    ? `${courseObj.code ? `[${courseObj.code}] ` : ""}${courseObj.name}`
                    : task.course ?? "General Course";

                  return (
                    <div
                      key={task.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3 transition ${
                        isDuePast
                          ? "border-rose-900/60 bg-rose-950/30"
                          : task.source === "elearning" && task.submission_state !== "submitted"
                          ? "border-amber-900/60 bg-amber-950/30"
                          : "border-slate-800 bg-[#0F172A]"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          onClick={() => toggleTaskDone(task.id, task.status)}
                          className="mt-0.5 text-slate-400 hover:text-emerald-400 transition cursor-pointer"
                          title="Mark as completed"
                          aria-label="Mark task done"
                        >
                          <CheckCircle2 size={18} />
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-xs font-bold text-slate-100 truncate">
                              {task.title}
                            </p>
                            <Badge color={task.priority === "high" ? "red" : task.priority === "medium" ? "amber" : "zinc"}>
                              {task.priority}
                            </Badge>
                            {task.source === "elearning" && (
                              <span className="rounded bg-blue-950/60 px-1.5 py-0.2 text-[10px] font-semibold text-blue-300 border border-blue-500/30">
                                LMS E-Learning
                              </span>
                            )}
                            {isDuePast && (
                              <Badge color="red">Overdue</Badge>
                            )}
                          </div>

                          <p className="mt-1 text-[11px] text-slate-400">
                            {courseDisplay} • Deadline:{" "}
                            <span className="font-medium text-slate-200 font-mono tabular-nums">
                              {task.due_date
                                ? format(new Date(task.due_date), "d MMM yyyy, HH:mm", { locale: enUS })
                                : "No deadline"}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Submission State Quick Action */}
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
                          {SUBMISSION_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>

                        {courseObj?.elearning_url && (
                          <a
                            href={sanitizeUrl(courseObj.elearning_url) || "https://elearning.uad.ac.id"}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg bg-blue-950/60 border border-blue-500/30 p-1.5 text-blue-400 hover:bg-blue-900/60 transition"
                            title="Open E-Learning LMS Portal"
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

          {/* ============================================================== */}
          {/* BLOK 3 — FULL-WIDTH ACADEMIC ADVISOR (DPA) MILESTONES (3 COLUMNS HORIZONTAL) */}
          {/* ============================================================== */}
          <Card className="!p-5 space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400 border border-blue-500/30">
                  <GraduationCap size={16} />
                </span>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100">
                    Academic Advisor (DPA) Milestones
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Mandatory 3-stage semester academic advisory checkpoints (KRS, Mid-Term, Final Evaluation)
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xs font-mono tabular-nums font-semibold text-slate-300">
                  {dpaGuidances.filter((d) => d.is_completed).length} / 3 Completed
                </span>
                <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-800 border border-slate-700">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-300"
                    style={{ width: `${Math.round((dpaGuidances.filter((d) => d.is_completed).length / 3) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              {[1, 2, 3].map((num) => {
                const record = dpaGuidances.find((d) => d.meeting_number === num);
                const isDone = record?.is_completed ?? false;

                return (
                  <div
                    key={num}
                    onClick={() => toggleDpaMeeting(num, isDone)}
                    className={`h-full flex flex-col justify-between rounded-xl border p-3.5 cursor-pointer transition ${
                      isDone
                        ? "border-emerald-500/30 bg-emerald-950/40 text-emerald-300"
                        : "border-slate-800 bg-[#0B1120] text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={() => {}}
                        className="mt-0.5 rounded text-emerald-500 focus:ring-0 cursor-pointer"
                      />
                      <div className="min-w-0 flex-1">
                        <p className={`font-semibold text-xs leading-snug ${isDone ? "line-through opacity-80" : "text-slate-100"}`}>
                          {DEFAULT_DPA_TOPICS[num - 1]}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Schedule:</span>
                      <span className="font-mono tabular-nums text-slate-300">
                        {record?.guidance_date
                          ? format(new Date(record.guidance_date), "d MMM yyyy", { locale: enUS })
                          : "Not yet scheduled"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* ============================================================== */}
          {/* BLOK 4 — FULL-WIDTH DEGREE WORKLOAD & BACHELOR GRADUATION TARGET */}
          {/* ============================================================== */}
          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 text-white shadow-xl space-y-4">
            {/* Top Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/20 text-blue-400">
                  <GraduationCap size={18} />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-white tracking-tight">
                    Degree Workload & Bachelor Graduation Target
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Cumulative credit accumulation roadmap towards 144 SKS Bachelor of Computer Science
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-slate-300 border border-slate-800 font-mono tabular-nums">
                  {currentSemester?.label ||
                    `${currentSemester?.academic_year || "2026/2027"} · Semester ${currentSemester?.semester_number || 1}`}
                </span>
                <Badge color={workloadRisk.badgeColor} className="text-xs px-2.5 py-0.5">
                  {workloadRisk.label}
                </Badge>
                <span className="rounded-full bg-blue-900/60 px-3 py-1 text-xs font-bold text-blue-300 border border-blue-700/50 font-mono tabular-nums">
                  {hasActiveCourses && coursesGpa.gpa > 0
                    ? `Target IPS: ${coursesGpa.formatted}`
                    : `Target GPA: ${roadmapIpk[activeSmtNumber] || "3.85"}`}
                </span>
              </div>
            </div>

            {/* Bottom Grid (4-Column Metrics Bento Grid on Mobile) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 pt-1">
              {/* Metric 1: Active Semester Credits */}
              <div className="rounded-xl bg-slate-900/80 p-3 sm:p-3.5 border border-slate-800/90">
                <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-1 truncate">
                  {hasActiveCourses ? "Active Semester Credits" : "Planned Semester Target"}
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl sm:text-2xl font-black text-white font-mono tabular-nums">
                    {displayedSks}
                  </span>
                  <span className="text-xs text-slate-400">SKS</span>
                </div>
                <p className="mt-1 text-[10px] sm:text-[11px] text-slate-400 line-clamp-2">
                  {workloadRisk.description}
                </p>
              </div>

              {/* Metric 2: Enrolled Courses */}
              <div className="rounded-xl bg-slate-900/80 p-3 sm:p-3.5 border border-slate-800/90">
                <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-1 truncate">
                  Active Enrolled Courses
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl sm:text-2xl font-black text-white font-mono tabular-nums">
                    {courses.length}
                  </span>
                  <span className="text-xs text-slate-400">Courses</span>
                </div>
                {hasActiveCourses ? (
                  <p className="mt-1 text-[10px] sm:text-[11px] text-slate-400 line-clamp-2">
                    Scheduled in SIMERU catalog
                  </p>
                ) : (
                  <p className="mt-1 text-[10px] sm:text-[11px] text-slate-400 line-clamp-2 flex items-center gap-1">
                    <span>0 Courses</span>
                    <Link
                      href="/academics"
                      className="text-blue-400 font-semibold hover:underline inline-flex items-center gap-0.5"
                    >
                      + Enroll <ArrowRight size={10} />
                    </Link>
                  </p>
                )}
              </div>

              {/* Metric 3: Lecture Notes */}
              <div className="rounded-xl bg-slate-900/80 p-3 sm:p-3.5 border border-slate-800/90">
                <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-1 truncate">
                  Lecture Notes
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl sm:text-2xl font-black text-white font-mono tabular-nums">
                    {notes.length}
                  </span>
                  <span className="text-xs text-slate-400">Notes</span>
                </div>
                <p className="mt-1 text-[10px] sm:text-[11px] text-slate-400 line-clamp-2">
                  Course knowledge retention archives
                </p>
              </div>

              {/* Metric 4: Bachelor's Degree Progress */}
              <div className="rounded-xl bg-slate-900/80 p-3 sm:p-3.5 border border-slate-800/90 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-1 truncate">
                    Bachelor&apos;s Degree Progress
                  </span>
                  <div className="flex items-baseline justify-between font-mono tabular-nums">
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-300">
                      {Math.min(144, cumulativeSks)} / 144 SKS
                    </span>
                    <span className="text-[11px] sm:text-xs font-bold text-emerald-400">
                      {gradProgressPct}%
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(5, gradProgressPct))}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
