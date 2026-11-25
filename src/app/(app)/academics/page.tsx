"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  useToast,
} from "@/components/ui";
import type { Course, CourseStudySession } from "@/lib/types";
import { GRADE_POINTS } from "@/lib/gpa";
import { getCourseColor, COURSE_COLORS } from "@/lib/course-colors";
import { evaluateUadAttendance } from "@/lib/heuristic";
import { getWibMondayKey, getWibSundayKey } from "@/lib/date";
import { sanitizeUrl } from "@/lib/utils";
import {
  BookOpen,
  BookOpenCheck,
  Calendar,
  Clock,
  ExternalLink,
  GraduationCap,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  User,
} from "lucide-react";
import AcademicNotesTab from "./components/AcademicNotesTab";

const DAYS: { id: number; label: string }[] = [
  { id: 1, label: "Senin" },
  { id: 2, label: "Selasa" },
  { id: 3, label: "Rabu" },
  { id: 4, label: "Kamis" },
  { id: 5, label: "Jumat" },
  { id: 6, label: "Sabtu" },
  { id: 7, label: "Minggu" },
];

const emptyCourseForm = {
  id: "" as string | null,
  name: "",
  code: "",
  credits: "3",
  lecturer: "",
  day_of_week: "1",
  start_time: "08:00",
  end_time: "09:40",
  room: "",
  color: "indigo",
  elearning_url: "",
  whatsapp_group_url: "",
  total_meetings: "14",
  absent_count: "0",
  target_grade: "A",
  weekly_study_target_hours: "2",
};

export default function AcademicsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-400 py-6">Memuat Katalog Akademik...</p>}>
      <AcademicsContent />
    </Suspense>
  );
}

function AcademicsContent() {
  const supabase = createClient();
  const toast = useToast();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as "courses" | "attendance" | "notes") || "courses";

  const { currentSemesterId } = useSemesters();
  const [tab, setTab] = useState<"courses" | "attendance" | "notes">(initialTab);
  const [courses, setCourses] = useState<Course[]>([]);
  const [studyMinutesByCourse, setStudyMinutesByCourse] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyCourseForm);
  const [confirmDeleteCourseId, setConfirmDeleteCourseId] = useState<string | null>(null);

  useEffect(() => {
    const tabParam = searchParams.get("tab") as "courses" | "attendance" | "notes";
    if (tabParam && (tabParam === "courses" || tabParam === "attendance" || tabParam === "notes")) {
      setTab(tabParam);
    }
  }, [searchParams]);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("courses")
      .select("*")
      .order("day_of_week", { ascending: true, nullsFirst: false })
      .order("start_time", { ascending: true, nullsFirst: false });

    if (currentSemesterId) {
      query = query.eq("semester_id", currentSemesterId);
    }

    const weekStart = getWibMondayKey();
    const weekEnd = getWibSundayKey();

    const [{ data, error }, { data: studyRows, error: studyErr }] = await Promise.all([
      query,
      supabase
        .from("course_study_sessions")
        .select("course_id, duration_minutes")
        .gte("study_date", weekStart)
        .lte("study_date", weekEnd),
    ]);

    if (error) {
      toast.error(`Gagal memuat mata kuliah: ${error.message}`);
      setCourses([]);
    } else {
      setCourses((data as Course[]) ?? []);
    }

    if (!studyErr && studyRows) {
      const agg: Record<string, number> = {};
      for (const r of studyRows as Pick<CourseStudySession, "course_id" | "duration_minutes">[]) {
        agg[r.course_id] = (agg[r.course_id] ?? 0) + (r.duration_minutes || 0);
      }
      setStudyMinutesByCourse(agg);
    } else {
      setStudyMinutesByCourse({});
    }

    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSemesterId]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const totalSks = useMemo(
    () => courses.reduce((acc, c) => acc + (c.credits || 0), 0),
    [courses]
  );

  function openCreateCourse() {
    setForm(emptyCourseForm);
    setModalOpen(true);
  }

  function openEditCourse(c: Course) {
    setForm({
      id: c.id,
      name: c.name,
      code: c.code ?? "",
      credits: (c.credits ?? 3).toString(),
      lecturer: c.lecturer ?? "",
      day_of_week: (c.day_of_week ?? 1).toString(),
      start_time: c.start_time ? c.start_time.slice(0, 5) : "",
      end_time: c.end_time ? c.end_time.slice(0, 5) : "",
      room: c.room ?? "",
      color: c.color || "indigo",
      elearning_url: c.elearning_url ?? "",
      whatsapp_group_url: c.whatsapp_group_url ?? "",
      total_meetings: (c.total_meetings ?? 14).toString(),
      absent_count: (c.absent_count ?? 0).toString(),
      target_grade: c.target_grade || "A",
      weekly_study_target_hours: (c.weekly_study_target_hours ?? 2).toString(),
    });
    setModalOpen(true);
  }

  async function saveCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!currentSemesterId) {
      toast.error("Pilih semester aktif di sidebar terlebih dahulu.");
      return;
    }

    const totalMeetings = Math.max(1, Number(form.total_meetings) || 14);
    const absentCount = Math.max(0, Math.min(totalMeetings, Number(form.absent_count) || 0));

    const payload = {
      name: form.name.trim(),
      code: form.code.trim() || null,
      credits: Math.max(1, Math.min(6, Number(form.credits) || 3)),
      lecturer: form.lecturer.trim() || null,
      day_of_week: Number(form.day_of_week) || 1,
      start_time: form.start_time ? `${form.start_time}:00` : null,
      end_time: form.end_time ? `${form.end_time}:00` : null,
      room: form.room.trim() || null,
      color: form.color || "indigo",
      elearning_url: form.elearning_url.trim() || null,
      whatsapp_group_url: form.whatsapp_group_url.trim() || null,
      total_meetings: totalMeetings,
      absent_count: absentCount,
      target_grade: form.target_grade.trim() || "A",
      weekly_study_target_hours: Math.max(0, Math.min(40, Number(form.weekly_study_target_hours) || 2)),
      semester_id: currentSemesterId,
    };

    if (form.id) {
      const { error } = await supabase.from("courses").update(payload).eq("id", form.id);
      if (error) {
        toast.error(`Gagal memperbarui matkul: ${error.message}`);
        return;
      }
      toast.success("Data mata kuliah SIMERU diperbarui.");
    } else {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Sesi login berakhir. Silakan masuk kembali.");
        return;
      }
      const { error } = await supabase.from("courses").insert({ ...payload, user_id: user.id });
      if (error) {
        toast.error(`Gagal menambah matkul: ${error.message}`);
        return;
      }
      toast.success("Mata kuliah baru berhasil didaftarkan.");
    }

    setModalOpen(false);
    loadCourses();
  }

  async function removeCourse(id: string) {
    const { error } = await supabase.from("courses").delete().eq("id", id);
    if (error) {
      toast.error(`Gagal menghapus matkul: ${error.message}`);
      return;
    }
    toast.success("Mata kuliah dihapus dari katalog.");
    loadCourses();
  }

  async function changeAbsent(course: Course, delta: number) {
    const total = Math.max(1, course.total_meetings || 14);
    const nextCount = Math.max(0, Math.min(total, (course.absent_count || 0) + delta));
    if (nextCount === course.absent_count) return;

    const { error } = await supabase
      .from("courses")
      .update({ absent_count: nextCount })
      .eq("id", course.id);

    if (error) {
      toast.error(`Gagal memperbarui presensi: ${error.message}`);
      return;
    }

    setCourses((prev) =>
      prev.map((c) => (c.id === course.id ? { ...c, absent_count: nextCount } : c))
    );

    const status = evaluateUadAttendance(nextCount, total);
    if (status.tier === "cekal") {
      toast.error(`Alarm Cekal UAS: ${course.name} mencapai ${nextCount} ketidakhadiran!`);
    } else if (status.tier === "limit") {
      toast.info(`Batas Akhir 75%: Kuota absen ${course.name} habis (0 sisa).`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800/80 pb-4">
        <div>
          <PageHeader
            title="Academic Catalog & Tactical SIMERU"
            description="Katalog mata kuliah S1 Sistem Informasi UAD, radar presensi 75%, kuota belajar mandiri, dan catatan kuliah."
          />
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 w-full sm:w-auto">
          <div className="rounded-lg bg-blue-950/70 px-3 py-1.5 text-xs font-semibold text-blue-300 border border-blue-500/30 flex items-center gap-1.5 shrink-0">
            <GraduationCap size={15} />
            <span className="font-mono tabular-nums">{totalSks}</span>
            <span>Active SKS</span>
          </div>
          {tab === "courses" && (
            <Button onClick={openCreateCourse}>
              <Plus size={15} /> Tambah Matkul
            </Button>
          )}
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="grid grid-cols-3 sm:flex sm:w-fit rounded-xl bg-slate-900/90 border border-slate-800 p-1 text-xs sm:text-sm font-medium gap-1">
        <button
          onClick={() => setTab("courses")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3.5 py-2 sm:py-1.5 transition truncate cursor-pointer ${
            tab === "courses" ? "bg-blue-600 text-white font-semibold shadow-xs" : "text-slate-400 hover:text-slate-100"
          }`}
        >
          <span className="sm:hidden">Courses</span>
          <span className="hidden sm:inline">Tactical Course Deck</span>
        </button>
        <button
          onClick={() => setTab("attendance")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3.5 py-2 sm:py-1.5 transition truncate cursor-pointer ${
            tab === "attendance" ? "bg-blue-600 text-white font-semibold shadow-xs" : "text-slate-400 hover:text-slate-100"
          }`}
        >
          <ShieldAlert size={13} className={tab === "attendance" ? "text-amber-300 shrink-0" : "text-amber-400 shrink-0"} />
          <span className="sm:hidden">Attendance</span>
          <span className="hidden sm:inline">75% Attendance Radar</span>
        </button>
        <button
          onClick={() => setTab("notes")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3.5 py-2 sm:py-1.5 transition truncate cursor-pointer ${
            tab === "notes" ? "bg-blue-600 text-white font-semibold shadow-xs" : "text-slate-400 hover:text-slate-100"
          }`}
        >
          <BookOpen size={13} className="shrink-0" />
          <span className="sm:hidden">Notes</span>
          <span className="hidden sm:inline">Lecture Notes</span>
        </button>
      </div>

      {/* TAB 1: TACTICAL COURSE DECK */}
      {tab === "courses" && (
        <div className="space-y-4">
          {loading ? (
            <p className="text-sm text-slate-400 py-8 text-center">Memuat Tactical Course Deck...</p>
          ) : courses.length === 0 ? (
            <EmptyState
              icon={<GraduationCap size={26} />}
              title="Katalog SIMERU Masih Kosong"
              text="Belum ada mata kuliah terdaftar di semester ini. Masukkan matkul KRS Anda (mis. Dasar Pemrograman, Logika Informatika, Pengantar Teknologi Informasi) untuk mengaktifkan radar presensi 75% dan target belajar mandiri."
              action={
                <Button onClick={openCreateCourse}>
                  <Plus size={14} /> Daftarkan Matkul Pertama
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => {
                const dayObj = DAYS.find((d) => d.id === course.day_of_week);
                const color = getCourseColor(course.color);
                const safeElearning = sanitizeUrl(course.elearning_url) || "https://elearning.uad.ac.id";
                const safeWa = sanitizeUrl(course.whatsapp_group_url);
                const att = evaluateUadAttendance(course.absent_count, course.total_meetings);

                const targetHours = course.weekly_study_target_hours ?? 2;
                const loggedMins = studyMinutesByCourse[course.id] ?? 0;
                const loggedHours = Math.round((loggedMins / 60) * 10) / 10;
                const studyPct =
                  targetHours > 0
                    ? Math.min(100, Math.round((loggedMins / (targetHours * 60)) * 100))
                    : 100;

                return (
                  <Card
                    key={course.id}
                    className={`min-w-0 max-w-full overflow-hidden flex flex-col justify-between border-t-4 ${color.topAccent} ${color.glowRing} transition`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span
                            className={`rounded px-2 py-0.5 text-[11px] font-bold font-mono tabular-nums shrink-0 border ${color.badgeBg} ${color.badgeText} ${color.badgeBorder}`}
                          >
                            {course.credits} SKS
                          </span>
                          {course.code && (
                            <span className="text-[11px] font-mono tabular-nums text-slate-400 uppercase tracking-wide truncate">
                              {course.code}
                            </span>
                          )}
                          {course.target_grade && (
                            <span className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-300">
                              Target {course.target_grade}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => openEditCourse(course)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer"
                            title="Edit Mata Kuliah"
                            aria-label="Edit Mata Kuliah"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteCourseId(course.id)}
                            className="rounded p-1 text-slate-400 hover:bg-rose-950/40 hover:text-rose-400 transition cursor-pointer"
                            title="Hapus Mata Kuliah"
                            aria-label="Hapus Mata Kuliah"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <h3 className="text-sm font-bold text-slate-100 leading-snug mb-1.5 min-w-0 break-words">
                        {course.name}
                      </h3>

                      <div className="space-y-1.5 text-xs text-slate-400 mb-3 min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <User size={13} className="text-slate-400 shrink-0" />
                          <span className="truncate block min-w-0">{course.lecturer || "Dosen belum diisi"}</span>
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <Calendar size={13} className="text-slate-400 shrink-0" />
                          <span className="shrink-0 text-slate-200 font-medium">
                            {dayObj ? dayObj.label : "Jadwal belum diatur"}
                          </span>
                          {course.start_time && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#0B1120] border border-slate-800 px-1.5 py-0.5 text-[11px] text-slate-300 font-mono tabular-nums shrink-0">
                              <Clock size={10} className="text-blue-400" />
                              {course.start_time.slice(0, 5)}–{course.end_time ? course.end_time.slice(0, 5) : "?"}
                            </span>
                          )}
                        </div>
                        {course.room && (
                          <div className="flex items-center gap-1.5 min-w-0">
                            <MapPin size={13} className="text-slate-400 shrink-0" />
                            <span className="truncate block min-w-0">{course.room}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-slate-800/80 pt-3 mt-1 space-y-2.5 min-w-0">
                      {/* Dual Micro-Telemetry: Presensi 75% & Belajar Mandiri */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] min-w-0">
                          <span className="text-slate-400 truncate">Presensi 75% UAD:</span>
                          <span
                            className={`font-semibold font-mono tabular-nums shrink-0 ${
                              att.tier === "cekal"
                                ? "text-rose-400 font-bold"
                                : att.tier === "limit" || att.tier === "warning"
                                ? "text-amber-400"
                                : "text-emerald-400"
                            }`}
                          >
                            {att.absentCount}/{att.maxAllowedAbsent} · {att.label}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-400 flex items-center gap-1">
                              <BookOpenCheck size={11} className="text-blue-400" /> Belajar Mandiri:
                            </span>
                            <span className={`font-mono tabular-nums font-semibold ${studyPct >= 100 ? "text-emerald-400" : "text-slate-200"}`}>
                              {loggedHours} / {targetHours} Jam ({studyPct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className={`h-full rounded-full transition-all ${
                                studyPct >= 100
                                  ? "bg-emerald-500"
                                  : "bg-gradient-to-r from-blue-600 to-cyan-400"
                              }`}
                              style={{ width: `${studyPct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1 min-w-0">
                        <a
                          href={safeElearning}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 rounded-md bg-blue-950/60 border border-blue-500/30 px-2.5 py-1.5 text-center text-xs font-semibold text-blue-300 hover:bg-blue-900/60 transition inline-flex items-center justify-center gap-1 min-w-0 truncate"
                        >
                          <ExternalLink size={12} className="shrink-0" /> <span className="truncate">E-Learning</span>
                        </a>
                        {safeWa && (
                          <a
                            href={safeWa}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-md bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-1.5 text-center text-xs font-semibold text-emerald-300 hover:bg-emerald-900/60 transition inline-flex items-center justify-center gap-1 shrink-0"
                            title="Grup WhatsApp Kelas"
                          >
                            <MessageCircle size={13} /> <span className="hidden sm:inline">WA</span>
                          </a>
                        )}
                        <Link
                          href="/learning"
                          className="rounded-md bg-slate-800/90 border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition inline-flex items-center gap-1 shrink-0"
                          title="Catat Belajar Mandiri"
                        >
                          <BookOpenCheck size={13} className="text-blue-400" />
                        </Link>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ATTENDANCE 75% RADAR */}
      {tab === "attendance" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="text-amber-400 shrink-0 mt-0.5" size={20} />
              <div>
                <h3 className="text-sm font-bold text-amber-300">
                  Batas Minimal Presensi 75% (Peraturan Akademik UAD)
                </h3>
                <p className="mt-0.5 text-xs text-amber-200/80 leading-relaxed">
                  Untuk 14 pertemuan standar per semester, toleransi maksimal ketidakhadiran adalah <strong>3 kali</strong> (25%). Mencapai <strong>4 kali absen atau lebih</strong> memicu status <strong>Cekal UAS</strong> (tidak diperkenankan mengikuti Ujian Akhir Semester).
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => {
              const att = evaluateUadAttendance(c.absent_count, c.total_meetings);
              const badgeColor =
                att.tier === "cekal"
                  ? "red"
                  : att.tier === "limit" || att.tier === "warning"
                  ? "amber"
                  : "emerald";

              return (
                <Card
                  key={c.id}
                  className={`min-w-0 max-w-full overflow-hidden space-y-3 ${
                    att.tier === "cekal" ? "border-rose-500/50 bg-rose-950/15" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-100 truncate">{c.name}</p>
                      <p className="text-[11px] text-slate-400 font-mono tabular-nums truncate">
                        {c.credits} SKS · {c.lecturer || "Dosen"}
                      </p>
                    </div>

                    <Badge color={badgeColor} className={att.tier === "cekal" ? "animate-pulse" : ""}>
                      {att.label}
                    </Badge>
                  </div>

                  {/* Progress bar */}
                  <div>
                    <div className="flex justify-between text-[11px] mb-1 font-medium font-mono tabular-nums">
                      <span className="text-slate-400">
                        Absen: {att.absentCount} / {att.maxAllowedAbsent} maks ({att.totalMeetings}x)
                      </span>
                      <span className={att.tier === "cekal" ? "text-rose-400 font-bold" : "text-slate-300"}>
                        {att.attendancePercent}% Hadir
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full transition-all ${
                          att.tier === "cekal"
                            ? "bg-rose-500"
                            : att.tier === "limit" || att.tier === "warning"
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                        }`}
                        style={{
                          width: `${att.quotaUsedPercent}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-800/80 pt-2 text-xs">
                    <span className="text-slate-400 text-[11px]">Counter Absen Cepat:</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => changeAbsent(c, -1)}
                        disabled={att.absentCount <= 0}
                        className="rounded bg-slate-800 px-2 py-0.5 text-xs font-bold text-slate-300 hover:bg-slate-700 disabled:opacity-40 transition cursor-pointer"
                      >
                        -1
                      </button>
                      <span className="w-6 text-center font-bold text-slate-200 text-xs font-mono tabular-nums">
                        {att.absentCount}
                      </span>
                      <button
                        onClick={() => changeAbsent(c, 1)}
                        disabled={att.absentCount >= att.totalMeetings}
                        className="rounded bg-blue-600 px-2 py-0.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-40 transition cursor-pointer"
                      >
                        +1
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: NOTES INTEGRATION */}
      {tab === "notes" && <AcademicNotesTab courses={courses} />}

      {/* MODAL ADD / EDIT COURSE */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Edit Mata Kuliah" : "Daftarkan Mata Kuliah Baru"}
      >
        <form onSubmit={saveCourse} className="max-h-[75vh] space-y-3.5 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Field label="Nama Mata Kuliah">
                <Input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="mis. Dasar Pemrograman"
                />
              </Field>
            </div>
            <div>
              <Field label="Kode Matkul">
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="SIF101"
                />
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Field label="Bobot SKS">
                <Input
                  type="number"
                  min="1"
                  max="6"
                  required
                  value={form.credits}
                  onChange={(e) => setForm({ ...form, credits: e.target.value })}
                />
              </Field>
            </div>
            <div>
              <Field label="Target Nilai (UAD)">
                <Select
                  value={form.target_grade}
                  onChange={(e) => setForm({ ...form, target_grade: e.target.value })}
                >
                  {Object.keys(GRADE_POINTS).map((grade) => (
                    <option key={grade} value={grade}>
                      {grade} ({GRADE_POINTS[grade].toFixed(2)})
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div>
              <Field label="Warna Identitas">
                <Select
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                >
                  {COURSE_COLORS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </div>

          <Field label="Dosen Pengampu">
            <Input
              value={form.lecturer}
              onChange={(e) => setForm({ ...form, lecturer: e.target.value })}
              placeholder="Nama dosen beserta gelar"
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Field label="Hari Kuliah">
                <Select
                  value={form.day_of_week}
                  onChange={(e) => setForm({ ...form, day_of_week: e.target.value })}
                >
                  {DAYS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div>
              <Field label="Jam Mulai">
                <Input
                  type="time"
                  value={form.start_time}
                  onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                />
              </Field>
            </div>
            <div>
              <Field label="Jam Selesai">
                <Input
                  type="time"
                  value={form.end_time}
                  onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                />
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Ruang / Lab">
              <Input
                value={form.room}
                onChange={(e) => setForm({ ...form, room: e.target.value })}
                placeholder="Kampus 4, Lab 3.02"
              />
            </Field>
            <Field label="Total Pertemuan">
              <Input
                type="number"
                min="1"
                max="32"
                value={form.total_meetings}
                onChange={(e) => setForm({ ...form, total_meetings: e.target.value })}
              />
            </Field>
            <Field label="Jumlah Absen">
              <Input
                type="number"
                min="0"
                max={Number(form.total_meetings) || 14}
                value={form.absent_count}
                onChange={(e) => setForm({ ...form, absent_count: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Target Belajar Mandiri (Jam / Minggu)">
            <Input
              type="number"
              min="0"
              max="40"
              value={form.weekly_study_target_hours}
              onChange={(e) => setForm({ ...form, weekly_study_target_hours: e.target.value })}
            />
          </Field>

          <Field label="E-Learning (Moodle) URL">
            <Input
              value={form.elearning_url}
              onChange={(e) => setForm({ ...form, elearning_url: e.target.value })}
              placeholder="https://elearning.uad.ac.id/course/view.php?id=..."
            />
          </Field>

          <Field label="URL Grup WhatsApp Kelas">
            <Input
              value={form.whatsapp_group_url}
              onChange={(e) => setForm({ ...form, whatsapp_group_url: e.target.value })}
              placeholder="https://chat.whatsapp.com/..."
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">
              Simpan Mata Kuliah
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteCourseId)}
        onClose={() => setConfirmDeleteCourseId(null)}
        title="Hapus Mata Kuliah"
        description="Hapus mata kuliah ini dari katalog semester? Tugas dan catatan kuliah terkait akan dilepaskan tautannya tetapi tidak dihapus."
        confirmLabel="Ya, Hapus Matkul"
        onConfirm={async () => {
          if (confirmDeleteCourseId) await removeCourse(confirmDeleteCourseId);
        }}
      />
    </div>
  );
}
