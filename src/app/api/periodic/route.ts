import { type NextRequest, NextResponse } from "next/server";
import { ECOSYSTEM_CORS_HEADERS, corsOptions, resolveApiContext } from "@/lib/api-auth";
import {
  buildPeriodicEnvelope,
  formatWibTimestamp,
  isValidTimezone,
  mapAuthMode,
  parseAsOf,
  PERIODIC_CACHE_CONTROL,
  resolveCurrentSemester,
  resolvePeriod,
  type CollegePeriodicData,
  type CourseRow,
  type MonthlyPlanRow,
  type MonthlyReviewRow,
  type SemesterPlanRow,
  type SemesterReviewRow,
  type SemesterRow,
  type StudySessionRow,
  type TaskRow,
  type WeeklyReviewRow,
} from "@/lib/periodic";

export const dynamic = "force-dynamic";

function periodicJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      ...ECOSYSTEM_CORS_HEADERS,
      "Cache-Control": PERIODIC_CACHE_CONTROL,
    },
  });
}

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(request: NextRequest) {
  const auth = await resolveApiContext(request);
  if (!auth.ok) {
    return periodicJson({ error: auth.error }, auth.status);
  }

  const authMode = mapAuthMode(auth.authMode);
  if (!authMode) {
    return periodicJson({ error: "cookie_auth_not_supported" }, 403);
  }

  const url = new URL(request.url);
  const asOf = parseAsOf(url.searchParams.get("as_of"), new Date());
  if (!asOf.ok) {
    return periodicJson({ error: asOf.reason }, 400);
  }

  if (!isValidTimezone(url.searchParams.get("timezone"))) {
    return periodicJson({ error: "invalid_timezone" }, 400);
  }

  const resolved = resolvePeriod({
    granularity: url.searchParams.get("granularity"),
    periodStart: url.searchParams.get("period_start"),
    asOf,
  });
  if (!resolved.ok) {
    return periodicJson({ error: resolved.reason }, 400);
  }

  const { period } = resolved;
  const { supabase, userId } = auth;
  const windowStart = `${period.start}T00:00:00+07:00`;
  const windowEnd = formatWibTimestamp(new Date(period.exclusiveEndMs));

  const semestersQuery = supabase
    .from("semesters")
    .select(
      "id, academic_year, semester_number, label, is_current, start_date, end_date, created_at",
    )
    .eq("user_id", userId);

  const periodRowQuery =
    period.granularity === "week"
      ? supabase
          .from("weekly_reviews")
          .select("*")
          .eq("user_id", userId)
          .eq("week_start", period.start)
          .maybeSingle()
      : supabase
          .from("monthly_plans")
          .select("*")
          .eq("user_id", userId)
          .eq("month_start", period.start)
          .maybeSingle();

  const sessionsQuery = supabase
    .from("course_study_sessions")
    .select("id, course_id, study_date, duration_minutes, source, created_at")
    .eq("user_id", userId)
    .gte("study_date", period.start)
    .lte("study_date", period.end);

  const coursesQuery = supabase
    .from("courses")
    .select("id, name, semester_id, weekly_study_target_hours")
    .eq("user_id", userId);

  const completedTasksQuery = supabase
    .from("tasks")
    .select("id, title, due_date, completed_at, status, semester_id")
    .eq("user_id", userId)
    .not("completed_at", "is", null)
    .gte("completed_at", windowStart)
    .lt("completed_at", windowEnd);

  const dueTasksQuery = supabase
    .from("tasks")
    .select("id, title, due_date, completed_at, status, semester_id")
    .eq("user_id", userId)
    .not("due_date", "is", null)
    .gte("due_date", windowStart)
    .lt("due_date", windowEnd);

  const [
    semestersResult,
    periodRowResult,
    sessionsResult,
    coursesResult,
    completedResult,
    dueResult,
  ] = await Promise.all([
    semestersQuery,
    periodRowQuery,
    sessionsQuery,
    coursesQuery,
    completedTasksQuery,
    dueTasksQuery,
  ]);

  const queryError =
    semestersResult.error ||
    periodRowResult.error ||
    sessionsResult.error ||
    coursesResult.error ||
    completedResult.error ||
    dueResult.error;
  if (queryError) {
    return periodicJson(
      { error: "query_failed", message: queryError.message },
      500,
    );
  }

  const semesters = (semestersResult.data as SemesterRow[] | null) ?? [];
  const current = resolveCurrentSemester(semesters);

  let monthlyReview: MonthlyReviewRow | null = null;
  if (period.granularity === "month") {
    const { data, error: reviewError } = await supabase
      .from("monthly_reviews")
      .select("*")
      .eq("user_id", userId)
      .eq("month_start", period.start)
      .maybeSingle();
    if (reviewError) {
      return periodicJson(
        { error: "query_failed", message: reviewError.message },
        500,
      );
    }
    monthlyReview = data as MonthlyReviewRow | null;
  }

  let semesterPlan: SemesterPlanRow | null = null;
  let semesterReview: SemesterReviewRow | null = null;
  if (period.granularity === "month" && current.kind === "resolved") {
    const [planResult, reviewResult] = await Promise.all([
      supabase
        .from("semester_plans")
        .select("*")
        .eq("user_id", userId)
        .eq("semester_id", current.semester.id)
        .maybeSingle(),
      supabase
        .from("semester_reviews")
        .select("*")
        .eq("user_id", userId)
        .eq("semester_id", current.semester.id)
        .maybeSingle(),
    ]);
    if (planResult.error || reviewResult.error) {
      return periodicJson(
        {
          error: "query_failed",
          message:
            planResult.error?.message ??
            reviewResult.error?.message ??
            "query failed",
        },
        500,
      );
    }
    semesterPlan = planResult.data as SemesterPlanRow | null;
    semesterReview = reviewResult.data as SemesterReviewRow | null;
  }

  const data: CollegePeriodicData = {
    semesters,
    weeklyRow:
      period.granularity === "week"
        ? (periodRowResult.data as WeeklyReviewRow | null)
        : null,
    monthlyPlan:
      period.granularity === "month"
        ? (periodRowResult.data as MonthlyPlanRow | null)
        : null,
    monthlyReview,
    semesterPlan,
    semesterReview,
    sessions: (sessionsResult.data as StudySessionRow[] | null) ?? [],
    courses: (coursesResult.data as CourseRow[] | null) ?? [],
    tasksCompleted: (completedResult.data as TaskRow[] | null) ?? [],
    tasksDue: (dueResult.data as TaskRow[] | null) ?? [],
  };

  const envelope = buildPeriodicEnvelope({
    granularity: period.granularity,
    period,
    asOf: asOf.value,
    authMode,
    generatedAt: formatWibTimestamp(new Date()),
    data,
  });

  return periodicJson(envelope);
}
