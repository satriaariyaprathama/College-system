"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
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
  Textarea,
  useToast,
} from "@/components/ui";
import { getCourseColor } from "@/lib/course-colors";
import { getWibDateKey, getWibDayOfWeek, getWibMondayKey, getWibSundayKey } from "@/lib/date";
import type { Course, CourseStudySession, LectureNote } from "@/lib/types";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Flame,
  HelpCircle,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";

const emptySessionForm = {
  course_id: "",
  lecture_note_id: "",
  study_date: getWibDateKey(),
  duration_minutes: "60",
  topic_covered: "",
  notes: "",
  is_unclear_resolved: false,
};

function formatHours(minutes: number): string {
  const hrs = Math.round((minutes / 60) * 100) / 100;
  return Number.isInteger(hrs) ? `${hrs}.0` : hrs.toFixed(1);
}

export default function StudyFlightDeckPage() {
  const supabase = createClient();
  const toast = useToast();
  const { currentSemesterId, currentSemester } = useSemesters();

  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<CourseStudySession[]>([]);
  const [notes, setNotes] = useState<LectureNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptySessionForm);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const weekStart = useMemo(() => getWibMondayKey(), []);
  const weekEnd = useMemo(() => getWibSundayKey(), []);
  const wibDay = useMemo(() => getWibDayOfWeek(), []);
  const isWeekendWindow = wibDay >= 5; // Jumat, Sabtu, Minggu

  const loadStudyDeck = useCallback(async () => {
    setLoading(true);
    let courseQuery = supabase
      .from("courses")
      .select("*")
      .order("credits", { ascending: false })
      .order("name", { ascending: true });

    let noteQuery = supabase
      .from("lecture_notes")
      .select("*")
      .order("note_date", { ascending: false, nullsFirst: false });

    if (currentSemesterId) {
      courseQuery = courseQuery.eq("semester_id", currentSemesterId);
      noteQuery = noteQuery.eq("semester_id", currentSemesterId);
    }

    const [
      { data: coursesData, error: coursesErr },
      { data: notesData, error: notesErr },
      { data: sessionsData, error: sessionsErr },
    ] = await Promise.all([
      courseQuery,
      noteQuery,
      supabase
        .from("course_study_sessions")
        .select("*")
        .order("study_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(80),
    ]);

    if (coursesErr) toast.error(`Gagal memuat matkul: ${coursesErr.message}`);
    if (notesErr) toast.error(`Gagal memuat catatan kuliah: ${notesErr.message}`);

    if (sessionsErr) {
      if (
        sessionsErr.code === "42P01" ||
        sessionsErr.code === "PGRST205" ||
        sessionsErr.message.toLowerCase().includes("course_study_sessions")
      ) {
        setSchemaMissing(true);
      } else {
        toast.error(`Gagal memuat sesi belajar: ${sessionsErr.message}`);
      }
      setSessions([]);
    } else {
      setSchemaMissing(false);
      setSessions((sessionsData as CourseStudySession[]) ?? []);
    }

    setCourses((coursesData as Course[]) ?? []);
    setNotes((notesData as LectureNote[]) ?? []);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSemesterId]);

  useEffect(() => {
    loadStudyDeck();
  }, [loadStudyDeck]);

  // Filter sessions belonging to current semester courses (if semester selected)
  const activeCourseIds = useMemo(() => new Set(courses.map((c) => c.id)), [courses]);

  const weeklyMinutesByCourse = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      if (s.study_date >= weekStart && s.study_date <= weekEnd) {
        map.set(s.course_id, (map.get(s.course_id) ?? 0) + (s.duration_minutes || 0));
      }
    }
    return map;
  }, [sessions, weekStart, weekEnd]);

  const resolvedNoteIds = useMemo(() => {
    const set = new Set<string>();
    for (const s of sessions) {
      if (s.is_unclear_resolved && s.lecture_note_id) {
        set.add(s.lecture_note_id);
      }
    }
    return set;
  }, [sessions]);

  const unresolvedNotes = useMemo(() => {
    return notes.filter(
      (n) => Boolean(n.unclear_points?.trim()) && !resolvedNoteIds.has(n.id)
    );
  }, [notes, resolvedNoteIds]);

  const quotaSummary = useMemo(() => {
    const totalTargetMinutes = courses.reduce(
      (acc, c) => acc + (c.weekly_study_target_hours ?? 2) * 60,
      0
    );
    const totalLoggedMinutes = courses.reduce(
      (acc, c) => acc + (weeklyMinutesByCourse.get(c.id) ?? 0),
      0
    );
    const pct =
      totalTargetMinutes > 0
        ? Math.min(100, Math.round((totalLoggedMinutes / totalTargetMinutes) * 100))
        : 0;
    const completedCourses = courses.filter((c) => {
      const targetMins = (c.weekly_study_target_hours ?? 2) * 60;
      const loggedMins = weeklyMinutesByCourse.get(c.id) ?? 0;
      return targetMins > 0 && loggedMins >= targetMins;
    }).length;
    const weekSessionCount = sessions.filter(
      (s) =>
        activeCourseIds.has(s.course_id) &&
        s.study_date >= weekStart &&
        s.study_date <= weekEnd
    ).length;

    return {
      totalTargetMinutes,
      totalLoggedMinutes,
      pct,
      completedCourses,
      weekSessionCount,
    };
  }, [courses, weeklyMinutesByCourse, sessions, activeCourseIds, weekStart, weekEnd]);

  const deficitCourses = useMemo(() => {
    return courses
      .map((c) => {
        const targetMins = (c.weekly_study_target_hours ?? 2) * 60;
        const loggedMins = weeklyMinutesByCourse.get(c.id) ?? 0;
        return {
          course: c,
          targetMins,
          loggedMins,
          deficitMins: Math.max(0, targetMins - loggedMins),
        };
      })
      .filter((x) => x.deficitMins > 0)
      .sort((a, b) => b.course.credits - a.course.credits || b.deficitMins - a.deficitMins);
  }, [courses, weeklyMinutesByCourse]);

  function openLogModal(opts?: {
    courseId?: string;
    note?: LectureNote;
    topic?: string;
  }) {
    const defaultCourseId = opts?.courseId || opts?.note?.course_id || courses[0]?.id || "";
    setForm({
      course_id: defaultCourseId,
      lecture_note_id: opts?.note?.id ?? "",
      study_date: getWibDateKey(),
      duration_minutes: "60",
      topic_covered: opts?.note
        ? `Bedah Materi Belum Paham: ${opts.note.topic || opts.note.unclear_points?.slice(0, 60) || ""}`
        : opts?.topic ?? "",
      notes: opts?.note?.unclear_points ? `Fokus klarifikasi: ${opts.note.unclear_points}` : "",
      is_unclear_resolved: Boolean(opts?.note),
    });
    setModalOpen(true);
  }

  async function saveSession(e: React.FormEvent) {
    e.preventDefault();
    if (!form.course_id) {
      toast.error("Pilih mata kuliah terlebih dahulu.");
      return;
    }
    const mins = Number(form.duration_minutes);
    if (!Number.isFinite(mins) || mins <= 0 || mins > 960) {
      toast.error("Durasi belajar harus antara 1 hingga 960 menit.");
      return;
    }

    setSaving(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setSaving(false);
      toast.error("Sesi login berakhir. Silakan login kembali.");
      return;
    }

    const { error } = await supabase.from("course_study_sessions").insert({
      user_id: user.id,
      course_id: form.course_id,
      lecture_note_id: form.lecture_note_id || null,
      study_date: form.study_date || getWibDateKey(),
      duration_minutes: Math.round(mins),
      topic_covered: form.topic_covered.trim(),
      notes: form.notes.trim() || null,
      is_unclear_resolved: form.is_unclear_resolved,
      source: "manual",
    });

    setSaving(false);
    if (error) {
      toast.error(`Gagal menyimpan sesi belajar: ${error.message}`);
      return;
    }

    toast.success("Sesi belajar mandiri berhasil dicatat! Kuota mingguan diperbarui.");
    setModalOpen(false);
    loadStudyDeck();
  }

  async function updateWeeklyTarget(courseId: string, nextHours: number) {
    const clamped = Math.max(0, Math.min(20, nextHours));
    const { error } = await supabase
      .from("courses")
      .update({ weekly_study_target_hours: clamped })
      .eq("id", courseId);

    if (error) {
      toast.error(`Gagal mengubah target mingguan: ${error.message}`);
      return;
    }

    setCourses((prev) =>
      prev.map((c) => (c.id === courseId ? { ...c, weekly_study_target_hours: clamped } : c))
    );
    toast.info(`Target belajar mingguan diperbarui menjadi ${clamped} jam/minggu.`);
  }

  async function deleteSession(id: string) {
    const { error } = await supabase.from("course_study_sessions").delete().eq("id", id);
    if (error) {
      toast.error(`Gagal menghapus sesi: ${error.message}`);
      return;
    }
    toast.success("Sesi belajar dihapus.");
    loadStudyDeck();
  }

  const courseNotesForModal = useMemo(() => {
    if (!form.course_id) return [];
    const courseName = courses.find((c) => c.id === form.course_id)?.name.toLowerCase();
    return unresolvedNotes.filter(
      (n) =>
        n.course_id === form.course_id ||
        (courseName && n.course.trim().toLowerCase() === courseName)
    );
  }, [form.course_id, courses, unresolvedNotes]);

  const visibleSessions = useMemo(() => {
    if (courses.length === 0) return sessions;
    return sessions.filter((s) => activeCourseIds.has(s.course_id));
  }, [sessions, courses.length, activeCourseIds]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Study Flight Deck — Belajar Mandiri"
        description={`Ritme pendalaman materi mingguan per mata kuliah S1 Sistem Informasi UAD (${weekStart} s.d. ${weekEnd} WIB).`}
        action={
          <Button onClick={() => openLogModal()} disabled={courses.length === 0}>
            <Plus size={15} /> Catat Sesi Belajar
          </Button>
        }
      />

      {schemaMissing && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 text-xs text-amber-200 flex items-start gap-3">
          <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="font-bold text-amber-300">Migrasi Database Belajar Mandiri Belum Diterapkan</p>
            <p className="mt-1 leading-relaxed text-amber-200/80 break-words">
              Tabel <code className="font-mono text-amber-100 break-all">course_study_sessions</code> belum ditemukan di Supabase. Jalankan skrip SQL di{" "}
              <code className="font-mono text-amber-100 break-all">supabase/schema_patch_v5_study_sessions.sql</code> melalui Supabase SQL Editor agar sesi belajar dapat disimpan.
            </p>
          </div>
        </div>
      )}

      {/* TOP TELEMETRY HERO: WEEKLY STUDY QUOTA METER */}
      <Card className="!p-5 bg-gradient-to-br from-[#0F172A] via-[#0F172A] to-[#111C33] border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-950/80 border border-blue-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-blue-300">
                <BookOpenCheck size={12} /> Weekly Independent Study Quota
              </span>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {currentSemester
                  ? currentSemester.label || `${currentSemester.academic_year} · Smt ${currentSemester.semester_number}`
                  : "All Semesters"}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              {quotaSummary.totalLoggedMinutes === 0
                ? "Siapkan Sesi Belajar Mandiri Pertama Minggu Ini"
                : quotaSummary.pct >= 100
                ? "Target Kuota Belajar Mandiri Minggu Ini Tuntas!"
                : `Progres Belajar Minggu Ini: ${formatHours(quotaSummary.totalLoggedMinutes)} / ${formatHours(quotaSummary.totalTargetMinutes)} Jam`}
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
              Tatap muka kelas hanya ~2 jam/minggu. Pertahankan minimal 2 jam belajar mandiri per matkul untuk menuntaskan konsep teknis &amp; persiapan praktikum/UAS.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="rounded-xl border border-slate-800 bg-[#0B1120] px-3.5 py-2.5 text-center">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Fulfillment</p>
              <p className={`mt-0.5 text-xl font-black font-mono tabular-nums ${quotaSummary.pct >= 100 ? "text-emerald-400" : "text-blue-400"}`}>
                {quotaSummary.pct}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0B1120] px-3.5 py-2.5 text-center">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Matkul Tuntas</p>
              <p className="mt-0.5 text-xl font-black font-mono tabular-nums text-slate-100">
                {quotaSummary.completedCourses}<span className="text-xs font-normal text-slate-400">/{courses.length}</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0B1120] px-3.5 py-2.5 text-center">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Doubt Open</p>
              <p className={`mt-0.5 text-xl font-black font-mono tabular-nums ${unresolvedNotes.length > 0 ? "text-amber-400" : "text-emerald-400"}`}>
                {unresolvedNotes.length}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90 border border-slate-700/60">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                quotaSummary.pct >= 100
                  ? "bg-gradient-to-r from-emerald-500 to-teal-300 shadow-[0_0_12px_rgba(16,185,129,0.5)]"
                  : "bg-gradient-to-r from-blue-600 via-cyan-500 to-emerald-400"
              }`}
              style={{ width: `${quotaSummary.pct}%` }}
            />
          </div>
        </div>
      </Card>

      {/* WEEKEND DEFICIT RADAR */}
      {!loading && deficitCourses.length > 0 && (
        <div
          className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isWeekendWindow
              ? "border-amber-500/40 bg-amber-950/25"
              : "border-slate-800 bg-[#0B1120]"
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                isWeekendWindow
                  ? "bg-amber-500/15 border-amber-500/30 text-amber-400"
                  : "bg-blue-500/15 border-blue-500/30 text-blue-400"
              }`}
            >
              {isWeekendWindow ? <Flame size={17} /> : <Clock size={17} />}
            </div>
            <div>
              <p className={`text-xs font-bold ${isWeekendWindow ? "text-amber-300" : "text-slate-100"}`}>
                {isWeekendWindow
                  ? "Weekend Study Catch-Up Radar (Jumat–Minggu)"
                  : "Prioritas Kuota Belajar Mandiri Minggu Ini"}
              </p>
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                {deficitCourses.length} mata kuliah belum memenuhi target mingguan. Prioritas utama:{" "}
                <span className="text-slate-200 font-semibold">
                  {deficitCourses[0].course.name}
                </span>{" "}
                (defisit {formatHours(deficitCourses[0].deficitMins)} jam).
              </p>
            </div>
          </div>
          <Button
            variant={isWeekendWindow ? "primary" : "secondary"}
            onClick={() => openLogModal({ courseId: deficitCourses[0].course.id })}
            className="!text-xs shrink-0"
          >
            Kejar Target {deficitCourses[0].course.code || "Matkul"} <ArrowRight size={13} />
          </Button>
        </div>
      )}

      {/* COURSE STUDY QUOTA GRID */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Kuota Belajar Mandiri Per Mata Kuliah
          </h3>
          <Link href="/academics" className="text-xs font-semibold text-blue-400 hover:underline">
            Kelola Matkul SIMERU →
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400 py-8 text-center">Memuat Flight Deck belajar mandiri...</p>
        ) : courses.length === 0 ? (
          <EmptyState
            icon={<BookOpenCheck size={24} />}
            title="Belum Ada Mata Kuliah Terdaftar"
            text="Daftarkan mata kuliah KRS semester aktif Anda terlebih dahulu agar sistem dapat melacak target belajar mandiri 2 jam/minggu secara otomatis."
            action={
              <Link href="/academics">
                <Button>Buka Katalog SIMERU</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => {
              const color = getCourseColor(c.color);
              const targetHours = c.weekly_study_target_hours ?? 2;
              const targetMinutes = targetHours * 60;
              const loggedMinutes = weeklyMinutesByCourse.get(c.id) ?? 0;
              const pct =
                targetMinutes > 0
                  ? Math.min(100, Math.round((loggedMinutes / targetMinutes) * 100))
                  : 100;
              const isMet = targetMinutes > 0 && loggedMinutes >= targetMinutes;
              const deficitMinutes = Math.max(0, targetMinutes - loggedMinutes);
              const courseDoubts = unresolvedNotes.filter(
                (n) =>
                  n.course_id === c.id ||
                  n.course.trim().toLowerCase() === c.name.trim().toLowerCase()
              ).length;

              return (
                <Card
                  key={c.id}
                  className={`flex flex-col justify-between border-t-4 ${color.topAccent} ${color.glowRing} transition`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`rounded px-2 py-0.5 text-[11px] font-bold font-mono tabular-nums ${color.badgeBg} ${color.badgeText} border ${color.badgeBorder}`}>
                          {c.credits} SKS
                        </span>
                        {c.code && (
                          <span className="text-[11px] font-mono text-slate-400 uppercase">
                            {c.code}
                          </span>
                        )}
                      </div>
                      <Badge color={isMet ? "emerald" : loggedMinutes === 0 ? "amber" : "blue"}>
                        {isMet
                          ? "100% Tuntas"
                          : `Defisit ${formatHours(deficitMinutes)} Jam`}
                      </Badge>
                    </div>

                    <h4 className="text-sm font-bold text-slate-100 leading-snug mb-1">
                      {c.name}
                    </h4>
                    <p className="text-[11px] text-slate-400 mb-3">
                      {c.lecturer || "Dosen belum diisi"}
                    </p>

                    {/* Progress bar */}
                    <div className="rounded-lg border border-slate-800/90 bg-[#0B1120] p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                        <span className="text-slate-300 font-semibold">
                          {formatHours(loggedMinutes)} / {targetHours}.0 Jam
                        </span>
                        <span className={isMet ? "text-emerald-400 font-bold" : "text-blue-400 font-bold"}>
                          {pct}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isMet
                              ? "bg-gradient-to-r from-emerald-500 to-teal-300"
                              : "bg-gradient-to-r from-blue-600 to-cyan-400"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                        <span>Target Mingguan:</span>
                        <div className="flex items-center gap-1.5 font-mono">
                          <button
                            type="button"
                            onClick={() => updateWeeklyTarget(c.id, targetHours - 1)}
                            disabled={targetHours <= 0}
                            className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                            aria-label="Kurangi target jam"
                          >
                            -1
                          </button>
                          <span className="text-slate-200 font-semibold">{targetHours}j</span>
                          <button
                            type="button"
                            onClick={() => updateWeeklyTarget(c.id, targetHours + 1)}
                            className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300 hover:bg-slate-700 cursor-pointer"
                            aria-label="Tambah target jam"
                          >
                            +1
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <HelpCircle size={12} className={courseDoubts > 0 ? "text-amber-400" : "text-slate-500"} />
                      {courseDoubts > 0 ? `${courseDoubts} materi belum paham` : "Tidak ada doubt"}
                    </span>
                    <Button
                      variant="secondary"
                      onClick={() => openLogModal({ courseId: c.id })}
                      className="!text-xs !py-1 !px-2.5"
                    >
                      <Plus size={13} /> Log Sesi
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* BOTTOM SPLIT: UNCLEAR POINTS QUEUE + RECENT STUDY LOGS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Lecture Notes Unclear Points Queue */}
        <Card className="lg:col-span-5 !p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <HelpCircle size={16} className="text-amber-400" />
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100">
                  Antrean Materi Belum Paham
                </h3>
                <p className="text-[11px] text-slate-400">
                  Terhubung ke <code className="font-mono text-slate-300">lecture_notes.unclear_points</code>
                </p>
              </div>
            </div>
            <Badge color={unresolvedNotes.length > 0 ? "amber" : "emerald"}>
              {unresolvedNotes.length} Open
            </Badge>
          </div>

          {unresolvedNotes.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 size={20} className="text-emerald-400" />}
              text="Semua poin 'belum paham' dari catatan kuliah sudah tuntas! Tambahkan catatan baru selepas kuliah di tab Lecture Notes."
            />
          ) : (
            <div className="space-y-2.5">
              {unresolvedNotes.map((note) => {
                const courseObj = courses.find(
                  (c) =>
                    c.id === note.course_id ||
                    c.name.trim().toLowerCase() === note.course.trim().toLowerCase()
                );
                return (
                  <div
                    key={note.id}
                    className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-amber-300 truncate">
                        {courseObj?.name ?? note.course}
                        {note.meeting_number ? ` · Pertemuan ${note.meeting_number}` : ""}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        {note.note_date ?? ""}
                      </span>
                    </div>
                    {note.topic && (
                      <p className="text-xs font-semibold text-slate-100">{note.topic}</p>
                    )}
                    <p className="text-xs text-amber-100/90 leading-relaxed">
                      {note.unclear_points}
                    </p>
                    <div className="flex justify-end pt-1">
                      <Button
                        variant="secondary"
                        onClick={() => openLogModal({ courseId: courseObj?.id, note })}
                        className="!text-[11px] !py-1 !px-2.5"
                      >
                        <Sparkles size={12} className="text-amber-400" /> Pelajari &amp; Selesaikan
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Right: Study Sessions Log */}
        <Card className="lg:col-span-7 !p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-blue-400" />
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100">
                  Riwayat Sesi Belajar Mandiri
                </h3>
                <p className="text-[11px] text-slate-400">
                  Menampung input manual maupun sinkronisasi otomatis dari Activity Tracker
                </p>
              </div>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-400">
              {quotaSummary.weekSessionCount} sesi minggu ini
            </span>
          </div>

          {visibleSessions.length === 0 ? (
            <EmptyState
              icon={<BookOpenCheck size={22} />}
              text="Belum ada sesi belajar mandiri minggu ini. Mulai 30–60 menit mendalami Dasar Pemrograman atau Matematika Diskrit sekarang!"
              action={
                <Button onClick={() => openLogModal()} disabled={courses.length === 0}>
                  <Plus size={14} /> Catat Sesi Pertama
                </Button>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {visibleSessions.slice(0, 15).map((s) => {
                const courseObj = courses.find((c) => c.id === s.course_id);
                const color = getCourseColor(courseObj?.color);
                return (
                  <div
                    key={s.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-slate-800 bg-[#0B1120] p-3 hover:border-slate-700 transition"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${color.dot} shrink-0`} />
                        <span className="text-xs font-bold text-slate-100 truncate">
                          {courseObj?.name ?? "Mata Kuliah"}
                        </span>
                        <Badge color="blue">{s.duration_minutes} mnt</Badge>
                        <Badge color={s.source === "activity_tracker" ? "sky" : "zinc"}>
                          {s.source === "activity_tracker" ? "Activity Tracker" : "Manual"}
                        </Badge>
                        {s.is_unclear_resolved && (
                          <Badge color="emerald">Doubt Resolved</Badge>
                        )}
                      </div>
                      <p className="text-xs font-medium text-slate-200">{s.topic_covered}</p>
                      {s.notes && (
                        <p className="text-[11px] text-slate-400 line-clamp-2">{s.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 border-t border-slate-800/70 pt-2 sm:border-0 sm:pt-0">
                      <span className="text-[11px] font-mono tabular-nums text-slate-400">
                        {s.study_date}
                      </span>
                      <button
                        onClick={() => setConfirmDeleteId(s.id)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-950/40 hover:text-rose-400 transition cursor-pointer"
                        title="Hapus Sesi"
                        aria-label="Hapus sesi belajar"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* MODAL LOG BELAJAR MANDIRI */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Catat Sesi Belajar Mandiri"
      >
        <form onSubmit={saveSession} className="space-y-3.5">
          <Field label="Mata Kuliah">
            <Select
              required
              value={form.course_id}
              onChange={(e) =>
                setForm({ ...form, course_id: e.target.value, lecture_note_id: "" })
              }
            >
              <option value="">Pilih Mata Kuliah...</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code ? `[${c.code}] ` : ""}{c.name} ({c.credits} SKS)
                </option>
              ))}
            </Select>
          </Field>

          {courseNotesForModal.length > 0 && (
            <Field label="Tautkan ke Catatan 'Belum Paham' (Opsional)">
              <Select
                value={form.lecture_note_id}
                onChange={(e) => {
                  const nid = e.target.value;
                  const note = courseNotesForModal.find((n) => n.id === nid);
                  setForm({
                    ...form,
                    lecture_note_id: nid,
                    topic_covered: note
                      ? `Bedah Materi: ${note.topic || note.unclear_points?.slice(0, 60) || ""}`
                      : form.topic_covered,
                    is_unclear_resolved: Boolean(nid),
                  });
                }}
              >
                <option value="">Tidak ditautkan</option>
                {courseNotesForModal.map((n) => (
                  <option key={n.id} value={n.id}>
                    Pertemuan {n.meeting_number ?? "?"}: {(n.unclear_points ?? "").slice(0, 65)}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Tanggal Belajar (WIB)">
              <Input
                type="date"
                required
                value={form.study_date}
                onChange={(e) => setForm({ ...form, study_date: e.target.value })}
              />
            </Field>
            <Field label="Durasi (Menit)">
              <Input
                type="number"
                min={5}
                max={960}
                step={5}
                required
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Topik yang Dipelajari">
            <Input
              required
              value={form.topic_covered}
              onChange={(e) => setForm({ ...form, topic_covered: e.target.value })}
              placeholder="mis. Perulangan Bersarang & Array 2D / Logika Predikat"
            />
          </Field>

          <Field label="Ringkasan Pemahaman / Catatan Sesi">
            <Textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Apa yang sudah berhasil dipahami atau latihan soal yang diselesaikan..."
            />
          </Field>

          <label className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0B1120] p-2.5 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_unclear_resolved}
              onChange={(e) => setForm({ ...form, is_unclear_resolved: e.target.checked })}
              className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
            />
            <span>Tandai materi belum paham terkait sudah terjawab &amp; tuntas</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan Sesi Belajar"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title="Hapus Sesi Belajar Mandiri"
        description="Sesi belajar yang dihapus akan mengurangi realisasi jam belajar mandiri Anda pada minggu tersebut."
        confirmLabel="Ya, Hapus Sesi"
        onConfirm={async () => {
          if (confirmDeleteId) await deleteSession(confirmDeleteId);
        }}
      />
    </div>
  );
}
