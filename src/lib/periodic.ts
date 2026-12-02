/**
 * College periodic data contract helpers (Wave 3 Unit 2).
 *
 * This module is intentionally pure: it performs no database access and reads
 * no ambient clock. Callers pass `as_of` and the already-fetched source rows.
 * The HTTP route is responsible for auth, queries, and response headers.
 */

export const PERIODIC_CONTRACT = "nexus.periodic";
export const PERIODIC_VERSION = "1.0";
export const PERIODIC_SATELLITE = "college";
export const PERIODIC_TIMEZONE = "Asia/Jakarta";
export const PERIODIC_CACHE_CONTROL = "no-store";
export const AS_OF_MAX_PAST_SECONDS = 900;
export const AS_OF_MAX_FUTURE_SECONDS = 60;

export type Granularity = "week" | "month";
export type WireAuthMode = "link_token" | "ecosystem_key" | "bearer_jwt";
export type NativeStatus = "upcoming" | "in_progress" | "complete" | null;
export type WarningScope = "period" | "plan" | "actual" | "review";
export type SectionState =
  | "value"
  | "no_data"
  | "unspecified"
  | "idle"
  | "not_wired"
  | "fetch_failure"
  | "not_linked";
export type CoverageKind =
  | "native_period_presence"
  | "day_presence"
  | "record_presence"
  | "target_progress"
  | "none";

export interface Timestamps {
  created_at: string | null;
  updated_at: string | null;
  precision: "created_only";
}

export interface AbsentPeriod {
  start: string;
  end: string;
  label: string;
  reason: string;
}

export interface Coverage {
  kind: CoverageKind;
  expected: number | null;
  observed: number | null;
  in_progress: number | null;
  upcoming: number | null;
  ratio: number | null;
  complete: boolean | null;
  absent_periods: AbsentPeriod[];
  note: string | null;
}

export interface ItemNative {
  kind: string;
  start: string | null;
  end: string | null;
  label: string | null;
  label_context: string | null;
}

export interface PeriodicItem {
  key: string;
  label: string;
  state: SectionState;
  reason: string | null;
  source: "manual" | "automatic" | "derived" | "mixed" | null;
  scope: "period" | "context";
  value: number | null;
  text: string | null;
  unit: string | null;
  native: ItemNative | null;
  timestamps: Timestamps | null;
  meta: Record<string, unknown>;
}

export interface PeriodicSection {
  state: SectionState;
  reason: string | null;
  source: "manual" | "automatic" | "derived" | "mixed" | null;
  scope: "period" | "context";
  items: PeriodicItem[];
  coverage: Coverage;
  coverage_groups: [];
  timestamps: Timestamps | null;
  note: string | null;
}

export interface PeriodicWarning {
  code: string;
  message: string;
  scope: WarningScope;
}

export interface PeriodNative {
  kind: "monday_sunday" | "calendar_month";
  start: string;
  end: string;
  status: NativeStatus;
  week_start_day: number | null;
  label: string | null;
  label_context: string | null;
}

export interface ResolvedPeriod {
  granularity: Granularity;
  start: string;
  end: string;
  status: "in_progress" | "complete";
  native: PeriodNative;
  asOfMs: number;
  asOfDate: string;
  exclusiveEndMs: number;
}

export interface PeriodicEnvelope {
  contract: string;
  version: string;
  satellite: string;
  subject: { auth_mode: WireAuthMode; user_ref: "authenticated" };
  as_of: string;
  generated_at: string;
  timezone: string;
  granularity: Granularity;
  period: {
    start: string;
    end: string;
    status: "in_progress" | "complete";
    native: PeriodNative;
  };
  sections: {
    plan: PeriodicSection;
    actual: PeriodicSection;
    review: PeriodicSection;
  };
  warnings: PeriodicWarning[];
}

export interface ParsedAsOf {
  ok: true;
  value: string;
  ms: number;
  dateKey: string;
}

export type ParseAsOfResult = ParsedAsOf | { ok: false; reason: "invalid_as_of" };

export type ResolvePeriodResult =
  | { ok: true; period: ResolvedPeriod }
  | {
      ok: false;
      reason: "granularity_not_supported" | "period_in_future" | "invalid_period_start";
    };

export interface SemesterRow {
  id: string;
  academic_year: string;
  semester_number: number;
  label: string | null;
  is_current: boolean | null;
  start_date: string | null;
  end_date: string | null;
  created_at: string | null;
}

export interface WeeklyReviewRow {
  id: string;
  semester_id: string | null;
  week_start: string;
  academic_done: string | null;
  academic_pending: string | null;
  academic_unclear: string | null;
  task_open: string | null;
  task_next_deadline: string | null;
  learning_what: string | null;
  learning_progress: string | null;
  project_progress: string | null;
  project_blocked: string | null;
  next_priorities: string | null;
  next_improve: string | null;
  created_at: string | null;
}

export interface MonthlyPlanRow {
  id: string;
  semester_id: string | null;
  month_start: string;
  focus: string | null;
  academic_goals: string | null;
  project_goals: string | null;
  priorities: string | null;
  notes: string | null;
  created_at: string | null;
}

export interface MonthlyReviewRow {
  id: string;
  semester_id: string | null;
  month_start: string;
  academic_done: string | null;
  academic_pending: string | null;
  academic_unclear: string | null;
  learning_summary: string | null;
  project_progress: string | null;
  problems: string | null;
  improvements: string | null;
  next_focus: string | null;
  created_at: string | null;
}

export interface SemesterPlanRow {
  id: string;
  semester_id: string;
  focus: string | null;
  academic_goals: string | null;
  project_goals: string | null;
  learning_goals: string | null;
  priorities: string | null;
  notes: string | null;
  created_at: string | null;
}

export interface SemesterReviewRow {
  id: string;
  semester_id: string;
  academic_progress: string | null;
  skill_growth: string | null;
  self_learning: string | null;
  project_summary: string | null;
  portfolio_summary: string | null;
  problems: string | null;
  improvements: string | null;
  next_focus: string | null;
  created_at: string | null;
}

export interface StudySessionRow {
  id: string;
  course_id: string;
  study_date: string;
  duration_minutes: number;
  source: string | null;
  created_at: string | null;
}

export interface CourseRow {
  id: string;
  name: string;
  semester_id: string | null;
  weekly_study_target_hours: number | null;
}

export interface TaskRow {
  id: string;
  title: string;
  due_date: string | null;
  completed_at: string | null;
  status: string;
  semester_id: string | null;
}

export interface CollegePeriodicData {
  semesters: SemesterRow[];
  weeklyRow: WeeklyReviewRow | null;
  monthlyPlan: MonthlyPlanRow | null;
  monthlyReview: MonthlyReviewRow | null;
  semesterPlan: SemesterPlanRow | null;
  semesterReview: SemesterReviewRow | null;
  sessions: StudySessionRow[];
  courses: CourseRow[];
  tasksCompleted: TaskRow[];
  tasksDue: TaskRow[];
}

export type SemesterResolution =
  | { kind: "resolved"; semester: SemesterRow }
  | { kind: "none" }
  | { kind: "ambiguous" };

export interface BuildPeriodicInput {
  granularity: Granularity;
  period: ResolvedPeriod;
  asOf: string;
  authMode: WireAuthMode;
  generatedAt: string;
  data: CollegePeriodicData;
}

const WEEKLY_PLAN_FIELDS = [
  ["next_priorities", "Next Priorities"],
  ["task_open", "Task Open"],
  ["task_next_deadline", "Task Next Deadline"],
  ["learning_what", "Learning What"],
] as const;

const WEEKLY_REVIEW_FIELDS = [
  ["academic_done", "Academic Done"],
  ["academic_pending", "Academic Pending"],
  ["academic_unclear", "Academic Unclear"],
  ["learning_progress", "Learning Progress"],
  ["project_progress", "Project Progress"],
  ["project_blocked", "Project Blocked"],
  ["next_improve", "Next Improve"],
] as const;

const MONTHLY_PLAN_FIELDS = [
  ["focus", "Focus"],
  ["academic_goals", "Academic Goals"],
  ["project_goals", "Project Goals"],
  ["priorities", "Priorities"],
  ["notes", "Notes"],
] as const;

const MONTHLY_REVIEW_FIELDS = [
  ["academic_done", "Academic Done"],
  ["academic_pending", "Academic Pending"],
  ["academic_unclear", "Academic Unclear"],
  ["learning_summary", "Learning Summary"],
  ["project_progress", "Project Progress"],
  ["problems", "Problems"],
  ["improvements", "Improvements"],
  ["next_focus", "Next Focus"],
] as const;

const SEMESTER_PLAN_FIELDS = [
  ["focus", "Focus"],
  ["academic_goals", "Academic Goals"],
  ["project_goals", "Project Goals"],
  ["learning_goals", "Learning Goals"],
  ["priorities", "Priorities"],
  ["notes", "Notes"],
] as const;

const SEMESTER_REVIEW_FIELDS = [
  ["academic_progress", "Academic Progress"],
  ["skill_growth", "Skill Growth"],
  ["self_learning", "Self Learning"],
  ["project_summary", "Project Summary"],
  ["portfolio_summary", "Portfolio Summary"],
  ["problems", "Problems"],
  ["improvements", "Improvements"],
  ["next_focus", "Next Focus"],
] as const;

function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function addDays(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function isoDayOfWeek(dateKey: string): number {
  const [year, month, day] = dateKey.split("-").map(Number);
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return utcDay === 0 ? 7 : utcDay;
}

function mondayOf(dateKey: string): string {
  return addDays(dateKey, -(isoDayOfWeek(dateKey) - 1));
}

function monthStartOf(dateKey: string): string {
  return `${dateKey.slice(0, 7)}-01`;
}

function lastDayOfMonth(dateKey: string): string {
  const [year, month] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

function instantOf(dateKey: string): number {
  return Date.parse(`${dateKey}T00:00:00+07:00`);
}

/**
 * Formats a Date as the contract wire timestamp: YYYY-MM-DDTHH:MM:SS+07:00.
 */
export function formatWibTimestamp(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: PERIODIC_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}+07:00`;
}

/**
 * Builds the College timestamps object. `created_at` is preserved as null when
 * the source row has no value; it is never replaced by as_of or "now".
 */
export function toTimestamps(createdAt: string | null | undefined): Timestamps | null {
  if (createdAt === undefined) return null;
  if (!createdAt) {
    return { created_at: null, updated_at: null, precision: "created_only" };
  }
  const parsed = new Date(createdAt);
  if (Number.isNaN(parsed.getTime())) {
    return { created_at: null, updated_at: null, precision: "created_only" };
  }
  return {
    created_at: formatWibTimestamp(parsed),
    updated_at: null,
    precision: "created_only",
  };
}

export function mapAuthMode(mode: string | null | undefined): WireAuthMode | null {
  switch (mode) {
    case "link_token":
      return "link_token";
    case "ecosystem_key":
      return "ecosystem_key";
    case "jwt":
      return "bearer_jwt";
    default:
      return null;
  }
}

export function isValidTimezone(value: string | null): boolean {
  return value === null || value === "" || value === PERIODIC_TIMEZONE;
}

/**
 * Strictly parses and range-validates `as_of`.
 * Format: YYYY-MM-DDTHH:MM:SS+07:00, no fractional seconds, offset +07:00.
 */
export function parseAsOf(
  raw: string | null | undefined,
  now: Date = new Date(),
): ParseAsOfResult {
  if (!raw) return { ok: false, reason: "invalid_as_of" };
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})\+07:00$/.exec(raw);
  if (!match) return { ok: false, reason: "invalid_as_of" };

  const [, year, month, day, hour, minute, second] = match;
  const monthNumber = Number(month);
  const dayNumber = Number(day);
  const hourNumber = Number(hour);
  const minuteNumber = Number(minute);
  const secondNumber = Number(second);
  if (
    monthNumber < 1 ||
    monthNumber > 12 ||
    dayNumber < 1 ||
    dayNumber > 31 ||
    hourNumber > 23 ||
    minuteNumber > 59 ||
    secondNumber > 59
  ) {
    return { ok: false, reason: "invalid_as_of" };
  }
  const dateKey = `${year}-${month}-${day}`;
  if (!isValidDateKey(dateKey)) return { ok: false, reason: "invalid_as_of" };

  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return { ok: false, reason: "invalid_as_of" };

  const nowMs = now.getTime();
  if (
    ms < nowMs - AS_OF_MAX_PAST_SECONDS * 1000 ||
    ms > nowMs + AS_OF_MAX_FUTURE_SECONDS * 1000
  ) {
    return { ok: false, reason: "invalid_as_of" };
  }

  return { ok: true, value: raw, ms, dateKey };
}

/**
 * Computes the contract native status from a native period and as_of.
 */
export function nativeStatus(
  start: string | null,
  end: string | null,
  asOfMs: number,
): NativeStatus {
  if (!start || !end || !isValidDateKey(start) || !isValidDateKey(end) || start > end) {
    return null;
  }
  if (asOfMs < instantOf(start)) return "upcoming";
  if (asOfMs >= instantOf(addDays(end, 1))) return "complete";
  return "in_progress";
}

/**
 * Resolves the canonical weekly (Monday-Sunday) or monthly (calendar) window.
 * Rejects unsupported granularity, future period starts, and non-canonical
 * period starts.
 */
export function resolvePeriod(input: {
  granularity: string | null;
  periodStart: string | null;
  asOf: ParsedAsOf;
}): ResolvePeriodResult {
  const { granularity, periodStart, asOf } = input;
  if (granularity !== "week" && granularity !== "month") {
    return { ok: false, reason: "granularity_not_supported" };
  }

  let start: string;
  if (periodStart) {
    if (!isValidDateKey(periodStart)) {
      return { ok: false, reason: "invalid_period_start" };
    }
    start = periodStart;
  } else {
    start = granularity === "week" ? mondayOf(asOf.dateKey) : monthStartOf(asOf.dateKey);
  }

  if (start > asOf.dateKey) {
    return { ok: false, reason: "period_in_future" };
  }
  if (granularity === "week" && isoDayOfWeek(start) !== 1) {
    return { ok: false, reason: "invalid_period_start" };
  }
  if (granularity === "month" && start.slice(8, 10) !== "01") {
    return { ok: false, reason: "invalid_period_start" };
  }

  const end = granularity === "week" ? addDays(start, 6) : lastDayOfMonth(start);
  const exclusiveEndMs = instantOf(addDays(end, 1));
  const status: "in_progress" | "complete" =
    asOf.ms >= exclusiveEndMs ? "complete" : "in_progress";
  const native: PeriodNative = {
    kind: granularity === "week" ? "monday_sunday" : "calendar_month",
    start,
    end,
    status,
    week_start_day: granularity === "week" ? 1 : null,
    label: null,
    label_context: null,
  };

  return {
    ok: true,
    period: {
      granularity,
      start,
      end,
      status,
      native,
      asOfMs: asOf.ms,
      asOfDate: asOf.dateKey,
      exclusiveEndMs,
    },
  };
}

export function resolveCurrentSemester(semesters: SemesterRow[]): SemesterResolution {
  const current = semesters.filter((semester) => semester.is_current === true);
  if (current.length === 0) return { kind: "none" };
  if (current.length > 1) return { kind: "ambiguous" };
  return { kind: "resolved", semester: current[0] };
}

export function semesterDatesValid(
  semester: SemesterRow,
): semester is SemesterRow & { start_date: string; end_date: string } {
  return (
    typeof semester.start_date === "string" &&
    typeof semester.end_date === "string" &&
    isValidDateKey(semester.start_date) &&
    isValidDateKey(semester.end_date) &&
    semester.start_date <= semester.end_date
  );
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function appendNote(current: string | null, extra: string | null): string | null {
  if (!extra) return current;
  if (!current) return extra;
  if (current === extra) return current;
  return `${current} ${extra}`;
}

function periodLabel(period: ResolvedPeriod): string {
  return period.granularity === "week"
    ? `Week of ${period.start}`
    : period.start.slice(0, 7);
}

function periodItemNative(granularity: Granularity, period: ResolvedPeriod): ItemNative {
  return {
    kind: granularity === "week" ? "monday_sunday" : "calendar_month",
    start: period.start,
    end: period.end,
    label: null,
    label_context: null,
  };
}

function textItem(args: {
  key: string;
  label: string;
  text: string;
  source: "manual";
  scope: "period" | "context";
  native: ItemNative | null;
  nativeStatus: NativeStatus;
  timestamps: Timestamps | null;
  meta?: Record<string, unknown>;
}): PeriodicItem {
  return {
    key: args.key,
    label: args.label,
    state: "value",
    reason: null,
    source: args.source,
    scope: args.scope,
    value: null,
    text: args.text,
    unit: null,
    native: args.native,
    timestamps: args.timestamps,
    meta: { native_status: args.nativeStatus, ...(args.meta ?? {}) },
  };
}

function numberItem(args: {
  key: string;
  label: string;
  value: number;
  unit: string;
  source: "manual" | "derived";
  scope: "period" | "context";
  native: ItemNative | null;
  nativeStatus: NativeStatus;
  timestamps: Timestamps | null;
  meta?: Record<string, unknown>;
}): PeriodicItem {
  return {
    key: args.key,
    label: args.label,
    state: "value",
    reason: null,
    source: args.source,
    scope: args.scope,
    value: args.value,
    text: null,
    unit: args.unit,
    native: args.native,
    timestamps: args.timestamps,
    meta: { native_status: args.nativeStatus, ...(args.meta ?? {}) },
  };
}

function nativePresenceCoverage(args: {
  expected: number;
  observed: number;
  inProgress: number;
  upcoming: number;
  ratio: number | null;
  complete: boolean | null;
  absent: AbsentPeriod[];
}): Coverage {
  return {
    kind: "native_period_presence",
    expected: args.expected,
    observed: args.observed,
    in_progress: args.inProgress,
    upcoming: args.upcoming,
    ratio: args.ratio,
    complete: args.complete,
    absent_periods: args.absent,
    note: null,
  };
}

function noneCoverage(): Coverage {
  return {
    kind: "none",
    expected: null,
    observed: null,
    in_progress: null,
    upcoming: null,
    ratio: null,
    complete: null,
    absent_periods: [],
    note: null,
  };
}

function computePresence(args: {
  kind: "plan" | "review";
  hasPeriodData: boolean;
  period: ResolvedPeriod;
  current: SemesterResolution;
  rowExists: boolean;
}): {
  state: SectionState;
  reason: string | null;
  coverage: Coverage;
  note: string | null;
} {
  const { kind, hasPeriodData, period, current, rowExists } = args;
  const complete = period.status === "complete";

  if (hasPeriodData) {
    if (complete) {
      return {
        state: "value",
        reason: null,
        coverage: nativePresenceCoverage({
          expected: 1,
          observed: 1,
          inProgress: 0,
          upcoming: 0,
          ratio: 1,
          complete: true,
          absent: [],
        }),
        note: null,
      };
    }
    return {
      state: "value",
      reason: null,
      coverage: nativePresenceCoverage({
        expected: 0,
        observed: 0,
        inProgress: 1,
        upcoming: 0,
        ratio: null,
        complete: null,
        absent: [],
      }),
      note: null,
    };
  }

  if (!complete) {
    return {
      state: "no_data",
      reason: "period_in_progress",
      coverage: nativePresenceCoverage({
        expected: 0,
        observed: 0,
        inProgress: 1,
        upcoming: 0,
        ratio: null,
        complete: null,
        absent: [],
      }),
      note: null,
    };
  }

  if (current.kind === "none") {
    return {
      state: "unspecified",
      reason: "active_semester_not_set",
      coverage: noneCoverage(),
      note: "Semester aktif belum ditetapkan; kelengkapan PLAN/REVIEW tidak dapat dihitung.",
    };
  }
  if (current.kind === "ambiguous") {
    return {
      state: "unspecified",
      reason: "active_semester_ambiguous",
      coverage: noneCoverage(),
      note: "Semester aktif ambigu; kelengkapan PLAN/REVIEW tidak dapat dihitung.",
    };
  }

  const semester = current.semester;
  if (!semesterDatesValid(semester)) {
    return {
      state: "unspecified",
      reason: "semester_dates_unknown",
      coverage: noneCoverage(),
      note: "Rentang semester tidak lengkap; status native dan atribusi tidak dapat diverifikasi.",
    };
  }

  if (period.start < semester.start_date || period.start > semester.end_date) {
    return {
      state: "no_data",
      reason: "outside_active_semester",
      coverage: nativePresenceCoverage({
        expected: 0,
        observed: 0,
        inProgress: 0,
        upcoming: 0,
        ratio: null,
        complete: null,
        absent: [],
      }),
      note: "Periode berada di luar rentang semester aktif.",
    };
  }

  const reason =
    kind === "plan"
      ? "optional_plan_absent"
      : rowExists
        ? "empty_note"
        : "review_not_written";
  return {
    state: "no_data",
    reason,
    coverage: nativePresenceCoverage({
      expected: 1,
      observed: 0,
      inProgress: 0,
      upcoming: 0,
      ratio: 0,
      complete: false,
      absent: [
        {
          start: period.start,
          end: period.end,
          label: periodLabel(period),
          reason,
        },
      ],
    }),
    note: null,
  };
}

function narrativeNote(args: {
  kind: "plan" | "review";
  granularity: Granularity;
  current: SemesterResolution;
  periodRow: Record<string, unknown> | null;
  semesters: SemesterRow[];
}): string | null {
  let note: string | null = null;
  const contextLabel = args.kind === "plan" ? "Compass" : "Semester Review";

  if (args.granularity === "month") {
    if (args.current.kind === "none") {
      note = appendNote(
        note,
        `Semester aktif belum ditetapkan; item context ${contextLabel} tidak dipilih.`,
      );
    } else if (args.current.kind === "ambiguous") {
      note = appendNote(
        note,
        `Semester aktif ambigu; item context ${contextLabel} tidak dipilih.`,
      );
    } else if (!semesterDatesValid(args.current.semester)) {
      note = appendNote(
        note,
        "Rentang semester tidak lengkap; status native dan atribusi tidak dapat diverifikasi.",
      );
    }
  }

  const semesterId =
    typeof args.periodRow?.semester_id === "string" ? args.periodRow.semester_id : null;
  if (semesterId) {
    const semester = args.semesters.find((candidate) => candidate.id === semesterId);
    if (semester && !semesterDatesValid(semester)) {
      note = appendNote(
        note,
        "Tanggal semester sumber tidak lengkap; atribusi tidak dapat diverifikasi.",
      );
    }
  }

  return note;
}

function buildNarrativeSection(args: {
  kind: "plan" | "review";
  granularity: Granularity;
  period: ResolvedPeriod;
  current: SemesterResolution;
  fields: readonly (readonly [string, string])[];
  periodRow: Record<string, unknown> | null;
  rowExists: boolean;
  contextFields?: readonly (readonly [string, string])[];
  contextRow?: Record<string, unknown> | null;
  contextSemester?: SemesterRow | null;
  note: string | null;
}): PeriodicSection {
  const periodNative = periodItemNative(args.granularity, args.period);
  const periodNativeStatus = nativeStatus(
    args.period.start,
    args.period.end,
    args.period.asOfMs,
  );
  const periodItems: PeriodicItem[] = [];

  for (const [field, label] of args.fields) {
    const raw = args.periodRow?.[field];
    if (!isNonEmpty(raw)) continue;
    const meta: Record<string, unknown> = {};
    const semesterId = args.periodRow?.semester_id;
    if (typeof semesterId === "string" && semesterId) meta.semester_id = semesterId;
    periodItems.push(
      textItem({
        key: `${args.kind}_${field}`,
        label,
        text: raw,
        source: "manual",
        scope: "period",
        native: periodNative,
        nativeStatus: periodNativeStatus,
        timestamps: toTimestamps(
          args.periodRow?.created_at as string | null | undefined,
        ),
        meta,
      }),
    );
  }

  const contextItems: PeriodicItem[] = [];
  if (
    args.granularity === "month" &&
    args.contextSemester &&
    args.contextFields &&
    args.contextRow
  ) {
    const semester = args.contextSemester;
    const semesterNative: ItemNative = {
      kind: "semester",
      start: semester.start_date,
      end: semester.end_date,
      label: semester.label,
      label_context: semester.academic_year,
    };
    const semesterNativeStatus = nativeStatus(
      semester.start_date,
      semester.end_date,
      args.period.asOfMs,
    );
    for (const [field, label] of args.contextFields) {
      const raw = args.contextRow[field];
      if (!isNonEmpty(raw)) continue;
      contextItems.push(
        textItem({
          key: `context_${args.kind}_${field}`,
          label,
          text: raw,
          source: "manual",
          scope: "context",
          native: semesterNative,
          nativeStatus: semesterNativeStatus,
          timestamps: toTimestamps(
            args.contextRow.created_at as string | null | undefined,
          ),
          meta: { semester_id: semester.id },
        }),
      );
    }
  }

  const allItems = [...periodItems, ...contextItems];
  const presence = computePresence({
    kind: args.kind,
    hasPeriodData: periodItems.length > 0,
    period: args.period,
    current: args.current,
    rowExists: args.rowExists,
  });

  const state: SectionState = allItems.length > 0 ? "value" : presence.state;
  const reason = allItems.length > 0 ? null : presence.reason;
  const overrideNote =
    allItems.length > 0 && presence.state !== "value"
      ? `Periode ${args.kind === "plan" ? "PLAN" : "REVIEW"} tidak memiliki field terisi; item context tetap ditampilkan.`
      : null;
  const note = appendNote(appendNote(presence.note, args.note), overrideNote);
  const timestamps = args.periodRow
    ? toTimestamps(args.periodRow.created_at as string | null | undefined)
    : args.contextRow
      ? toTimestamps(args.contextRow.created_at as string | null | undefined)
      : null;

  return {
    state,
    reason,
    source: "manual",
    scope: "period",
    items: allItems,
    coverage: presence.coverage,
    coverage_groups: [],
    timestamps,
    note,
  };
}

function buildActualSection(args: {
  period: ResolvedPeriod;
  data: CollegePeriodicData;
}): PeriodicSection {
  const { data } = args;
  const courseById = new Map(data.courses.map((course) => [course.id, course]));
  const totalMinutes = data.sessions.reduce(
    (sum, session) =>
      sum + (Number.isFinite(session.duration_minutes) ? session.duration_minutes : 0),
    0,
  );

  const minutesByCourse = new Map<string, number>();
  const sessionsBySource = new Map<string, number>();
  for (const session of data.sessions) {
    const minutes = Number.isFinite(session.duration_minutes)
      ? session.duration_minutes
      : 0;
    minutesByCourse.set(
      session.course_id,
      (minutesByCourse.get(session.course_id) ?? 0) + minutes,
    );
    const source =
      typeof session.source === "string" && session.source.trim()
        ? session.source.trim()
        : "unknown";
    sessionsBySource.set(source, (sessionsBySource.get(source) ?? 0) + 1);
  }

  const items: PeriodicItem[] = [
    numberItem({
      key: "study_minutes_total",
      label: "Study Minutes Total",
      value: totalMinutes,
      unit: "minute",
      source: "derived",
      scope: "period",
      native: null,
      nativeStatus: null,
      timestamps: null,
    }),
    numberItem({
      key: "study_sessions_count",
      label: "Study Sessions Count",
      value: data.sessions.length,
      unit: "session",
      source: "derived",
      scope: "period",
      native: null,
      nativeStatus: null,
      timestamps: null,
    }),
  ];

  for (const [courseId, minutes] of [...minutesByCourse.entries()].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const course = courseById.get(courseId);
    const meta: Record<string, unknown> = { course_id: courseId };
    if (course?.semester_id) meta.semester_id = course.semester_id;
    items.push(
      numberItem({
        key: `study_minutes_by_course:${courseId}`,
        label: course?.name ?? courseId,
        value: minutes,
        unit: "minute",
        source: "derived",
        scope: "period",
        native: null,
        nativeStatus: null,
        timestamps: null,
        meta,
      }),
    );
  }

  for (const [source, count] of [...sessionsBySource.entries()].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    items.push(
      numberItem({
        key: `study_sessions_by_source:${source}`,
        label: `Study Sessions (${source})`,
        value: count,
        unit: "session",
        source: "derived",
        scope: "period",
        native: null,
        nativeStatus: null,
        timestamps: null,
        meta: { source },
      }),
    );
  }

  items.push(
    numberItem({
      key: "tasks_completed",
      label: "Tasks Completed",
      value: data.tasksCompleted.length,
      unit: "task",
      source: "derived",
      scope: "period",
      native: null,
      nativeStatus: null,
      timestamps: null,
    }),
    numberItem({
      key: "tasks_due",
      label: "Tasks Due",
      value: data.tasksDue.length,
      unit: "task",
      source: "derived",
      scope: "period",
      native: null,
      nativeStatus: null,
      timestamps: null,
    }),
  );

  for (const course of data.courses) {
    if (
      course.weekly_study_target_hours === null ||
      course.weekly_study_target_hours === undefined
    ) {
      continue;
    }
    const meta: Record<string, unknown> = {
      target_scope: "weekly",
      course_id: course.id,
    };
    if (course.semester_id) meta.semester_id = course.semester_id;
    items.push(
      numberItem({
        key: `study_targets_by_course:${course.id}`,
        label: `Weekly Study Target: ${course.name}`,
        value: course.weekly_study_target_hours,
        unit: "hour",
        source: "manual",
        scope: "context",
        native: null,
        nativeStatus: null,
        timestamps: null,
        meta,
      }),
    );
  }

  return {
    state: "value",
    reason: null,
    source: "derived",
    scope: "period",
    items,
    coverage: {
      kind: "record_presence",
      expected: null,
      observed: data.sessions.length,
      in_progress: null,
      upcoming: null,
      ratio: null,
      complete: null,
      absent_periods: [],
      note: null,
    },
    coverage_groups: [],
    timestamps: null,
    note: null,
  };
}

function semesterWarning(
  semesterId: string,
  periodStart: string,
  semesters: SemesterRow[],
  scope: WarningScope,
): PeriodicWarning | null {
  const semester = semesters.find((candidate) => candidate.id === semesterId);
  if (!semester) {
    return {
      code: "semester_attribution_unresolved",
      message: `semester_id "${semesterId}" tidak ditemukan pada tabel semesters.`,
      scope,
    };
  }
  if (!semesterDatesValid(semester)) return null;
  if (periodStart < semester.start_date || periodStart > semester.end_date) {
    return {
      code: "semester_attribution_ambiguous",
      message: `Periode ${periodStart} berada di luar rentang semester "${semesterId}" (${semester.start_date}..${semester.end_date}).`,
      scope,
    };
  }
  return null;
}

/**
 * Builds the complete College periodic envelope from already-fetched rows.
 */
export function buildPeriodicEnvelope(input: BuildPeriodicInput): PeriodicEnvelope {
  const { granularity, period, asOf, authMode, generatedAt, data } = input;
  const current = resolveCurrentSemester(data.semesters);

  const weeklyRow = data.weeklyRow;
  const planRow: Record<string, unknown> | null =
    granularity === "week"
      ? (weeklyRow as unknown as Record<string, unknown> | null)
      : (data.monthlyPlan as unknown as Record<string, unknown> | null);
  const reviewRow: Record<string, unknown> | null =
    granularity === "week"
      ? (weeklyRow as unknown as Record<string, unknown> | null)
      : (data.monthlyReview as unknown as Record<string, unknown> | null);

  const contextSemester =
    granularity === "month" && current.kind === "resolved" ? current.semester : null;
  const semesterPlanRow =
    contextSemester && data.semesterPlan
      ? (data.semesterPlan as unknown as Record<string, unknown>)
      : null;
  const semesterReviewRow =
    contextSemester && data.semesterReview
      ? (data.semesterReview as unknown as Record<string, unknown>)
      : null;

  const plan = buildNarrativeSection({
    kind: "plan",
    granularity,
    period,
    current,
    fields: granularity === "week" ? WEEKLY_PLAN_FIELDS : MONTHLY_PLAN_FIELDS,
    periodRow: planRow,
    rowExists: planRow !== null,
    contextFields: granularity === "month" ? SEMESTER_PLAN_FIELDS : undefined,
    contextRow: semesterPlanRow,
    contextSemester,
    note: narrativeNote({
      kind: "plan",
      granularity,
      current,
      periodRow: planRow,
      semesters: data.semesters,
    }),
  });

  const review = buildNarrativeSection({
    kind: "review",
    granularity,
    period,
    current,
    fields: granularity === "week" ? WEEKLY_REVIEW_FIELDS : MONTHLY_REVIEW_FIELDS,
    periodRow: reviewRow,
    rowExists: reviewRow !== null,
    contextFields: granularity === "month" ? SEMESTER_REVIEW_FIELDS : undefined,
    contextRow: semesterReviewRow,
    contextSemester,
    note: narrativeNote({
      kind: "review",
      granularity,
      current,
      periodRow: reviewRow,
      semesters: data.semesters,
    }),
  });

  const actual = buildActualSection({ period, data });

  const warnings: PeriodicWarning[] = [];
  const planSemesterId =
    typeof planRow?.semester_id === "string" ? planRow.semester_id : null;
  if (planSemesterId) {
    const warning = semesterWarning(
      planSemesterId,
      period.start,
      data.semesters,
      granularity === "week" ? "period" : "plan",
    );
    if (warning) warnings.push(warning);
  }

  const reviewSemesterId =
    typeof reviewRow?.semester_id === "string" ? reviewRow.semester_id : null;
  if (granularity === "month" && reviewSemesterId) {
    const warning = semesterWarning(
      reviewSemesterId,
      period.start,
      data.semesters,
      "review",
    );
    if (warning) warnings.push(warning);
  }

  const hasFutureSession = data.sessions.some(
    (session) => session.study_date > period.asOfDate,
  );
  const hasFutureCompletion = data.tasksCompleted.some((task) => {
    if (!task.completed_at) return false;
    const completedAt = Date.parse(task.completed_at);
    return Number.isFinite(completedAt) && completedAt > period.asOfMs;
  });
  if (hasFutureSession || hasFutureCompletion) {
    warnings.push({
      code: "future_dated_records",
      message:
        "Terdapat record bertanggal setelah as_of di dalam window; record tetap dihitung.",
      scope: "actual",
    });
  }

  return {
    contract: PERIODIC_CONTRACT,
    version: PERIODIC_VERSION,
    satellite: PERIODIC_SATELLITE,
    subject: { auth_mode: authMode, user_ref: "authenticated" },
    as_of: asOf,
    generated_at: generatedAt,
    timezone: PERIODIC_TIMEZONE,
    granularity,
    period: {
      start: period.start,
      end: period.end,
      status: period.status,
      native: period.native,
    },
    sections: { plan, actual, review },
    warnings,
  };
}
