"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { useLanguage } from "@/context/LanguageContext";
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
  SegmentedTabs,
  Select,
  useToast,
} from "@/components/ui";
import type { Course, CourseStudySession } from "@/lib/types";
import { GRADE_POINTS } from "@/lib/gpa";
import { getCourseColor, COURSE_COLORS } from "@/lib/course-colors";
import { evaluateUadAttendance } from "@/lib/heuristic";
import { detectScheduleConflicts, groupCoursesByDay } from "@/lib/timetable";
import { getWibMondayKey, getWibSundayKey } from "@/lib/date";
import { sanitizeUrl } from "@/lib/utils";
import {
  AlertTriangle,
  BookOpen,
  BookOpenCheck,
  Calendar,
  CalendarDays,
  Clock,
  ExternalLink,
  GraduationCap,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  User,
} from "lucide-react";
import AcademicNotesTab from "./components/AcademicNotesTab";

const DAY_IDS = [1, 2, 3, 4, 5, 6, 7] as const;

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
  const { t } = useLanguage();
  return (
    <Suspense fallback={<p className="text-sm text-slate-400 py-6">{t.academics.loadingPage}</p>}>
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
  const { lang, t } = useLanguage();
  const [tab, setTab] = useState<"courses" | "attendance" | "notes">(initialTab);
  const [courseView, setCourseView] = useState<"cards" | "matrix">("cards");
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
      toast.error(`${t.academics.toastCourseLoadErr}: ${error.message}`);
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

  const groupedByDay = useMemo(() => groupCoursesByDay(courses), [courses]);
  const conflictIds = useMemo(() => detectScheduleConflicts(courses), [courses]);
  const timetableDays = useMemo(() => {
    const days = [1, 2, 3, 4, 5, 6];
    if (groupedByDay[7]?.length > 0) days.push(7);
    return days;
  }, [groupedByDay]);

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
      toast.error(t.academics.toastSelectSemester);
      return;
    }

    const totalMeetings = Math.max(1, Number(form.total_meetings) || 14);
    const absentCount = Math.max(0, Math.min(totalMeetings, Number(form.absent_count) || 0));
    const parsedStudyTarget = Number(form.weekly_study_target_hours);
    const weeklyStudyTarget = Number.isFinite(parsedStudyTarget)
      ? Math.max(0, Math.min(40, parsedStudyTarget))
      : 2;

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
      weekly_study_target_hours: weeklyStudyTarget,
      semester_id: currentSemesterId,
    };

    if (form.id) {
      const { error } = await supabase.from("courses").update(payload).eq("id", form.id);
      if (error) {
        toast.error(`${t.academics.toastCourseUpdateErr}: ${error.message}`);
        return;
      }
      toast.success(t.academics.toastCourseUpdated);
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error(t.common.sessionExpired);
        return;
      }
      const { error } = await supabase.from("courses").insert({ ...payload, user_id: user.id });
      if (error) {
        toast.error(`${t.academics.toastCourseAddErr}: ${error.message}`);
        return;
      }
      toast.success(t.academics.toastCourseAdded);
    }

    setModalOpen(false);
    loadCourses();
  }

  async function removeCourse(id: string) {
    const { error } = await supabase.from("courses").delete().eq("id", id);
    if (error) {
      toast.error(`${t.academics.toastCourseDeleteErr}: ${error.message}`);
      return;
    }
    toast.success(t.academics.toastCourseDeleted);
    loadCourses();
  }

  async function setAbsentCount(course: Course, nextCountRaw: number) {
    const total = Math.max(1, course.total_meetings || 14);
    const prevCount = course.absent_count || 0;
    const nextCount = Math.max(0, Math.min(total, nextCountRaw));
    if (nextCount === prevCount) return;

    // Optimistic update with rollback on Supabase failure.
    setCourses((prev) =>
      prev.map((c) => (c.id === course.id ? { ...c, absent_count: nextCount } : c))
    );

    const { error } = await supabase
      .from("courses")
      .update({ absent_count: nextCount })
      .eq("id", course.id);

    if (error) {
      setCourses((prev) =>
        prev.map((c) => (c.id === course.id ? { ...c, absent_count: prevCount } : c))
      );
      toast.error(`${t.academics.toastAbsentErr}: ${error.message}`);
      return;
    }

    const status = evaluateUadAttendance(nextCount, total, lang);
    if (status.tier === "cekal") {
      toast.error(t.academics.toastCekalAlert(course.name, nextCount));
    } else if (status.tier === "limit") {
      toast.info(t.academics.toastLimitAlert(course.name));
    }
  }

  function changeAbsent(course: Course, delta: number) {
    return setAbsentCount(course, (course.absent_count || 0) + delta);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800/80 pb-4">
        <div>
          <PageHeader
            title={t.academics.pageTitle}
            description={t.academics.pageDesc}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 w-full sm:w-auto">
          <div className="rounded-lg bg-blue-950/70 px-3 py-1.5 text-xs font-semibold text-blue-300 border border-blue-500/30 flex items-center gap-1.5 shrink-0">
            <GraduationCap size={15} />
            <span className="font-mono tabular-nums">{totalSks}</span>
            <span>{t.academics.activeSksLabel}</span>
          </div>
          {tab === "courses" && (
            <Button onClick={openCreateCourse}>
              <Plus size={15} /> {t.academics.addCourseBtn}
            </Button>
          )}
        </div>
      </div>

      {/* Tab Switcher */}
      <SegmentedTabs
        value={tab}
        onChange={setTab}
        className="grid grid-cols-3 sm:flex sm:w-fit gap-1"
        options={[
          {
            id: "courses",
            label: t.academics.tabCoursesFull,
            mobileLabel: t.academics.tabCoursesShort,
          },
          {
            id: "attendance",
            label: t.academics.tabAttendanceFull,
            mobileLabel: t.academics.tabAttendanceShort,
            icon: (
              <ShieldAlert
                size={13}
                className={tab === "attendance" ? "text-amber-300" : "text-amber-400"}
              />
            ),
          },
          {
            id: "notes",
            label: t.academics.tabNotesFull,
            mobileLabel: t.academics.tabNotesShort,
            icon: <BookOpen size={13} />,
          },
        ]}
      />

      {/* TAB 1: TACTICAL COURSE DECK */}
      {tab === "courses" && (
        <div key="academics-courses" className="kh-tab-enter space-y-4">
          {!loading && courses.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SegmentedTabs
                value={courseView}
                onChange={setCourseView}
                size="sm"
                className="inline-flex gap-1"
                options={[
                  { id: "cards", label: t.academics.viewCardDeck, icon: <LayoutGrid size={13} /> },
                  { id: "matrix", label: t.academics.viewTimetable, icon: <CalendarDays size={13} /> },
                ]}
              />
              {conflictIds.size > 0 && (
                <Badge color="red">
                  <AlertTriangle size={11} className="mr-1" />
                  {t.academics.conflictCountBadge(conflictIds.size)}
                </Badge>
              )}
            </div>
          )}
          {loading ? (
            <p className="text-sm text-slate-400 py-8 text-center">{t.academics.loadingDeck}</p>
          ) : courses.length === 0 ? (
            <EmptyState
              icon={<GraduationCap size={26} />}
              title={t.academics.emptyCoursesTitle}
              text={t.academics.emptyCoursesDesc}
              action={
                <Button onClick={openCreateCourse}>
                  <Plus size={14} /> {t.academics.registerFirstCourseBtn}
                </Button>
              }
            />
          ) : courseView === "matrix" ? (
            <div className="space-y-3">
              {conflictIds.size > 0 && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-950/25 p-3 text-xs text-rose-100">
                  <AlertTriangle size={16} className="text-rose-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-bold text-rose-300">{t.academics.conflictBannerTitle}</p>
                    <p className="mt-0.5 leading-relaxed text-rose-200/80">
                      {t.academics.conflictBannerDesc(conflictIds.size)}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex w-full min-w-0 gap-3 overflow-x-auto pb-2 snap-x [scrollbar-width:thin] lg:overflow-x-visible">
                {timetableDays.map((day) => {
                  const dayCourses = groupedByDay[day] ?? [];
                  return (
                    <div
                      key={day}
                      className="snap-start shrink-0 w-[82vw] sm:w-64 lg:w-auto lg:flex-1 lg:min-w-0 min-w-0 rounded-xl border border-slate-800 bg-[#0B1120] p-2.5"
                    >
                      <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-1.5">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                          {t.days[day]}
                        </h4>
                        <span className="text-[10px] font-mono tabular-nums text-slate-400">
                          {dayCourses.length}
                        </span>
                      </div>

                      {dayCourses.length === 0 ? (
                        <p className="py-4 text-center text-[11px] text-slate-400">
                          {t.academics.timetableEmptyDay}
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {dayCourses.map((course) => {
                            const conflict = conflictIds.has(course.id);
                            const color = getCourseColor(course.color);
                            const safeElearning = sanitizeUrl(course.elearning_url);
                            const safeWa = sanitizeUrl(course.whatsapp_group_url);
                            return (
                              <div
                                key={course.id}
                                className={`rounded-lg border p-2 ${
                                  conflict
                                    ? "border-rose-500/60 bg-rose-950/30"
                                    : `border-slate-800 border-l-4 ${color.topAccent} bg-[#0F172A]`
                                }`}
                              >
                                <div className="flex items-start justify-between gap-1">
                                  <p className="text-[11px] font-bold leading-snug text-slate-100 break-words">
                                    {course.name}
                                  </p>
                                  <span
                                    className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-bold font-mono tabular-nums ${color.badgeBg} ${color.badgeText} ${color.badgeBorder}`}
                                  >
                                    {course.credits} {t.common.sks}
                                  </span>
                                </div>
                                <p className="mt-0.5 flex items-center gap-1 text-[10px] font-mono tabular-nums text-slate-300">
                                  <Clock size={10} className="text-blue-400 shrink-0" />
                                  {course.start_time?.slice(0, 5) ?? "?"}–
                                  {course.end_time?.slice(0, 5) ?? "?"}
                                </p>
                                {course.room && (
                                  <p className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400">
                                    <MapPin size={10} className="shrink-0" />
                                    <span className="truncate">{course.room}</span>
                                  </p>
                                )}
                                {conflict && (
                                  <span className="mt-1 inline-block rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                                    {t.academics.conflictBadge}
                                  </span>
                                )}
                                <div className="mt-1.5 flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditCourse(course)}
                                    aria-label={t.academics.editCourseTitle}
                                    title={t.academics.editCourseTitle}
                                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer"
                                  >
                                    <Pencil size={12} />
                                  </button>
                                  {safeElearning && (
                                    <a
                                      href={safeElearning}
                                      target="_blank"
                                      rel="noreferrer"
                                      aria-label={t.academics.elearningBtn}
                                      title={t.academics.elearningBtn}
                                      className="rounded p-1 text-blue-400 hover:bg-blue-950/60 transition"
                                    >
                                      <ExternalLink size={12} />
                                    </a>
                                  )}
                                  {safeWa && (
                                    <a
                                      href={safeWa}
                                      target="_blank"
                                      rel="noreferrer"
                                      aria-label={t.academics.waTitle}
                                      title={t.academics.waTitle}
                                      className="rounded p-1 text-emerald-400 hover:bg-emerald-950/60 transition"
                                    >
                                      <MessageCircle size={12} />
                                    </a>
                                  )}
                                  <Link
                                    href="/learning"
                                    aria-label={t.academics.logStudyTitle}
                                    title={t.academics.logStudyTitle}
                                    className="rounded p-1 text-slate-300 hover:bg-slate-800 transition"
                                  >
                                    <BookOpenCheck size={12} />
                                  </Link>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => {
                const dayLabel = course.day_of_week ? t.days[course.day_of_week] : null;
                const color = getCourseColor(course.color);
                const safeElearning = sanitizeUrl(course.elearning_url);
                const safeWa = sanitizeUrl(course.whatsapp_group_url);
                const att = evaluateUadAttendance(course.absent_count, course.total_meetings, lang);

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
                    interactive
                    className={`min-w-0 max-w-full overflow-hidden flex flex-col justify-between border-t-4 ${color.topAccent} ${color.glowRing} transition`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span
                            className={`rounded px-2 py-0.5 text-[11px] font-bold font-mono tabular-nums shrink-0 border ${color.badgeBg} ${color.badgeText} ${color.badgeBorder}`}
                          >
                            {course.credits} {t.common.sks}
                          </span>
                          {course.code && (
                            <span className="text-[11px] font-mono tabular-nums text-slate-400 uppercase tracking-wide truncate">
                              {course.code}
                            </span>
                          )}
                          {course.target_grade && (
                            <span className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-300">
                              {t.academics.targetGradeBadge(course.target_grade)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => openEditCourse(course)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer"
                            title={t.academics.editCourseTitle}
                            aria-label={t.academics.editCourseTitle}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteCourseId(course.id)}
                            className="rounded p-1 text-slate-400 hover:bg-rose-950/40 hover:text-rose-400 transition cursor-pointer"
                            title={t.academics.deleteCourseTitle}
                            aria-label={t.academics.deleteCourseTitle}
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
                          <span className="truncate block min-w-0">
                            {course.lecturer || t.academics.lecturerUnset}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <Calendar size={13} className="text-slate-400 shrink-0" />
                          <span className="shrink-0 text-slate-200 font-medium">
                            {dayLabel || t.academics.scheduleUnset}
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
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] min-w-0">
                          <span className="text-slate-400 truncate">{t.academics.attendanceLabel}</span>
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
                              <BookOpenCheck size={11} className="text-blue-400" /> {t.academics.studyLabel}
                            </span>
                            <span className={`font-mono tabular-nums font-semibold ${studyPct >= 100 ? "text-emerald-400" : "text-slate-200"}`}>
                              {loggedHours} / {targetHours} {t.common.hours} ({studyPct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ease-out ${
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
                        {safeElearning && (
                          <a
                            href={safeElearning}
                            target="_blank"
                            rel="noreferrer"
                            className="flex-1 rounded-md bg-blue-950/60 border border-blue-500/30 px-2.5 py-1.5 text-center text-xs font-semibold text-blue-300 hover:bg-blue-900/60 transition inline-flex items-center justify-center gap-1 min-w-0 truncate"
                          >
                            <ExternalLink size={12} className="shrink-0" /> <span className="truncate">{t.academics.elearningBtn}</span>
                          </a>
                        )}
                        {safeWa && (
                          <a
                            href={safeWa}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-md bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-1.5 text-center text-xs font-semibold text-emerald-300 hover:bg-emerald-900/60 transition inline-flex items-center justify-center gap-1 shrink-0"
                            title={t.academics.waTitle}
                          >
                            <MessageCircle size={13} /> <span className="hidden sm:inline">WA</span>
                          </a>
                        )}
                        <Link
                          href="/learning"
                          className={`rounded-md bg-slate-800/90 border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition inline-flex items-center justify-center gap-1 ${
                            !safeElearning && !safeWa ? "flex-1" : "shrink-0"
                          }`}
                          title={t.academics.logStudyTitle}
                        >
                          <BookOpenCheck size={13} className="text-blue-400" />
                          {!safeElearning && !safeWa && <span>{t.academics.logStudyTitle}</span>}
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
        <div key="academics-attendance" className="kh-tab-enter space-y-4">
          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="text-amber-400 shrink-0 mt-0.5" size={20} />
              <div>
                <h3 className="text-sm font-bold text-amber-300">
                  {t.academics.attendanceRuleTitle}
                </h3>
                <p className="mt-0.5 text-xs text-amber-200/80 leading-relaxed">
                  {t.academics.attendanceRuleDesc}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => {
              const att = evaluateUadAttendance(c.absent_count, c.total_meetings, lang);
              const badgeColor =
                att.tier === "cekal"
                  ? "red"
                  : att.tier === "limit" || att.tier === "warning"
                  ? "amber"
                  : "emerald";

              return (
                <Card
                  key={c.id}
                  interactive
                  className={`min-w-0 max-w-full overflow-hidden space-y-3 ${
                    att.tier === "cekal" ? "border-rose-500/50 bg-rose-950/15" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-100 truncate">{c.name}</p>
                      <p className="text-[11px] text-slate-400 font-mono tabular-nums truncate">
                        {c.credits} {t.common.sks} · {c.lecturer || t.academics.lecturerUnset}
                      </p>
                    </div>

                    <Badge color={badgeColor} className={att.tier === "cekal" ? "animate-pulse" : ""}>
                      {att.label}
                    </Badge>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1 font-medium font-mono tabular-nums">
                      <span className="text-slate-400">
                        {t.academics.absentSummary(att.absentCount, att.maxAllowedAbsent, att.totalMeetings)}
                      </span>
                      <span className={att.tier === "cekal" ? "text-rose-400 font-bold" : "text-slate-300"}>
                        {t.academics.presentPct(att.attendancePercent)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ease-out ${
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

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-300">
                        {t.academics.meetingDotsLabel}
                      </span>
                      <span className="text-[10px] text-slate-400">{t.academics.meetingDotsHint}</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {Array.from({ length: att.totalMeetings }, (_, i) => i + 1).map((dot) => {
                        const isAbsent = dot <= att.absentCount;
                        const isLimitMarker = dot === att.maxAllowedAbsent;
                        return (
                          <button
                            key={dot}
                            type="button"
                            onClick={() => setAbsentCount(c, dot === att.absentCount ? dot - 1 : dot)}
                            aria-label={`${t.academics.meetingDotsLabel} ${dot}`}
                            title={`${dot}`}
                            className={`h-5 w-5 rounded-full border text-[9px] font-mono tabular-nums transition-transform cursor-pointer hover:scale-125 active:scale-90 ${
                              isAbsent
                                ? "border-rose-500/60 bg-rose-600/85 text-white"
                                : "border-slate-700 bg-slate-800/70 text-slate-400 hover:bg-slate-700"
                            } ${
                              isLimitMarker
                                ? "ring-2 ring-amber-400/80 ring-offset-1 ring-offset-[#0F172A]"
                                : ""
                            }`}
                          >
                            {dot}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-800/80 pt-2 text-xs">
                    <span className="text-slate-400 text-[11px]">{t.academics.quickAbsentCounter}</span>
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
      {tab === "notes" && (
        <div key="academics-notes" className="kh-tab-enter">
          <AcademicNotesTab courses={courses} />
        </div>
      )}

      {/* MODAL ADD / EDIT COURSE */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? t.academics.modalEditTitle : t.academics.modalCreateTitle}
      >
        <form onSubmit={saveCourse} className="max-h-[75vh] space-y-3.5 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Field label={t.academics.fieldCourseName}>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={t.academics.courseNamePlaceholder}
                />
              </Field>
            </div>
            <div>
              <Field label={t.academics.fieldCourseCode}>
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="CS101"
                />
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Field label={t.academics.fieldCredits}>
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
              <Field label={t.academics.fieldTargetGrade}>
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
              <Field label={t.academics.fieldColor}>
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

          <Field label={t.academics.fieldLecturer}>
            <Input
              value={form.lecturer}
              onChange={(e) => setForm({ ...form, lecturer: e.target.value })}
              placeholder={t.academics.lecturerPlaceholder}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Field label={t.academics.fieldDay}>
                <Select
                  value={form.day_of_week}
                  onChange={(e) => setForm({ ...form, day_of_week: e.target.value })}
                >
                  {DAY_IDS.map((dayId) => (
                    <option key={dayId} value={dayId}>
                      {t.days[dayId]}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div>
              <Field label={t.academics.fieldStartTime}>
                <Input
                  type="time"
                  value={form.start_time}
                  onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                />
              </Field>
            </div>
            <div>
              <Field label={t.academics.fieldEndTime}>
                <Input
                  type="time"
                  value={form.end_time}
                  onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                />
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label={t.academics.fieldRoom}>
              <Input
                value={form.room}
                onChange={(e) => setForm({ ...form, room: e.target.value })}
                placeholder={t.academics.roomPlaceholder}
              />
            </Field>
            <Field label={t.academics.fieldTotalMeetings}>
              <Input
                type="number"
                min="1"
                max="32"
                value={form.total_meetings}
                onChange={(e) => setForm({ ...form, total_meetings: e.target.value })}
              />
            </Field>
            <Field label={t.academics.fieldAbsentCount}>
              <Input
                type="number"
                min="0"
                max={Number(form.total_meetings) || 14}
                value={form.absent_count}
                onChange={(e) => setForm({ ...form, absent_count: e.target.value })}
              />
            </Field>
          </div>

          <Field label={t.academics.fieldWeeklyStudyTarget}>
            <Input
              type="number"
              min="0"
              max="40"
              value={form.weekly_study_target_hours}
              onChange={(e) => setForm({ ...form, weekly_study_target_hours: e.target.value })}
            />
          </Field>

          <Field label={t.academics.fieldElearningUrl}>
            <Input
              value={form.elearning_url}
              onChange={(e) => setForm({ ...form, elearning_url: e.target.value })}
              placeholder="https://lms.university.edu/course/view.php?id=..."
            />
          </Field>

          <Field label={t.academics.fieldWaUrl}>
            <Input
              value={form.whatsapp_group_url}
              onChange={(e) => setForm({ ...form, whatsapp_group_url: e.target.value })}
              placeholder="https://chat.whatsapp.com/..."
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit">{t.academics.saveCourseBtn}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteCourseId)}
        onClose={() => setConfirmDeleteCourseId(null)}
        title={t.academics.deleteModalTitle}
        description={t.academics.deleteModalDesc}
        confirmLabel={t.academics.deleteModalBtn}
        onConfirm={async () => {
          if (confirmDeleteCourseId) await removeCourse(confirmDeleteCourseId);
        }}
      />
    </div>
  );
}
