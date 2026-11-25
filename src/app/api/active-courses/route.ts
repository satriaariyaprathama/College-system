import { type NextRequest } from "next/server";
import { corsJson, corsOptions, resolveApiContext } from "@/lib/api-auth";
import { getWibMondayKey, getWibSundayKey } from "@/lib/date";
import type { Course, CourseStudySession, Semester } from "@/lib/types";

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
  const requestedSemesterId = request.nextUrl.searchParams.get("semester_id");

  const { data: semestersData, error: semErr } = await supabase
    .from("semesters")
    .select("*")
    .eq("user_id", userId)
    .order("academic_year", { ascending: false })
    .order("semester_number", { ascending: false });

  if (semErr) {
    return corsJson({ success: false, error: semErr.message }, 500);
  }

  const semesters = (semestersData as Semester[]) ?? [];
  const activeSemester =
    (requestedSemesterId ? semesters.find((s) => s.id === requestedSemesterId) : undefined) ??
    semesters.find((s) => s.is_current) ??
    semesters[0] ??
    null;

  let coursesQuery = supabase
    .from("courses")
    .select("*")
    .eq("user_id", userId)
    .order("day_of_week", { ascending: true, nullsFirst: false })
    .order("start_time", { ascending: true, nullsFirst: false });

  if (activeSemester) {
    coursesQuery = coursesQuery.eq("semester_id", activeSemester.id);
  }

  const weekStart = getWibMondayKey();
  const weekEnd = getWibSundayKey();

  const [
    { data: coursesData, error: coursesErr },
    { data: sessionsData, error: sessionsErr },
  ] = await Promise.all([
    coursesQuery,
    supabase
      .from("course_study_sessions")
      .select("course_id, duration_minutes, study_date")
      .eq("user_id", userId)
      .gte("study_date", weekStart)
      .lte("study_date", weekEnd),
  ]);

  if (coursesErr) {
    return corsJson({ success: false, error: coursesErr.message }, 500);
  }
  if (sessionsErr) {
    return corsJson({ success: false, error: sessionsErr.message }, 500);
  }

  const minutesByCourse = new Map<string, number>();
  for (const s of (sessionsData as Pick<CourseStudySession, "course_id" | "duration_minutes">[]) ?? []) {
    minutesByCourse.set(s.course_id, (minutesByCourse.get(s.course_id) ?? 0) + (s.duration_minutes || 0));
  }

  const courses = ((coursesData as Course[]) ?? []).map((c) => {
    const mins = minutesByCourse.get(c.id) ?? 0;
    const loggedHours = Math.round((mins / 60) * 100) / 100;
    return {
      id: c.id,
      name: c.name,
      code: c.code,
      credits: c.credits,
      color: c.color,
      weekly_target_hours: c.weekly_study_target_hours ?? 2,
      logged_this_week_hours: loggedHours,
    };
  });

  return corsJson({
    success: true,
    semester: activeSemester
      ? {
          id: activeSemester.id,
          academic_year: activeSemester.academic_year,
          semester_number: activeSemester.semester_number,
          label: activeSemester.label,
        }
      : null,
    week_range: { start: weekStart, end: weekEnd },
    courses,
  });
}
