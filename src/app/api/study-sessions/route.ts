import { type NextRequest } from "next/server";
import { corsJson, corsOptions, resolveApiContext, verifyCookieMutationOrigin } from "@/lib/api-auth";
import { getWibDateKey, getWibMondayKey, getWibSundayKey, isValidDateKey } from "@/lib/date";
import type { CourseStudySession, StudySessionSource } from "@/lib/types";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return corsOptions();
}

export async function POST(request: NextRequest) {
  const auth = await resolveApiContext(request);
  if (!auth.ok) {
    return corsJson({ success: false, error: auth.error }, auth.status);
  }

  if (auth.authMode === "cookie") {
    const csrfError = verifyCookieMutationOrigin(request);
    if (csrfError) {
      return corsJson({ success: false, error: csrfError }, 403);
    }
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return corsJson({ success: false, error: "Invalid JSON payload." }, 400);
  }

  const courseId = typeof body.course_id === "string" ? body.course_id.trim() : "";
  const topic = typeof body.topic === "string" ? body.topic.trim() : "";
  const notes = typeof body.notes === "string" ? body.notes.trim() || null : null;
  const studyDateRaw = typeof body.study_date === "string" ? body.study_date.trim() : "";
  if (studyDateRaw && !isValidDateKey(studyDateRaw)) {
    return corsJson({ success: false, error: "Invalid 'study_date'. Expected valid YYYY-MM-DD." }, 400);
  }
  const studyDate = studyDateRaw || getWibDateKey();
  const lectureNoteId =
    typeof body.lecture_note_id === "string" && body.lecture_note_id.trim()
      ? body.lecture_note_id.trim()
      : null;
  const isUnclearResolved = Boolean(body.is_unclear_resolved);

  const rawHours = typeof body.hours === "number" ? body.hours : Number(body.hours);
  const rawMinutes =
    typeof body.duration_minutes === "number"
      ? body.duration_minutes
      : Number(body.duration_minutes);

  const durationMinutes =
    Number.isFinite(rawMinutes) && rawMinutes > 0
      ? Math.round(rawMinutes)
      : Number.isFinite(rawHours) && rawHours > 0
      ? Math.round(rawHours * 60)
      : 0;

  if (!courseId || !UUID_REGEX.test(courseId)) {
    return corsJson({ success: false, error: "Field 'course_id' must be a valid UUID." }, 400);
  }
  if (lectureNoteId && !UUID_REGEX.test(lectureNoteId)) {
    return corsJson({ success: false, error: "Field 'lecture_note_id' must be a valid UUID." }, 400);
  }
  if (!topic) {
    return corsJson({ success: false, error: "Field 'topic' is required." }, 400);
  }
  if (durationMinutes <= 0 || durationMinutes > 960) {
    return corsJson(
      { success: false, error: "Duration must be between 1 minute and 16 hours (960 minutes)." },
      400
    );
  }

  const source: StudySessionSource =
    body.source === "manual" ? "manual" : "activity_tracker";

  const { supabase, userId } = auth;

  // Verify course ownership
  const { data: courseRow, error: courseErr } = await supabase
    .from("courses")
    .select("id, name, weekly_study_target_hours")
    .eq("id", courseId)
    .eq("user_id", userId)
    .maybeSingle();

  if (courseErr) {
    return corsJson({ success: false, error: courseErr.message }, 500);
  }
  if (!courseRow) {
    return corsJson({ success: false, error: "Course not found or not owned by user." }, 404);
  }

  // Verify lecture_note ownership (critical when authMode === "ecosystem_key" bypasses RLS)
  if (lectureNoteId) {
    const { data: noteRow, error: noteErr } = await supabase
      .from("lecture_notes")
      .select("id")
      .eq("id", lectureNoteId)
      .eq("user_id", userId)
      .maybeSingle();

    if (noteErr) {
      return corsJson({ success: false, error: noteErr.message }, 500);
    }
    if (!noteRow) {
      return corsJson({ success: false, error: "Lecture note not found or not owned by user." }, 404);
    }
  }

  const { data: inserted, error: insertErr } = await supabase
    .from("course_study_sessions")
    .insert({
      user_id: userId,
      course_id: courseId,
      lecture_note_id: lectureNoteId,
      study_date: studyDate,
      duration_minutes: durationMinutes,
      topic_covered: topic,
      notes,
      is_unclear_resolved: isUnclearResolved,
      source,
    })
    .select()
    .single();

  if (insertErr) {
    return corsJson({ success: false, error: insertErr.message }, 500);
  }

  const weekStart = getWibMondayKey();
  const weekEnd = getWibSundayKey();

  const { data: weekRows } = await supabase
    .from("course_study_sessions")
    .select("duration_minutes")
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .gte("study_date", weekStart)
    .lte("study_date", weekEnd);

  const totalWeekMinutes = ((weekRows as Pick<CourseStudySession, "duration_minutes">[]) ?? []).reduce(
    (acc, r) => acc + (r.duration_minutes || 0),
    0
  );

  return corsJson(
    {
      success: true,
      session: inserted,
      course_name: courseRow.name,
      weekly_target_hours: courseRow.weekly_study_target_hours ?? 2,
      logged_this_week_hours: Math.round((totalWeekMinutes / 60) * 100) / 100,
    },
    201
  );
}
