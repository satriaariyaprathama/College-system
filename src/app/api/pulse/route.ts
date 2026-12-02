import { type NextRequest } from "next/server";
import { corsJson, corsOptions, resolveApiContext } from "@/lib/api-auth";
import { getWibMondayKey, getWibSundayKey, parseDeadline } from "@/lib/date";
import { computeAcademicHeuristic, evaluateUadAttendance } from "@/lib/heuristic";
import { countProjectStatuses } from "@/lib/project-status";
import type { Course, CourseStudySession, DpaGuidance, LectureNote, Project, Semester, Task } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(request: NextRequest) {
  const auth = await resolveApiContext(request);
  if (!auth.ok) {
    return corsJson({ success: false, error: auth.error }, auth.status);
  }

  const { supabase, userId } = auth;
  const now = new Date();
  const weekStart = getWibMondayKey(now);
  const weekEnd = getWibSundayKey(now);

  const [{ data: semestersData, error: semErr }, { data: profile }] = await Promise.all([
    supabase
      .from("semesters")
      .select("*")
      .eq("user_id", userId)
      .order("academic_year", { ascending: false })
      .order("semester_number", { ascending: false }),
    supabase
      .from("profiles")
      .select("university, full_name")
      .eq("id", userId)
      .maybeSingle(),
  ]);

  if (semErr) {
    return corsJson({ success: false, error: semErr.message }, 500);
  }

  const semesters = (semestersData as Semester[]) ?? [];
  const activeSemester = semesters.find((s) => s.is_current) ?? semesters[0] ?? null;

  let coursesQuery = supabase.from("courses").select("*").eq("user_id", userId);
  let tasksQuery = supabase.from("tasks").select("*").eq("user_id", userId);
  let notesQuery = supabase.from("lecture_notes").select("id, course_id, course").eq("user_id", userId);
  let dpaQuery = supabase.from("dpa_guidance").select("*").eq("user_id", userId);
  let projectsQuery = supabase.from("projects").select("id, status").eq("user_id", userId);

  if (activeSemester) {
    coursesQuery = coursesQuery.eq("semester_id", activeSemester.id);
    tasksQuery = tasksQuery.eq("semester_id", activeSemester.id);
    notesQuery = notesQuery.eq("semester_id", activeSemester.id);
    dpaQuery = dpaQuery.eq("semester_id", activeSemester.id);
    projectsQuery = projectsQuery.eq("semester_id", activeSemester.id);
  }

  const [
    { data: coursesData, error: coursesErr },
    { data: tasksData, error: tasksErr },
    { data: notesData, error: notesErr },
    { data: dpaData, error: dpaErr },
    { data: projectsData, error: projectsErr },
    { data: studyData, error: studyErr },
  ] = await Promise.all([
    coursesQuery,
    tasksQuery,
    notesQuery,
    dpaQuery,
    projectsQuery,
    supabase
      .from("course_study_sessions")
      .select("course_id, duration_minutes")
      .eq("user_id", userId)
      .gte("study_date", weekStart)
      .lte("study_date", weekEnd),
  ]);

  if (coursesErr || tasksErr || notesErr || dpaErr || projectsErr || studyErr) {
    const errMsg =
      coursesErr?.message ||
      tasksErr?.message ||
      notesErr?.message ||
      dpaErr?.message ||
      projectsErr?.message ||
      studyErr?.message ||
      "Failed to load academic telemetry.";
    return corsJson({ success: false, error: errMsg }, 500);
  }

  const courses = (coursesData as Course[]) ?? [];
  const tasks = (tasksData as Task[]) ?? [];
  const notes = (notesData as LectureNote[]) ?? [];
  const dpaGuidances = (dpaData as DpaGuidance[]) ?? [];
  const projects = (projectsData as Pick<Project, "id" | "status">[]) ?? [];
  const studySessions = (studyData as Pick<CourseStudySession, "course_id" | "duration_minutes">[]) ?? [];

  const heuristic = computeAcademicHeuristic({
    tasks,
    courses,
    notes,
    dpaGuidances,
    targetDate: now,
  });

  const attendanceCekalRisk = courses.filter(
    (c) => evaluateUadAttendance(c.absent_count, c.total_meetings).tier === "cekal"
  ).length;

  const urgentElearningTasksCount = tasks.filter((t) => {
    if (t.status === "done" || t.submission_state === "submitted") return false;
    if (!t.due_date) return t.source === "elearning";
    const diffMs = parseDeadline(t.due_date).getTime() - now.getTime();
    return diffMs <= 48 * 60 * 60 * 1000;
  }).length;

  const activeCourseIds = new Set(courses.map((c) => c.id));
  const totalTargetMinutes = courses.reduce(
    (acc, c) => acc + (c.weekly_study_target_hours ?? 2) * 60,
    0
  );
  const totalLoggedMinutes = studySessions
    .filter((s) => activeCourseIds.has(s.course_id))
    .reduce((acc, s) => acc + (s.duration_minutes || 0), 0);

  const studyFulfillmentPct =
    totalTargetMinutes > 0
      ? Math.min(100, Math.round((totalLoggedMinutes / totalTargetMinutes) * 100))
      : 0;

  const academicStanding =
    heuristic.score >= 85
      ? "HONOR_ROLL"
      : heuristic.score >= 70
      ? "GOOD_STANDING"
      : "AT_RISK";

  const projectCounts = countProjectStatuses(projects);

  return corsJson({
    system: "college-system",
    status: "online",
    timestamp: now.toISOString(),
    student: {
      university: profile?.university || null,
      semester: activeSemester?.semester_number ?? 1,
    },
    vitals: {
      heuristic_score: heuristic.score,
      academic_standing: academicStanding,
      active_sks: heuristic.metrics.totalActiveSks,
      target_graduation_sks: 144,
      attendance_cekal_risk: attendanceCekalRisk,
      urgent_elearning_tasks_count: urgentElearningTasksCount,
      weekly_independent_study_fulfillment: `${studyFulfillmentPct}%`,
      active_projects: projectCounts.active,
      projects_total: projectCounts.total,
      project_status_counts: {
        idea: projectCounts.idea,
        planned: projectCounts.planned,
        in_progress: projectCounts.in_progress,
        completed: projectCounts.completed,
        archived: projectCounts.archived,
      },
    },
  });
}
