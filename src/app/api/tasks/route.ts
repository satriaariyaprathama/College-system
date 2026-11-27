import { type NextRequest } from "next/server";
import { corsJson, corsOptions, resolveApiContext, verifyCookieMutationOrigin } from "@/lib/api-auth";
import type { Semester } from "@/lib/types";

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

  let rawBody: Record<string, unknown>;
  try {
    rawBody = (await request.json()) as Record<string, unknown>;
  } catch {
    return corsJson({ success: false, error: "Invalid JSON payload." }, 400);
  }

  const payload =
    rawBody.payload && typeof rawBody.payload === "object"
      ? (rawBody.payload as Record<string, unknown>)
      : rawBody;

  const title =
    typeof payload.title === "string"
      ? payload.title.trim().slice(0, 140)
      : typeof payload.name === "string"
      ? payload.name.trim().slice(0, 140)
      : "";

  if (!title) {
    return corsJson({ success: false, error: "Field 'title' is required." }, 400);
  }

  const dueDateRaw =
    typeof payload.dueDate === "string"
      ? payload.dueDate.trim()
      : typeof payload.due_date === "string"
      ? payload.due_date.trim()
      : "";

  let dueDateIso: string | null = null;
  if (dueDateRaw) {
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dueDateRaw)
      ? `${dueDateRaw}T23:59:00+07:00`
      : dueDateRaw;
    const parsed = new Date(normalized);
    if (Number.isNaN(parsed.getTime())) {
      return corsJson({ success: false, error: "Invalid dueDate format." }, 400);
    }
    dueDateIso = parsed.toISOString();
  }

  const courseName =
    typeof payload.courseName === "string"
      ? payload.courseName.trim()
      : typeof payload.course === "string"
      ? payload.course.trim()
      : "";

  const priorityRaw = typeof payload.priority === "string" ? payload.priority.trim().toLowerCase() : "medium";
  const priority = priorityRaw === "high" || priorityRaw === "low" ? priorityRaw : "medium";
  const sourceRaw = typeof payload.source === "string" ? payload.source.trim().toLowerCase() : "elearning";
  const source = sourceRaw === "dosen" || sourceRaw === "personal" ? sourceRaw : "elearning";

  const { supabase, userId } = auth;

  const { data: semestersData } = await supabase
    .from("semesters")
    .select("*")
    .eq("user_id", userId)
    .order("academic_year", { ascending: false })
    .order("semester_number", { ascending: false });

  const semesters = (semestersData as Semester[]) ?? [];
  const activeSemester = semesters.find((s) => s.is_current) ?? semesters[0] ?? null;

  let matchedCourseId: string | null = null;
  if (courseName) {
    const { data: courseRow } = await supabase
      .from("courses")
      .select("id")
      .eq("user_id", userId)
      .ilike("name", `%${courseName}%`)
      .limit(1)
      .maybeSingle();
    matchedCourseId = courseRow?.id ?? null;
  }

  const { data: inserted, error: insertErr } = await supabase
    .from("tasks")
    .insert({
      user_id: userId,
      semester_id: activeSemester?.id ?? null,
      course_id: matchedCourseId,
      title,
      source,
      course: courseName || null,
      due_date: dueDateIso,
      status: "planned",
      priority,
      submission_state: "not_started",
      description:
        typeof payload.description === "string" ? payload.description.trim() || null : null,
    })
    .select("id, title, due_date, priority, status, course")
    .single();

  if (insertErr) {
    return corsJson({ success: false, error: insertErr.message }, 500);
  }

  return corsJson({ success: true, task: inserted }, 201);
}
