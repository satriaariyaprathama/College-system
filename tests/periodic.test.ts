import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  buildPeriodicEnvelope,
  isValidTimezone,
  mapAuthMode,
  nativeStatus,
  parseAsOf,
  PERIODIC_CACHE_CONTROL,
  resolvePeriod,
  type CollegePeriodicData,
  type CourseRow,
  type MonthlyPlanRow,
  type MonthlyReviewRow,
  type ParsedAsOf,
  type ResolvedPeriod,
  type SemesterPlanRow,
  type SemesterReviewRow,
  type SemesterRow,
  type StudySessionRow,
  type TaskRow,
  type WeeklyReviewRow,
} from "../src/lib/periodic.ts";

const COMPLETE_WEEK_AS_OF = "2026-11-30T10:00:00+07:00";
const IN_PROGRESS_WEEK_AS_OF = "2026-11-29T10:00:00+07:00";
const COMPLETE_MONTH_AS_OF = "2026-12-01T10:00:00+07:00";

function parsed(asOf: string): ParsedAsOf {
  const result = parseAsOf(asOf, new Date(asOf));
  assert.equal(result.ok, true);
  if (!result.ok) throw new Error("invalid as_of in test fixture");
  return result;
}

function periodFor(
  granularity: "week" | "month",
  asOf: string,
  periodStart: string | null = null,
): ResolvedPeriod {
  const result = resolvePeriod({ granularity, periodStart, asOf: parsed(asOf) });
  assert.equal(result.ok, true);
  if (!result.ok) throw new Error(result.reason);
  return result.period;
}

function build(
  granularity: "week" | "month",
  asOf: string,
  data: CollegePeriodicData,
  periodStart: string | null = null,
) {
  const period = periodFor(granularity, asOf, periodStart);
  return buildPeriodicEnvelope({
    granularity,
    period,
    asOf,
    authMode: "link_token",
    generatedAt: "2026-11-30T10:00:02+07:00",
    data,
  });
}

function buildCompleteWeek(data: CollegePeriodicData) {
  return build("week", COMPLETE_WEEK_AS_OF, data, "2026-11-23");
}

function buildInProgressWeek(data: CollegePeriodicData) {
  return build("week", IN_PROGRESS_WEEK_AS_OF, data);
}

function buildCompleteMonth(data: CollegePeriodicData) {
  return build("month", COMPLETE_MONTH_AS_OF, data, "2026-11-01");
}

function semester(overrides: Partial<SemesterRow> = {}): SemesterRow {
  return {
    id: "sem-current",
    academic_year: "2026/2027",
    semester_number: 1,
    label: "Semester 1",
    is_current: false,
    start_date: "2026-08-01",
    end_date: "2026-12-31",
    created_at: "2026-08-01T00:00:00+07:00",
    ...overrides,
  };
}

function weeklyRow(overrides: Partial<WeeklyReviewRow> = {}): WeeklyReviewRow {
  return {
    id: "weekly-1",
    semester_id: "sem-current",
    week_start: "2026-11-23",
    academic_done: null,
    academic_pending: null,
    academic_unclear: null,
    task_open: null,
    task_next_deadline: null,
    learning_what: null,
    learning_progress: null,
    project_progress: null,
    project_blocked: null,
    next_priorities: null,
    next_improve: null,
    created_at: "2026-11-29T10:00:00+07:00",
    ...overrides,
  };
}

function monthlyPlanRow(overrides: Partial<MonthlyPlanRow> = {}): MonthlyPlanRow {
  return {
    id: "monthly-plan-1",
    semester_id: "sem-current",
    month_start: "2026-11-01",
    focus: null,
    academic_goals: null,
    project_goals: null,
    priorities: null,
    notes: null,
    created_at: "2026-11-01T10:00:00+07:00",
    ...overrides,
  };
}

function monthlyReviewRow(
  overrides: Partial<MonthlyReviewRow> = {},
): MonthlyReviewRow {
  return {
    id: "monthly-review-1",
    semester_id: "sem-current",
    month_start: "2026-11-01",
    academic_done: null,
    academic_pending: null,
    academic_unclear: null,
    learning_summary: null,
    project_progress: null,
    problems: null,
    improvements: null,
    next_focus: null,
    created_at: "2026-11-30T10:00:00+07:00",
    ...overrides,
  };
}

function semesterPlanRow(
  overrides: Partial<SemesterPlanRow> = {},
): SemesterPlanRow {
  return {
    id: "semester-plan-1",
    semester_id: "sem-current",
    focus: null,
    academic_goals: null,
    project_goals: null,
    learning_goals: null,
    priorities: null,
    notes: null,
    created_at: "2026-08-01T10:00:00+07:00",
    ...overrides,
  };
}

function semesterReviewRow(
  overrides: Partial<SemesterReviewRow> = {},
): SemesterReviewRow {
  return {
    id: "semester-review-1",
    semester_id: "sem-current",
    academic_progress: null,
    skill_growth: null,
    self_learning: null,
    project_summary: null,
    portfolio_summary: null,
    problems: null,
    improvements: null,
    next_focus: null,
    created_at: "2026-12-01T10:00:00+07:00",
    ...overrides,
  };
}

function course(overrides: Partial<CourseRow> = {}): CourseRow {
  return {
    id: "course-1",
    name: "Course",
    semester_id: null,
    weekly_study_target_hours: 2,
    ...overrides,
  };
}

function task(overrides: Partial<TaskRow> = {}): TaskRow {
  return {
    id: "task-1",
    title: "Task",
    due_date: null,
    completed_at: null,
    status: "inbox",
    semester_id: null,
    ...overrides,
  };
}

function session(overrides: Partial<StudySessionRow> = {}): StudySessionRow {
  return {
    id: "session-1",
    course_id: "course-1",
    study_date: "2026-11-24",
    duration_minutes: 30,
    source: "manual",
    created_at: "2026-11-24T10:00:00+07:00",
    ...overrides,
  };
}

function baseData(
  overrides: Partial<CollegePeriodicData> = {},
): CollegePeriodicData {
  return {
    semesters: [semester({ is_current: true })],
    weeklyRow: null,
    monthlyPlan: null,
    monthlyReview: null,
    semesterPlan: null,
    semesterReview: null,
    sessions: [],
    courses: [],
    tasksCompleted: [],
    tasksDue: [],
    ...overrides,
  };
}

test("weekly window is Monday-Sunday and monthly window is the calendar month", () => {
  const week = periodFor("week", "2026-11-29T10:00:00+07:00");
  assert.equal(week.start, "2026-11-23");
  assert.equal(week.end, "2026-11-29");
  assert.equal(week.status, "in_progress");
  assert.equal(week.native.kind, "monday_sunday");
  assert.equal(week.native.status, "in_progress");
  assert.equal(week.native.week_start_day, 1);

  const month = periodFor("month", "2026-11-29T10:00:00+07:00");
  assert.equal(month.start, "2026-11-01");
  assert.equal(month.end, "2026-11-30");
  assert.equal(month.native.kind, "calendar_month");
  assert.equal(month.native.week_start_day, null);

  const yearBoundaryWeek = periodFor("week", "2026-12-31T10:00:00+07:00");
  assert.equal(yearBoundaryWeek.start, "2026-12-28");
  assert.equal(yearBoundaryWeek.end, "2027-01-03");

  const yearBoundaryMonth = periodFor("month", "2026-12-31T10:00:00+07:00");
  assert.equal(yearBoundaryMonth.start, "2026-12-01");
  assert.equal(yearBoundaryMonth.end, "2026-12-31");
});

test("period status becomes complete at the exclusive end", () => {
  const inProgress = periodFor("week", "2026-11-29T23:59:59+07:00");
  assert.equal(inProgress.status, "in_progress");

  const complete = periodFor("week", "2026-11-30T00:00:00+07:00", "2026-11-23");
  assert.equal(complete.status, "complete");
  assert.equal(complete.native.status, "complete");
});

test("as_of format and range validation is strict", () => {
  const now = new Date("2026-11-29T03:00:00Z"); // 10:00 WIB
  assert.equal(parseAsOf(null, now).ok, false);
  assert.equal(parseAsOf("2026-11-29T10:00:00Z", now).ok, false);
  assert.equal(parseAsOf("2026-11-29T10:00:00+08:00", now).ok, false);
  assert.equal(parseAsOf("2026-11-29T10:00:00.000+07:00", now).ok, false);
  assert.equal(parseAsOf("2026-02-30T10:00:00+07:00", now).ok, false);
  assert.equal(parseAsOf("2026-11-29T09:44:59+07:00", now).ok, false);
  assert.equal(parseAsOf("2026-11-29T10:01:01+07:00", now).ok, false);
  assert.equal(parseAsOf("2026-11-29T09:45:00+07:00", now).ok, true);
  assert.equal(parseAsOf("2026-11-29T10:01:00+07:00", now).ok, true);
});

test("period_start must be canonical and not future", () => {
  const asOf = parsed("2026-11-29T10:00:00+07:00");
  assert.deepEqual(
    resolvePeriod({ granularity: "quarter", periodStart: null, asOf }),
    { ok: false, reason: "granularity_not_supported" },
  );
  assert.deepEqual(
    resolvePeriod({ granularity: "week", periodStart: "2026-11-24", asOf }),
    { ok: false, reason: "invalid_period_start" },
  );
  assert.deepEqual(
    resolvePeriod({ granularity: "month", periodStart: "2026-11-02", asOf }),
    { ok: false, reason: "invalid_period_start" },
  );
  assert.deepEqual(
    resolvePeriod({ granularity: "week", periodStart: "2026-11-30", asOf }),
    { ok: false, reason: "period_in_future" },
  );
  assert.equal(
    resolvePeriod({ granularity: "week", periodStart: "2026-11-23", asOf }).ok,
    true,
  );
});

test("timezone validation only accepts Asia/Jakarta or absence", () => {
  assert.equal(isValidTimezone(null), true);
  assert.equal(isValidTimezone(""), true);
  assert.equal(isValidTimezone("Asia/Jakarta"), true);
  assert.equal(isValidTimezone("UTC"), false);
  assert.equal(isValidTimezone("Asia/Makassar"), false);
});

test("nativeStatus handles incomplete and inverted semester dates", () => {
  assert.equal(nativeStatus(null, "2026-12-31", Date.now()), null);
  assert.equal(nativeStatus("2026-12-31", "2026-01-01", Date.now()), null);
  assert.equal(
    nativeStatus("2026-08-01", "2026-12-31", Date.parse("2026-07-01T00:00:00+07:00")),
    "upcoming",
  );
});

test("weekly PLAN-only row keeps REVIEW independent and records empty_note", () => {
  const envelope = buildCompleteWeek(
    baseData({
      weeklyRow: weeklyRow({ next_priorities: "Finish algorithms" }),
    }),
  );
  assert.equal(envelope.sections.plan.state, "value");
  assert.equal(envelope.sections.plan.items.length, 1);
  assert.equal(envelope.sections.plan.items[0].key, "plan_next_priorities");
  assert.equal(envelope.sections.plan.coverage.kind, "native_period_presence");
  assert.equal(envelope.sections.plan.coverage.expected, 1);
  assert.equal(envelope.sections.plan.coverage.observed, 1);
  assert.equal(envelope.sections.plan.coverage.ratio, 1);
  assert.equal(envelope.sections.plan.coverage.complete, true);

  assert.equal(envelope.sections.review.state, "no_data");
  assert.equal(envelope.sections.review.reason, "empty_note");
  assert.equal(envelope.sections.review.coverage.expected, 1);
  assert.equal(envelope.sections.review.coverage.observed, 0);
  assert.equal(envelope.sections.review.coverage.ratio, 0);
  assert.equal(envelope.sections.review.coverage.complete, false);
  assert.equal(
    envelope.sections.review.coverage.absent_periods[0].reason,
    "empty_note",
  );
});

test("weekly REVIEW-only row keeps PLAN independent and records optional_plan_absent", () => {
  const envelope = buildCompleteWeek(
    baseData({
      weeklyRow: weeklyRow({ academic_done: "Read chapter 4" }),
    }),
  );
  assert.equal(envelope.sections.review.state, "value");
  assert.equal(envelope.sections.review.items[0].key, "review_academic_done");
  assert.equal(envelope.sections.plan.state, "no_data");
  assert.equal(envelope.sections.plan.reason, "optional_plan_absent");
  assert.equal(
    envelope.sections.plan.coverage.absent_periods[0].reason,
    "optional_plan_absent",
  );
});

test("weekly PLAN and REVIEW share one row but are read per field", () => {
  const envelope = buildCompleteWeek(
    baseData({
      weeklyRow: weeklyRow({
        next_priorities: "Priorities",
        learning_what: "What I learned",
        academic_done: "Done",
        project_blocked: "Blocked",
      }),
    }),
  );
  assert.equal(envelope.sections.plan.items.length, 2);
  assert.equal(envelope.sections.review.items.length, 2);
  assert.deepEqual(
    envelope.sections.plan.items.map((item) => item.key),
    ["plan_next_priorities", "plan_learning_what"],
  );
  assert.deepEqual(
    envelope.sections.review.items.map((item) => item.key),
    ["review_academic_done", "review_project_blocked"],
  );
  assert.equal(envelope.sections.plan.coverage.observed, 1);
  assert.equal(envelope.sections.review.coverage.observed, 1);
});

test("complete empty week without a row uses review_not_written and optional_plan_absent", () => {
  const envelope = buildCompleteWeek(baseData());
  assert.equal(envelope.sections.plan.reason, "optional_plan_absent");
  assert.equal(envelope.sections.review.reason, "review_not_written");
  assert.equal(
    envelope.sections.review.coverage.absent_periods[0].reason,
    "review_not_written",
  );
});

test("in-progress empty week is period_in_progress without absent periods", () => {
  const envelope = buildInProgressWeek(baseData());
  for (const section of [envelope.sections.plan, envelope.sections.review]) {
    assert.equal(section.state, "no_data");
    assert.equal(section.reason, "period_in_progress");
    assert.equal(section.coverage.in_progress, 1);
    assert.equal(section.coverage.expected, 0);
    assert.equal(section.coverage.absent_periods.length, 0);
    assert.equal(section.coverage.complete, null);
  }
});

test("monthly PLAN and REVIEW use separate rows and add semester context", () => {
  const envelope = buildCompleteMonth(
    baseData({
      monthlyPlan: monthlyPlanRow({ focus: "Focus", notes: "Notes" }),
      monthlyReview: monthlyReviewRow({
        academic_done: "Done",
        next_focus: "Next",
      }),
      semesterPlan: semesterPlanRow({ focus: "Semester focus" }),
      semesterReview: semesterReviewRow({ academic_progress: "Progress" }),
    }),
  );
  assert.equal(envelope.sections.plan.state, "value");
  assert.equal(envelope.sections.review.state, "value");
  assert.deepEqual(
    envelope.sections.plan.items.map((item) => item.key),
    ["plan_focus", "plan_notes", "context_plan_focus"],
  );
  assert.deepEqual(
    envelope.sections.review.items.map((item) => item.key),
    [
      "review_academic_done",
      "review_next_focus",
      "context_review_academic_progress",
    ],
  );
  const contextItem = envelope.sections.plan.items[2];
  assert.equal(contextItem.scope, "context");
  assert.equal(contextItem.native?.kind, "semester");
  assert.equal(contextItem.meta.semester_id, "sem-current");
  assert.equal(contextItem.meta.native_status, "in_progress");
});

test("monthly review distinguishes review_not_written from empty_note", () => {
  const noRow = buildCompleteMonth(baseData());
  assert.equal(noRow.sections.review.reason, "review_not_written");

  const emptyRow = buildCompleteMonth(
    baseData({ monthlyReview: monthlyReviewRow({}) }),
  );
  assert.equal(emptyRow.sections.review.reason, "empty_note");
});

test("empty PLAN/REVIEW outside the active semester is outside_active_semester with no absent", () => {
  const envelope = buildCompleteWeek(
    baseData({
      semesters: [
        semester({
          id: "sem-current",
          is_current: true,
          start_date: "2027-01-01",
          end_date: "2027-06-30",
        }),
      ],
    }),
  );
  for (const section of [envelope.sections.plan, envelope.sections.review]) {
    assert.equal(section.state, "no_data");
    assert.equal(section.reason, "outside_active_semester");
    assert.equal(section.coverage.expected, 0);
    assert.equal(section.coverage.observed, 0);
    assert.equal(section.coverage.ratio, null);
    assert.equal(section.coverage.complete, null);
    assert.equal(section.coverage.absent_periods.length, 0);
  }
});

test("active semester is resolved only when exactly one is_current row exists", () => {
  const zero = buildCompleteWeek(
    baseData({
      semesters: [
        semester({
          id: "sem-old",
          is_current: false,
          start_date: "2026-01-01",
          end_date: "2026-06-30",
        }),
      ],
    }),
  );
  assert.equal(zero.sections.plan.state, "unspecified");
  assert.equal(zero.sections.plan.reason, "active_semester_not_set");
  assert.equal(zero.sections.plan.coverage.kind, "none");

  const multiple = buildCompleteWeek(
    baseData({
      semesters: [
        semester({ id: "sem-a", is_current: true }),
        semester({ id: "sem-b", is_current: true }),
      ],
    }),
  );
  assert.equal(multiple.sections.plan.state, "unspecified");
  assert.equal(multiple.sections.plan.reason, "active_semester_ambiguous");
  assert.equal(multiple.sections.plan.coverage.kind, "none");
});

test("incomplete semester dates produce semester_dates_unknown, null native status, and a note", () => {
  const envelope = buildCompleteMonth(
    baseData({
      semesters: [
        semester({
          id: "sem-current",
          is_current: true,
          start_date: null,
          end_date: "2026-12-31",
        }),
      ],
      semesterPlan: semesterPlanRow({ focus: "Context" }),
    }),
  );
  assert.equal(envelope.sections.plan.state, "value");
  const contextItem = envelope.sections.plan.items[0];
  assert.equal(contextItem.scope, "context");
  assert.equal(contextItem.native?.kind, "semester");
  assert.equal(contextItem.native?.start, null);
  assert.equal(contextItem.meta.native_status, null);
  assert.match(String(envelope.sections.plan.note), /tidak lengkap/i);
  assert.equal(
    envelope.warnings.some((warning) =>
      warning.code.startsWith("semester_attribution_"),
    ),
    false,
  );
});

test("historical semester attribution is preserved and does not warn", () => {
  const envelope = buildCompleteWeek(
    baseData({
      semesters: [
        semester({
          id: "sem-old",
          is_current: false,
          start_date: "2026-08-01",
          end_date: "2026-12-31",
        }),
        semester({
          id: "sem-current",
          is_current: true,
          start_date: "2027-01-01",
          end_date: "2027-06-30",
        }),
      ],
      weeklyRow: weeklyRow({
        semester_id: "sem-old",
        next_priorities: "Historical",
      }),
    }),
  );
  assert.equal(envelope.sections.plan.state, "value");
  assert.equal(envelope.sections.plan.items[0].meta.semester_id, "sem-old");
  assert.equal(
    envelope.warnings.some((warning) =>
      warning.code.startsWith("semester_attribution_"),
    ),
    false,
  );
});

test("unknown semester_id produces semester_attribution_unresolved with period scope for weekly", () => {
  const envelope = buildCompleteWeek(
    baseData({
      weeklyRow: weeklyRow({
        semester_id: "missing-semester",
        next_priorities: "Historical",
      }),
    }),
  );
  const warning = envelope.warnings.find(
    (candidate) => candidate.code === "semester_attribution_unresolved",
  );
  assert.ok(warning);
  assert.equal(warning?.scope, "period");
});

test("resolved semester with complete dates and out-of-range period produces ambiguous warning", () => {
  const envelope = buildCompleteWeek(
    baseData({
      semesters: [
        semester({
          id: "sem-old",
          is_current: false,
          start_date: "2026-01-01",
          end_date: "2026-06-30",
        }),
        semester({
          id: "sem-current",
          is_current: true,
          start_date: "2026-08-01",
          end_date: "2026-12-31",
        }),
      ],
      weeklyRow: weeklyRow({
        semester_id: "sem-old",
        next_priorities: "Historical",
      }),
    }),
  );
  const warning = envelope.warnings.find(
    (candidate) => candidate.code === "semester_attribution_ambiguous",
  );
  assert.ok(warning);
  assert.equal(warning?.scope, "period");
});

test("incomplete semester dates never produce attribution warnings", () => {
  const envelope = buildCompleteWeek(
    baseData({
      semesters: [
        semester({
          id: "sem-old",
          is_current: false,
          start_date: null,
          end_date: null,
        }),
        semester({
          id: "sem-current",
          is_current: true,
          start_date: "2026-08-01",
          end_date: "2026-12-31",
        }),
      ],
      weeklyRow: weeklyRow({
        semester_id: "sem-old",
        next_priorities: "Historical",
      }),
    }),
  );
  assert.equal(
    envelope.warnings.some((warning) =>
      warning.code.startsWith("semester_attribution_"),
    ),
    false,
  );
});

test("Compass and Semester Review context are monthly-only", () => {
  const weekly = buildCompleteWeek(
    baseData({
      weeklyRow: weeklyRow({ next_priorities: "Weekly" }),
      semesterPlan: semesterPlanRow({ focus: "Semester focus" }),
      semesterReview: semesterReviewRow({ academic_progress: "Progress" }),
    }),
  );
  assert.equal(
    weekly.sections.plan.items.some((item) => item.scope === "context"),
    false,
  );
  assert.equal(
    weekly.sections.review.items.some((item) => item.scope === "context"),
    false,
  );

  const monthly = buildCompleteMonth(
    baseData({
      monthlyPlan: monthlyPlanRow({ focus: "Monthly" }),
      monthlyReview: monthlyReviewRow({ academic_done: "Done" }),
      semesterPlan: semesterPlanRow({ focus: "Semester focus" }),
      semesterReview: semesterReviewRow({ academic_progress: "Progress" }),
    }),
  );
  assert.equal(
    monthly.sections.plan.items.some((item) => item.scope === "context"),
    true,
  );
  assert.equal(
    monthly.sections.review.items.some((item) => item.scope === "context"),
    true,
  );
});

test("context is not selected arbitrarily when active semester is missing or ambiguous", () => {
  const none = buildCompleteMonth(
    baseData({
      semesters: [semester({ id: "sem-old", is_current: false })],
      semesterPlan: semesterPlanRow({ focus: "Should not appear" }),
    }),
  );
  assert.equal(
    none.sections.plan.items.some((item) => item.scope === "context"),
    false,
  );
  assert.equal(none.sections.plan.reason, "active_semester_not_set");

  const ambiguous = buildCompleteMonth(
    baseData({
      semesters: [
        semester({ id: "sem-a", is_current: true }),
        semester({ id: "sem-b", is_current: true }),
      ],
      semesterReview: semesterReviewRow({ academic_progress: "Should not appear" }),
    }),
  );
  assert.equal(
    ambiguous.sections.review.items.some((item) => item.scope === "context"),
    false,
  );
  assert.equal(ambiguous.sections.review.reason, "active_semester_ambiguous");
});

test("study sessions are aggregated without the Study Deck 80-row limit", () => {
  const sessions: StudySessionRow[] = Array.from({ length: 81 }, (_, index) =>
    session({
      id: `session-${index}`,
      course_id: "course-1",
      study_date: "2026-11-24",
      duration_minutes: 30,
      source: index === 0 ? null : "manual",
    }),
  );
  const envelope = buildCompleteWeek(
    baseData({
      sessions,
      courses: [
        course({
          id: "course-1",
          name: "Algorithms",
          weekly_study_target_hours: 2,
        }),
      ],
    }),
  );
  const actual = envelope.sections.actual;
  assert.equal(actual.coverage.kind, "record_presence");
  assert.equal(actual.coverage.observed, 81);
  assert.equal(
    actual.items.find((item) => item.key === "study_minutes_total")?.value,
    2430,
  );
  assert.equal(
    actual.items.find((item) => item.key === "study_sessions_count")?.value,
    81,
  );
  assert.equal(
    actual.items.find(
      (item) => item.key === "study_sessions_by_source:unknown",
    )?.value,
    1,
  );
  assert.equal(
    actual.items.find(
      (item) => item.key === "study_sessions_by_source:manual",
    )?.value,
    80,
  );
});

test("zero study sessions is still value with record_presence observed 0", () => {
  const envelope = buildCompleteMonth(baseData());
  const actual = envelope.sections.actual;
  assert.equal(actual.state, "value");
  assert.equal(actual.coverage.kind, "record_presence");
  assert.equal(actual.coverage.observed, 0);
  assert.equal(actual.coverage.expected, null);
  assert.equal(actual.coverage.ratio, null);
  assert.equal(actual.coverage.complete, null);
  assert.equal(actual.coverage.absent_periods.length, 0);
  assert.equal(
    actual.items.find((item) => item.key === "study_sessions_count")?.value,
    0,
  );
});

test("null created_at is preserved and non-null values are normalized to +07:00", () => {
  const nullRow = buildCompleteWeek(
    baseData({
      weeklyRow: weeklyRow({ next_priorities: "Plan", created_at: null }),
    }),
  );
  const nullItem = nullRow.sections.plan.items[0];
  assert.equal(nullItem.timestamps?.created_at, null);
  assert.equal(nullItem.timestamps?.updated_at, null);
  assert.equal(nullItem.timestamps?.precision, "created_only");

  const utcRow = buildCompleteWeek(
    baseData({
      weeklyRow: weeklyRow({
        next_priorities: "Plan",
        created_at: "2026-11-29T03:00:00+00:00",
      }),
    }),
  );
  assert.equal(
    utcRow.sections.plan.items[0].timestamps?.created_at,
    "2026-11-29T10:00:00+07:00",
  );
});

test("weekly targets remain weekly context and never become monthly targets", () => {
  const sessions: StudySessionRow[] = [
    session({ id: "s1", study_date: "2026-11-03" }),
    session({ id: "s2", study_date: "2026-11-10" }),
    session({ id: "s3", study_date: "2026-11-17" }),
    session({ id: "s4", study_date: "2026-11-24" }),
  ];
  const envelope = buildCompleteMonth(
    baseData({
      sessions,
      courses: [
        course({
          id: "course-1",
          name: "Algorithms",
          weekly_study_target_hours: 2,
        }),
      ],
    }),
  );
  const actual = envelope.sections.actual;
  assert.equal(actual.coverage.kind, "record_presence");
  assert.notEqual(actual.coverage.kind, "target_progress");
  const target = actual.items.find(
    (item) => item.key === "study_targets_by_course:course-1",
  );
  assert.equal(target?.value, 2);
  assert.equal(target?.unit, "hour");
  assert.equal(target?.scope, "context");
  assert.equal(target?.meta.target_scope, "weekly");
  assert.equal(
    actual.items.some((item) => item.meta.target_scope === "monthly"),
    false,
  );
});

test("tasks_due counts every status and future due dates do not trigger warnings", () => {
  const tasksDue: TaskRow[] = [
    task({
      id: "t1",
      status: "done",
      due_date: "2026-11-24T10:00:00+07:00",
    }),
    task({
      id: "t2",
      status: "inbox",
      due_date: "2026-11-28T10:00:00+07:00",
    }),
    task({
      id: "t3",
      status: "planned",
      due_date: "2026-11-29T10:00:00+07:00",
    }),
  ];
  const envelope = buildInProgressWeek(baseData({ tasksDue }));
  const actual = envelope.sections.actual;
  assert.equal(actual.items.find((item) => item.key === "tasks_due")?.value, 3);
  assert.equal(
    envelope.warnings.some(
      (warning) => warning.code === "future_dated_records",
    ),
    false,
  );
});

test("future completion timestamps are counted and warn on actual", () => {
  const tasksCompleted: TaskRow[] = [
    task({
      id: "t1",
      status: "done",
      completed_at: "2026-11-24T10:00:00+07:00",
    }),
    task({
      id: "t2",
      status: "done",
      completed_at: "2026-11-29T11:00:00+07:00",
    }),
  ];
  const envelope = buildInProgressWeek(baseData({ tasksCompleted }));
  const actual = envelope.sections.actual;
  assert.equal(
    actual.items.find((item) => item.key === "tasks_completed")?.value,
    2,
  );
  const warning = envelope.warnings.find(
    (candidate) => candidate.code === "future_dated_records",
  );
  assert.ok(warning);
  assert.equal(warning?.scope, "actual");
});

test("future study_date within the window is counted and warns on actual", () => {
  const envelope = build("week", "2026-11-25T10:00:00+07:00", baseData({
    sessions: [
      session({ id: "s1", study_date: "2026-11-24" }),
      session({ id: "s2", study_date: "2026-11-26" }),
    ],
  }));
  const actual = envelope.sections.actual;
  assert.equal(actual.coverage.observed, 2);
  const warning = envelope.warnings.find(
    (candidate) => candidate.code === "future_dated_records",
  );
  assert.ok(warning);
  assert.equal(warning?.scope, "actual");
});

test("mixed and total aggregates do not carry a single semester_id", () => {
  const envelope = buildCompleteWeek(
    baseData({
      sessions: [
        session({ id: "s1", course_id: "course-1" }),
        session({ id: "s2", course_id: "course-2" }),
      ],
      courses: [
        course({
          id: "course-1",
          name: "A",
          semester_id: "sem-current",
          weekly_study_target_hours: 2,
        }),
        course({
          id: "course-2",
          name: "B",
          semester_id: "sem-current",
          weekly_study_target_hours: 2,
        }),
      ],
    }),
  );
  const actual = envelope.sections.actual;
  for (const key of [
    "study_minutes_total",
    "study_sessions_count",
    "tasks_completed",
    "tasks_due",
  ]) {
    const item = actual.items.find((candidate) => candidate.key === key);
    assert.equal(item?.meta.semester_id, undefined);
  }
  assert.equal(
    actual.items.find((item) => item.key === "study_minutes_by_course:course-1")
      ?.meta.semester_id,
    "sem-current",
  );
});

test("auth modes map to contract values and cookie is rejected", () => {
  assert.equal(mapAuthMode("link_token"), "link_token");
  assert.equal(mapAuthMode("ecosystem_key"), "ecosystem_key");
  assert.equal(mapAuthMode("jwt"), "bearer_jwt");
  assert.equal(mapAuthMode("cookie"), null);
});

test("all warnings use the allowed scope catalog", () => {
  const envelope = build("week", "2026-11-25T10:00:00+07:00", baseData({
    weeklyRow: weeklyRow({
      semester_id: "missing",
      next_priorities: "Plan",
    }),
    sessions: [session({ id: "s1", study_date: "2026-11-26" })],
    tasksCompleted: [
      task({
        id: "t1",
        status: "done",
        completed_at: "2026-11-25T11:00:00+07:00",
      }),
    ],
  }));
  assert.ok(envelope.warnings.length > 0);
  for (const warning of envelope.warnings) {
    assert.ok(["period", "plan", "actual", "review"].includes(warning.scope));
  }
});

test("envelope echoes as_of and keeps the canonical header values", () => {
  const asOf = COMPLETE_WEEK_AS_OF;
  const envelope = buildCompleteWeek(baseData());
  assert.equal(envelope.as_of, asOf);
  assert.equal(envelope.timezone, "Asia/Jakarta");
  assert.equal(envelope.contract, "nexus.periodic");
  assert.equal(envelope.version, "1.0");
  assert.equal(envelope.satellite, "college");
  assert.equal(envelope.subject.user_ref, "authenticated");
  assert.equal(envelope.subject.auth_mode, "link_token");
  assert.equal(PERIODIC_CACHE_CONTROL, "no-store");
});

test("route keeps explicit user scoping and avoids forbidden integrations", () => {
  const routePath = new URL("../src/app/api/periodic/route.ts", import.meta.url);
  const source = readFileSync(routePath, "utf8");
  assert.ok(source.includes('.eq("user_id", userId)'));
  assert.ok(!source.includes('searchParams.get("user_id")'));
  assert.ok(!source.includes("body.user_id"));
  assert.ok(!source.includes(".limit(80)"));
  assert.ok(!source.includes("academic_events"));
  assert.ok(source.includes('"Cache-Control"'));
  assert.ok(source.includes("cookie_auth_not_supported"));
  assert.ok(source.includes('.not("completed_at", "is", null)'));
  assert.ok(source.includes('.gte("completed_at", windowStart)'));
  assert.ok(source.includes('.not("due_date", "is", null)'));
});

test("test hardening: monthly PLAN/REVIEW attribution warnings use plan and review scopes", () => {
  const semesters = [
    semester({ id: "sem-current", is_current: true, start_date: "2026-08-01", end_date: "2026-12-31" }),
    semester({ id: "sem-old", is_current: false, start_date: "2026-01-01", end_date: "2026-06-30" }),
  ];

  const missing = buildCompleteMonth(
    baseData({
      semesters,
      monthlyPlan: monthlyPlanRow({
        id: "plan-row",
        semester_id: "plan-sem-missing",
        focus: "Plan",
      }),
      monthlyReview: monthlyReviewRow({
        id: "review-row",
        semester_id: "review-sem-missing",
        academic_done: "Done",
      }),
    }),
  );
  const missingPlan = missing.warnings.find(
    (warning) =>
      warning.code === "semester_attribution_unresolved" &&
      warning.message.includes("plan-sem-missing"),
  );
  const missingReview = missing.warnings.find(
    (warning) =>
      warning.code === "semester_attribution_unresolved" &&
      warning.message.includes("review-sem-missing"),
  );
  assert.ok(missingPlan);
  assert.equal(missingPlan?.scope, "plan");
  assert.ok(missingReview);
  assert.equal(missingReview?.scope, "review");
  assert.equal(
    missing.warnings.filter(
      (warning) => warning.code === "semester_attribution_unresolved",
    ).length,
    2,
  );

  const ambiguous = buildCompleteMonth(
    baseData({
      semesters,
      monthlyPlan: monthlyPlanRow({ semester_id: "sem-old", focus: "Plan" }),
      monthlyReview: monthlyReviewRow({ semester_id: "sem-old", academic_done: "Done" }),
    }),
  );
  const ambiguousWarnings = ambiguous.warnings.filter(
    (warning) => warning.code === "semester_attribution_ambiguous",
  );
  assert.equal(ambiguousWarnings.length, 2);
  assert.deepEqual(
    ambiguousWarnings.map((warning) => warning.scope).sort(),
    ["plan", "review"],
  );
});

test("test hardening: monthly context-only with complete dates exposes native bounds and status", () => {
  const envelope = buildCompleteMonth(
    baseData({
      monthlyPlan: null,
      monthlyReview: null,
      semesterPlan: semesterPlanRow({
        id: "semester-plan-1",
        semester_id: "sem-current",
        focus: "Semester focus",
      }),
      semesterReview: semesterReviewRow({
        id: "semester-review-1",
        semester_id: "sem-current",
        academic_progress: "Progress",
      }),
    }),
  );

  const planContexts = envelope.sections.plan.items.filter(
    (item) => item.scope === "context",
  );
  const reviewContexts = envelope.sections.review.items.filter(
    (item) => item.scope === "context",
  );

  assert.equal(planContexts.length, 1);
  assert.equal(reviewContexts.length, 1);
  assert.equal(envelope.sections.plan.state, "value");
  assert.equal(envelope.sections.review.state, "value");

  for (const item of [...planContexts, ...reviewContexts]) {
    assert.equal(item.native?.kind, "semester");
    assert.equal(item.native?.start, "2026-08-01");
    assert.equal(item.native?.end, "2026-12-31");
    assert.notEqual(item.meta.native_status, null);
    assert.equal(item.meta.semester_id, "sem-current");
  }
});

test("test hardening: missing or ambiguous active semester sets none coverage on PLAN and REVIEW", () => {
  const none = buildCompleteMonth(
    baseData({
      semesters: [semester({ id: "sem-old", is_current: false })],
    }),
  );
  for (const section of [none.sections.plan, none.sections.review]) {
    assert.equal(section.state, "unspecified");
    assert.equal(section.reason, "active_semester_not_set");
    assert.equal(section.coverage.kind, "none");
    assert.equal(section.coverage.expected, null);
    assert.equal(section.coverage.observed, null);
    assert.equal(section.coverage.in_progress, null);
    assert.equal(section.coverage.upcoming, null);
    assert.equal(section.coverage.ratio, null);
    assert.equal(section.coverage.complete, null);
    assert.deepEqual(section.coverage.absent_periods, []);
  }

  const ambiguous = buildCompleteMonth(
    baseData({
      semesters: [
        semester({ id: "sem-a", is_current: true }),
        semester({ id: "sem-b", is_current: true }),
      ],
    }),
  );
  for (const section of [ambiguous.sections.plan, ambiguous.sections.review]) {
    assert.equal(section.state, "unspecified");
    assert.equal(section.reason, "active_semester_ambiguous");
    assert.equal(section.coverage.kind, "none");
    assert.equal(section.coverage.expected, null);
    assert.equal(section.coverage.observed, null);
    assert.equal(section.coverage.ratio, null);
    assert.equal(section.coverage.complete, null);
    assert.deepEqual(section.coverage.absent_periods, []);
  }
});

test("test hardening: incomplete semester dates produce a tidak lengkap note on both PLAN and REVIEW", () => {
  const incompleteDateVariants: Partial<SemesterRow>[] = [
    { start_date: null, end_date: "2026-12-31" },
    { start_date: "2026-08-01", end_date: null },
  ];

  for (const overrides of incompleteDateVariants) {
    const envelope = buildCompleteMonth(
      baseData({
        semesters: [semester({ id: "sem-current", is_current: true, ...overrides })],
        semesterPlan: semesterPlanRow({
          id: "semester-plan-1",
          semester_id: "sem-current",
          focus: "Semester focus",
        }),
        semesterReview: semesterReviewRow({
          id: "semester-review-1",
          semester_id: "sem-current",
          academic_progress: "Progress",
        }),
      }),
    );

    for (const section of [envelope.sections.plan, envelope.sections.review]) {
      const contextItems = section.items.filter(
        (item) => item.scope === "context",
      );
      assert.ok(contextItems.length > 0);
      for (const item of contextItems) {
        assert.equal(item.native?.kind, "semester");
        assert.equal(item.meta.native_status, null);
      }
      assert.ok(section.note !== null && section.note.length > 0);
      assert.match(section.note, /tidak lengkap/i);
    }
  }
});
