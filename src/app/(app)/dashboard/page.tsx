"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { Badge, Button, Card, EmptyState, useToast } from "@/components/ui";
import type {
  Task,
  Course,
  LectureNote,
  DpaGuidance,
  SubmissionState,
  CourseStudySession,
} from "@/lib/types";
import { computeAcademicHeuristic, evaluateUadAttendance } from "@/lib/heuristic";
import {
  evaluateSksWorkload,
  calculateCoursesGpa,
  calculateCumulativeSks,
  DEFAULT_SEMESTER_SKS,
  getRoadmapConfig,
} from "@/lib/gpa";
import { getCourseColor } from "@/lib/course-colors";
import { getWibMondayKey, getWibSundayKey, parseDeadline } from "@/lib/date";
import { sanitizeUrl } from "@/lib/utils";
import { addDays, subDays, format } from "date-fns";
import { enUS } from "date-fns/locale";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  GraduationCap,
  MapPin,
  MessageCircle,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const SUBMISSION_OPTIONS: { id: SubmissionState; label: string }[] = [
  { id: "not_started", label: "Not Started" },
  { id: "drafting", label: "Drafting" },
  { id: "ready_to_upload", label: "Ready to Upload" },
  { id: "submitted", label: "Submitted ✓" },
];

const DEFAULT_DPA_TOPICS = [
  "Sesi 1: Perwalian KRS Awal Semester",
  "Sesi 2: Evaluasi Tengah Semester (Pasca-UTS)",
  "Sesi 3: Evaluasi Akhir Semester & Persiapan UAS/KRS",
];

function getDatabaseDayOfWeek(date: Date): number {
  const day = date.getDay();
  return day === 0 ? 7 : day;
}

export default function DashboardPage() {
  const supabase = createClient();
  const toast = useToast();
  const { currentSemesterId, currentSemester } = useSemesters();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [notes, setNotes] = useState<LectureNote[]>([]);
  const [dpaGuidances, setDpaGuidances] = useState<DpaGuidance[]>([]);
  const [studySessions, setStudySessions] = useState<Pick<CourseStudySession, "course_id" | "duration_minutes">[]>([]);
  const [roadmapSks, setRoadmapSks] = useState<Record<number, number>>(DEFAULT_SEMESTER_SKS);
  const [roadmapIpk, setRoadmapIpk] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [targetDate, setTargetDate] = useState<Date>(() => new Date());

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const roadmapConfig = getRoadmapConfig(user.id);
    setRoadmapSks(roadmapConfig.sks);
    setRoadmapIpk(roadmapConfig.ipk);

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .single();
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

    const weekStart = getWibMondayKey();
    const weekEnd = getWibSundayKey();

    const [
      { data: t, error: tErr },
      { data: c, error: cErr },
      { data: n, error: nErr },
      { data: dpa, error: dpaErr },
      { data: ss },
    ] = await Promise.all([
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

    if (tErr) toast.error(`Gagal memuat tugas: ${tErr.message}`);
    if (cErr) toast.error(`Gagal memuat matkul: ${cErr.message}`);
    if (nErr) toast.error(`Gagal memuat catatan: ${nErr.message}`);
    if (dpaErr) toast.error(`Gagal memuat bimbingan DPA: ${dpaErr.message}`);

    setTasks((t as Task[]) ?? []);
    setCourses((c as Course[]) ?? []);
    setNotes((n as LectureNote[]) ?? []);
    setDpaGuidances((dpa as DpaGuidance[]) ?? []);
    setStudySessions((ss as Pick<CourseStudySession, "course_id" | "duration_minutes">[]) ?? []);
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
    });
  }, [tasks, courses, notes, dpaGuidances, targetDate]);

  const criticalTasks = useMemo(() => {
    const targetMs = targetDate.getTime();
    return tasks
      .filter((t) => {
        if (t.status === "done") return false;
        if (!t.due_date) return t.source === "elearning" && t.submission_state !== "submitted";
        const due = parseDeadline(t.due_date);
        const diffMs = due.getTime() - targetMs;
        const isPast = diffMs < 0;
        const isNear = diffMs >= 0 && diffMs <= 48 * 60 * 60 * 1000;
        const isElearningPending = t.source === "elearning" && t.submission_state !== "submitted";
        return isPast || isNear || isElearningPending;
      })
      .slice(0, 6);
  }, [tasks, targetDate]);

  const targetDay = getDatabaseDayOfWeek(targetDate);
  const classesToday = useMemo(() => {
    return courses.filter((c) => c.day_of_week === targetDay);
  }, [courses, targetDay]);

  const attendanceAlerts = useMemo(() => {
    return courses.filter((c) => {
      const att = evaluateUadAttendance(c.absent_count, c.total_meetings);
      return att.tier !== "safe";
    });
  }, [courses]);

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

  async function updateSubmissionState(taskId: string, submission_state: SubmissionState) {
    const { error } = await supabase
      .from("tasks")
      .update({ submission_state })
      .eq("id", taskId);

    if (error) {
      toast.error(`Gagal memperbarui status pengumpulan: ${error.message}`);
      return;
    }

    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, submission_state } : t))
    );
    toast.success("Status pengumpulan LMS diperbarui.");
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
      toast.error(`Gagal memperbarui status tugas: ${error.message}`);
      return;
    }

    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: nextStatus as Task["status"],
              completed_at: completedAt,
            }
          : t
      )
    );
    toast.success(nextStatus === "done" ? "Tugas ditandai selesai!" : "Tugas dibuka kembali.");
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
        toast.error(`Gagal memperbarui bimbingan DPA: ${error.message}`);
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
        toast.error(`Gagal menyimpan milestone DPA: ${error.message}`);
        return;
      }

      if (data) {
        setDpaGuidances((prev) => [...prev, data as DpaGuidance]);
      }
    }
    toast.success("Status bimbingan DPA diperbarui.");
  }

  const activeSmtNumber = currentSemester?.semester_number ?? 1;
  const hasActiveCourses = courses.length > 0;
  const actualActiveSks = hasActiveCourses ? heuristic.metrics.totalActiveSks : 0;
  const plannedTargetSks = roadmapSks[activeSmtNumber] || DEFAULT_SEMESTER_SKS[activeSmtNumber] || 20;

  const workloadRisk = evaluateSksWorkload(actualActiveSks, activeSmtNumber);
  const coursesGpa = calculateCoursesGpa(courses);
  const cumulativeSks = calculateCumulativeSks(activeSmtNumber, actualActiveSks, roadmapSks, true);
  const gradProgressPct = Math.min(100, Math.round((cumulativeSks / 144) * 100));

  const isToday =
    format(targetDate, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");

  return (
    <div className="space-y-6">
      {/* Top Header & Flight Deck Badge */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/70 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 border border-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Flight Deck
            </span>
            <span className="text-xs text-slate-400">
              S1 Sistem Informasi · Universitas Ahmad Dahlan ·{" "}
              {currentSemester
                ? `${currentSemester.academic_year} · Semester ${currentSemester.semester_number}`
                : "All Semesters"}
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 mt-1">
            {name ? `Selamat datang kembali, ${name}` : "Academic Command Center"}
          </h1>
        </div>

        {/* Time-Travel Stepper Controls */}
        <div className="w-full sm:w-auto flex items-center justify-between rounded-xl border border-slate-800 bg-[#0F172A] p-1.5 shadow-2xs">
          <button
            onClick={() => setTargetDate((prev) => subDays(prev, 1))}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
            title="Hari Sebelumnya"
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
              title="Hari Berikutnya"
              aria-label="Next Day"
            >
              <ChevronRight size={16} />
            </button>

            {!isToday && (
              <button
                onClick={() => setTargetDate(new Date())}
                className="ml-1 flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-700 transition cursor-pointer"
                title="Kembali ke Hari Ini"
              >
                <RotateCcw size={11} />
                Today
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400 py-12 text-center">Menyiapkan telemetri akademik...</p>
      ) : (
        <>
          {/* BLOK 1 — TOP TELEMETRY & DAILY RADAR GRID */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
            {/* Left 8 col: Academic Health Telemetry */}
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
                            Analisis real-time ambang batas presensi 75% UAD, presisi deadline E-Learning, dan ritme belajar.
                          </p>
                        </div>
                      </div>
                    </div>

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

                  {/* Prescriptive Action Plan */}
                  <div className="mt-4 rounded-xl border border-blue-500/30 bg-blue-950/30 p-3.5 shadow-2xs">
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

                  {/* Evidence Telemetry (Dark-Native High Contrast Surfaces) */}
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
                              ? "border-rose-500/35 bg-rose-950/35 text-rose-100"
                              : ev.severity === "warning"
                              ? "border-amber-500/35 bg-amber-950/30 text-amber-100"
                              : "border-emerald-500/35 bg-emerald-950/30 text-emerald-100"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-bold text-[11px] mb-0.5">
                            {ev.severity === "danger" && <AlertCircle size={13} className="text-rose-400 shrink-0" />}
                            {ev.severity === "warning" && <AlertTriangle size={13} className="text-amber-400 shrink-0" />}
                            {ev.severity === "positive" && <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />}
                            <span>{ev.title}</span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-snug">{ev.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Quick Key Metrics Strip */}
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
                    <p className="text-[10px] text-slate-400 font-medium uppercase">Presensi Alert</p>
                    <p className={`text-base font-bold font-mono tabular-nums ${heuristic.metrics.attendanceAlerts > 0 ? "text-amber-400" : "text-slate-100"}`}>
                      {heuristic.metrics.attendanceAlerts}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 border border-slate-800 p-2">
                    <p className="text-[10px] text-slate-400 font-medium uppercase">Pending LMS</p>
                    <p className={`text-base font-bold font-mono tabular-nums ${heuristic.metrics.pendingUploads > 0 ? "text-blue-400" : "text-slate-100"}`}>
                      {heuristic.metrics.pendingUploads}
                    </p>
                  </div>
                  <Link
                    href="/learning"
                    className="col-span-2 sm:col-span-1 rounded-lg bg-slate-800/60 border border-slate-800 hover:border-blue-500/40 p-2 transition block"
                  >
                    <p className="text-[10px] text-slate-400 font-medium uppercase">Study Quota</p>
                    <p className={`text-base font-bold font-mono tabular-nums ${studyTelemetry.pct >= 100 ? "text-emerald-400" : "text-cyan-400"}`}>
                      {studyTelemetry.pct}%
                    </p>
                  </Link>
                </div>
              </Card>
            </div>

            {/* Right 4 col: Today's Schedule + 75% Attendance Radar + Study Meter */}
            <div className="lg:col-span-4 flex flex-col gap-5">
              {/* Today's Schedule (SIMERU) */}
              <Card className="!p-4 flex-1 flex flex-col justify-start space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <Calendar size={16} className="text-blue-400" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      Jadwal Hari Ini (SIMERU)
                    </h3>
                  </div>
                  <Link
                    href="/academics"
                    className="text-[11px] font-semibold text-blue-400 hover:underline"
                  >
                    Semua Matkul
                  </Link>
                </div>

                {classesToday.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-4 text-center space-y-2.5">
                    <p className="text-xs font-bold text-slate-200">Tidak Ada Jadwal Kuliah Hari Ini</p>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Waktu optimal untuk mengejar target 2 jam belajar mandiri Dasar Pemrograman atau membereskan tugas E-Learning!
                    </p>
                    <Link href="/learning">
                      <Button variant="secondary" className="!text-[11px] !py-1">
                        <BookOpenCheck size={12} className="text-blue-400" /> Buka Study Flight Deck
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {classesToday.map((c) => {
                      const safeElearning = sanitizeUrl(c.elearning_url) || "https://elearning.uad.ac.id";
                      const safeWa = sanitizeUrl(c.whatsapp_group_url);
                      const color = getCourseColor(c.color);
                      return (
                        <div
                          key={c.id}
                          className={`rounded-xl border border-slate-800 border-l-4 ${color.topAccent.replace("border-t-", "border-l-")} bg-[#0B1120] p-3 hover:border-slate-700 transition`}
                        >
                          <div className="flex items-start justify-between gap-1 mb-1">
                            <p className="text-xs font-bold text-slate-100 leading-snug">
                              {c.name}
                            </p>
                            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold shrink-0 font-mono tabular-nums ${color.badgeBg} ${color.badgeText} ${color.badgeBorder}`}>
                              {c.credits} SKS
                            </span>
                          </div>

                          <div className="space-y-0.5 text-[11px] text-slate-400 mb-2">
                            <p className="flex items-center gap-1 font-mono tabular-nums text-slate-300">
                              <Clock size={12} className="text-blue-400" />
                              {c.start_time?.slice(0, 5)} - {c.end_time?.slice(0, 5)}
                            </p>
                            <p className="flex items-center gap-1">
                              <MapPin size={12} className="text-slate-400" />
                              <span className="truncate">{c.room || "Ruang belum ditentukan"}</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <a
                              href={safeElearning}
                              target="_blank"
                              rel="noreferrer"
                              className="flex-1 rounded-md bg-slate-800/80 py-1 text-center text-[11px] font-semibold text-blue-400 hover:bg-slate-700 flex items-center justify-center gap-1 transition"
                            >
                              <ExternalLink size={11} /> E-Learning
                            </a>
                            {safeWa && (
                              <a
                                href={safeWa}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-md bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-900/60 flex items-center gap-1 transition"
                              >
                                <MessageCircle size={11} /> WA
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* 75% Attendance Radar */}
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
                    Kelola
                  </Link>
                </div>

                {attendanceAlerts.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-lg bg-emerald-950/40 p-2.5 text-xs text-emerald-300 border border-emerald-500/30">
                    <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
                    <p className="text-[11px] font-medium leading-snug">
                      Seluruh mata kuliah aman di atas batas minimal presensi 75% UAD.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {attendanceAlerts.map((c) => {
                      const att = evaluateUadAttendance(c.absent_count, c.total_meetings);
                      const isDanger = att.tier === "cekal" || att.tier === "limit";

                      return (
                        <div
                          key={c.id}
                          className={`rounded-lg border p-2 text-xs flex items-center justify-between gap-2 ${
                            isDanger
                              ? "border-rose-500/30 bg-rose-950/40 text-rose-200"
                              : "border-amber-500/30 bg-amber-950/40 text-amber-200"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[11px] truncate">{c.name}</p>
                            <p className="text-[10px] opacity-80 font-mono tabular-nums">
                              {att.absentCount}/{att.maxAllowedAbsent} absen ({att.attendancePercent}% hadir)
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
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          </div>

          {/* BLOK 2 — FULL-WIDTH CRITICAL ASSIGNMENTS & LMS SUBMISSION RADAR */}
          <Card className="!p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  <Clock size={15} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100 leading-none">
                    Critical Assignments &amp; LMS Submission Radar
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Tugas E-Learning &amp; kuliah yang melewati tenggat atau mendekati zona kritis &le; 48 jam (WIB).
                  </p>
                </div>
              </div>

              <Link
                href="/tasks"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 transition"
              >
                Buka Tasks <ArrowRight size={13} />
              </Link>
            </div>

            {criticalTasks.length === 0 ? (
              <EmptyState text="Tidak ada tugas mendesak dalam 48 jam ke depan. Gunakan waktu luang untuk menuntaskan kuota Belajar Mandiri!" />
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
                    : task.course ?? "General Course";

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
                          title="Tandai selesai"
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
                              <span className="rounded bg-blue-950/60 px-1.5 py-0.5 text-[10px] font-semibold text-blue-300 border border-blue-500/30">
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
                                ? format(parseDeadline(task.due_date), "d MMM yyyy, HH:mm", { locale: enUS })
                                : "No deadline"}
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
                            title="Buka Portal E-Learning"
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

          {/* BLOK 3 — FULL-WIDTH ACADEMIC ADVISOR (DPA) MILESTONES */}
          <Card className="!p-5 space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400 border border-blue-500/30">
                  <GraduationCap size={16} />
                </span>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100">
                    Bimbingan Dosen Pembimbing Akademik (DPA)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Target wajib 3x konsultasi perwalian per semester (KRS, Pasca-UTS, Evaluasi Akhir)
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xs font-mono tabular-nums font-semibold text-slate-300">
                  {dpaGuidances.filter((d) => d.is_completed).length} / 3 Selesai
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
                      <span className="text-slate-400">Jadwal:</span>
                      <span className="font-mono tabular-nums text-slate-300">
                        {record?.guidance_date
                          ? format(new Date(record.guidance_date), "d MMM yyyy", { locale: enUS })
                          : "Belum dijadwalkan"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* BLOK 4 — DEGREE WORKLOAD & 144 SKS SARJANA SISTEM INFORMASI */}
          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 text-white shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/20 text-blue-400">
                  <GraduationCap size={18} />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-white tracking-tight">
                    Degree Workload &amp; Target Kelulusan 144 SKS
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Peta akumulasi SKS menuju gelar Sarjana S1 Sistem Informasi — Universitas Ahmad Dahlan (UAD)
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
                    : `Target IP: ${roadmapIpk[activeSmtNumber] || "3.85"}`}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 pt-1">
              {/* Metric 1: Actual Enrolled Credits */}
              <div className="rounded-xl bg-slate-900/80 p-3 sm:p-3.5 border border-slate-800/90">
                <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-1 truncate">
                  SKS Terdaftar Aktual
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl sm:text-2xl font-black text-white font-mono tabular-nums">
                    {actualActiveSks}
                  </span>
                  <span className="text-xs text-slate-400">
                    SKS {!hasActiveCourses ? `(Rencana: ${plannedTargetSks})` : ""}
                  </span>
                </div>
                <p className="mt-1 text-[10px] sm:text-[11px] text-slate-400 line-clamp-2">
                  {workloadRisk.description}
                </p>
              </div>

              {/* Metric 2: Enrolled Courses */}
              <div className="rounded-xl bg-slate-900/80 p-3 sm:p-3.5 border border-slate-800/90">
                <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-1 truncate">
                  Mata Kuliah Aktif
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl sm:text-2xl font-black text-white font-mono tabular-nums">
                    {courses.length}
                  </span>
                  <span className="text-xs text-slate-400">Matkul</span>
                </div>
                {hasActiveCourses ? (
                  <p className="mt-1 text-[10px] sm:text-[11px] text-slate-400 line-clamp-2">
                    Terjadwal di katalog SIMERU
                  </p>
                ) : (
                  <p className="mt-1 text-[10px] sm:text-[11px] text-slate-400 line-clamp-2 flex items-center gap-1">
                    <span>0 Matkul</span>
                    <Link
                      href="/academics"
                      className="text-blue-400 font-semibold hover:underline inline-flex items-center gap-0.5"
                    >
                      + Daftar <ArrowRight size={10} />
                    </Link>
                  </p>
                )}
              </div>

              {/* Metric 3: Weekly Independent Study */}
              <Link
                href="/learning"
                className="rounded-xl bg-slate-900/80 p-3 sm:p-3.5 border border-slate-800/90 hover:border-blue-500/40 transition block"
              >
                <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-1 truncate">
                  Belajar Mandiri Minggu Ini
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl sm:text-2xl font-black text-cyan-400 font-mono tabular-nums">
                    {studyTelemetry.loggedHours}
                  </span>
                  <span className="text-xs text-slate-400">/ {studyTelemetry.targetHours} Jam</span>
                </div>
                <p className="mt-1 text-[10px] sm:text-[11px] text-slate-400 line-clamp-2">
                  {notes.length} catatan kuliah · Buka Study Deck →
                </p>
              </Link>

              {/* Metric 4: Bachelor's Degree Progress */}
              <div className="rounded-xl bg-slate-900/80 p-3 sm:p-3.5 border border-slate-800/90 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-1 truncate">
                    Progres Sarjana (144 SKS)
                  </span>
                  <div className="flex items-baseline justify-between font-mono tabular-nums">
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-300">
                      {Math.min(144, cumulativeSks)} / 144 SKS
                    </span>
                    <span className={`text-[11px] sm:text-xs font-bold ${gradProgressPct > 0 ? "text-emerald-400" : "text-slate-400"}`}>
                      {gradProgressPct}%
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-500"
                    style={{
                      width: `${gradProgressPct}%`,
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
