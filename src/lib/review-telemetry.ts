/**
 * Pure, dependency-free review telemetry helpers.
 *
 * Kept free of `@/` and browser imports so `node --test` can execute them
 * directly. Every period calculation and WIB conversion is deterministic
 * calendar arithmetic; no data is invented when the period is empty.
 */
import type { Lang } from "./i18n";

export type TelemetryGranularity = "week" | "month";

export interface PeriodBounds {
  start: string;
  end: string;
}

export interface TelemetryTask {
  title: string;
  status: string;
  completed_at: string | null;
  due_date: string | null;
  course?: string | null;
}

export interface TelemetryStudySession {
  study_date: string;
  duration_minutes: number;
  topic_covered: string;
}

export interface TelemetryProjectUpdate {
  update_date: string;
  content: string;
  projectName?: string;
}

export interface TelemetryUnclearNote {
  course: string;
  topic: string | null;
  unclear_points: string | null;
  note_date: string | null;
}

export interface SynthesizeReviewInput {
  tasks: TelemetryTask[];
  studySessions: TelemetryStudySession[];
  projectUpdates: TelemetryProjectUpdate[];
  unclearNotes: TelemetryUnclearNote[];
  periodStart: string;
  periodEnd: string;
  lang: Lang;
}

export interface ReviewDraft {
  doneSummary: string;
  learningSummary: string;
  projectSummary: string;
  unclearSummary: string;
  openTasksSummary: string;
}

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;
const OPEN_TASK_LIMIT = 6;

const WIB_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function assertDateKey(value: string): [number, number, number] {
  const trimmed = (value ?? "").trim();
  if (!DATE_KEY_RE.test(trimmed)) {
    throw new Error(`Invalid date key: ${value}`);
  }
  const [year, month, day] = trimmed.split("-").map(Number);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw new Error(`Invalid date key: ${value}`);
  }
  return [year, month, day];
}

function toUtcKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function normalizeDateKey(key: string): string {
  const [year, month, day] = assertDateKey(key);
  return toUtcKey(new Date(Date.UTC(year, month - 1, day)));
}

/**
 * Returns inclusive calendar bounds for the period containing `periodStart`.
 * - `week`: Monday..Sunday (ISO week shipped with the selected day).
 * - `month`: first..last calendar day of the selected month.
 */
export function computePeriodBounds(
  granularity: TelemetryGranularity,
  periodStart: string
): PeriodBounds {
  const [year, month, day] = assertDateKey(periodStart);

  if (granularity === "week") {
    const base = new Date(Date.UTC(year, month - 1, day));
    const utcDay = base.getUTCDay();
    const isoDay = utcDay === 0 ? 7 : utcDay;
    const monday = new Date(base.getTime() - (isoDay - 1) * DAY_MS);
    const sunday = new Date(monday.getTime() + 6 * DAY_MS);
    return { start: toUtcKey(monday), end: toUtcKey(sunday) };
  }

  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const lastDay = new Date(Date.UTC(year, month, 0));
  return { start: toUtcKey(firstDay), end: toUtcKey(lastDay) };
}

/**
 * Resolves any date / timestamptz string into its Asia/Jakarta calendar key.
 * Date-only keys are returned untouched; null/invalid input yields null.
 */
export function toWibDateKey(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (DATE_KEY_RE.test(trimmed)) return trimmed;

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;

  const parts = WIB_DATE_FORMATTER.formatToParts(parsed);
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  const year = get("year");
  const month = get("month");
  const day = get("day");
  return year && month && day ? `${year}-${month}-${day}` : null;
}

function isWithin(key: string | null, start: string, end: string): boolean {
  if (!key) return false;
  return key >= start && key <= end;
}

function pick(lang: Lang, id: string, en: string): string {
  return lang === "id" ? id : en;
}

function formatDuration(minutes: number, lang: Lang): string {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (lang === "id") {
    if (hours > 0 && rest > 0) return `${hours} jam ${rest} menit`;
    if (hours > 0) return `${hours} jam`;
    return `${rest} menit`;
  }
  if (hours > 0 && rest > 0) return `${hours}h ${rest}m`;
  if (hours > 0) return `${hours}h`;
  return `${rest}m`;
}

function describeTask(task: TelemetryTask): string {
  const course = (task.course ?? "").trim();
  return course ? `${task.title} (${course})` : task.title;
}

function sortByDateAsc(
  a: { date: string },
  b: { date: string }
): number {
  return a.date.localeCompare(b.date);
}

/**
 * Synthesizes a review draft from real telemetry inside `[periodStart..periodEnd]`.
 * Sections with no underlying records return an empty string instead of a
 * fabricated placeholder, so callers can decide whether to prompt the user.
 */
export function synthesizeReviewDraft(input: SynthesizeReviewInput): ReviewDraft {
  const { lang, periodStart, periodEnd } = input;
  const normalizedStart = normalizeDateKey(periodStart);
  const normalizedEnd = normalizeDateKey(periodEnd);
  if (normalizedStart > normalizedEnd) {
    throw new Error(`Invalid period: ${periodStart}..${periodEnd}`);
  }

  const completedTasks = input.tasks
    .map((task) => ({
      task,
      key: task.status === "done" ? toWibDateKey(task.completed_at) : null,
    }))
    .filter((entry) => isWithin(entry.key, normalizedStart, normalizedEnd))
    .map((entry) => entry.task);

  const periodSessions = input.studySessions
    .map((session) => ({ session, key: toWibDateKey(session.study_date) }))
    .filter((entry) => isWithin(entry.key, normalizedStart, normalizedEnd))
    .map((entry) => entry.session);

  const totalMinutes = periodSessions.reduce(
    (sum, session) => sum + (Number.isFinite(session.duration_minutes) ? session.duration_minutes : 0),
    0
  );

  const studyTopics = Array.from(
    new Set(
      periodSessions
        .map((session) => (session.topic_covered ?? "").trim())
        .filter((topic) => topic.length > 0)
    )
  );

  const doneSummary = (() => {
    if (completedTasks.length === 0 && periodSessions.length === 0) return "";
    const lines: string[] = [];
    if (completedTasks.length > 0) {
      lines.push(
        pick(
          lang,
          `Tugas selesai (${completedTasks.length}):`,
          `Completed tasks (${completedTasks.length}):`
        )
      );
      completedTasks.forEach((task) => lines.push(`- ${describeTask(task)}`));
    }
    if (totalMinutes > 0) {
      lines.push(
        pick(
          lang,
          `Total belajar mandiri: ${totalMinutes} menit (${formatDuration(totalMinutes, lang)})`,
          `Self-study total: ${totalMinutes} minutes (${formatDuration(totalMinutes, lang)})`
        )
      );
    }
    return lines.join("\n");
  })();

  const learningSummary = (() => {
    if (studyTopics.length === 0) return "";
    return pick(
      lang,
      `Topik belajar mandiri: ${studyTopics.join("; ")}`,
      `Self-study topics: ${studyTopics.join("; ")}`
    );
  })();

  const periodUpdates = input.projectUpdates
    .map((update) => ({ update, key: toWibDateKey(update.update_date) }))
    .filter((entry) => isWithin(entry.key, normalizedStart, normalizedEnd))
    .map((entry) => ({ ...entry.update, date: entry.key as string }))
    .sort(sortByDateAsc);

  const projectSummary = (() => {
    if (periodUpdates.length === 0) return "";
    return periodUpdates
      .map((update) => {
        const name = (update.projectName ?? "").trim();
        const prefix = name ? `[${name}] ` : "";
        return `- ${update.date}: ${prefix}${update.content}`;
      })
      .join("\n");
  })();

  const periodNotes = input.unclearNotes
    .map((note) => ({ note, key: toWibDateKey(note.note_date) }))
    .filter((entry) => isWithin(entry.key, normalizedStart, normalizedEnd))
    .map((entry) => entry.note)
    .filter((note) => (note.unclear_points ?? "").trim().length > 0);

  const unclearSummary = (() => {
    if (periodNotes.length === 0) return "";
    return periodNotes
      .map((note) => {
        const course = (note.course ?? "").trim();
        const topic = (note.topic ?? "").trim();
        const label = [course, topic].filter((part) => part.length > 0).join(" — ");
        const prefix = label ? `[${label}] ` : "";
        return `- ${prefix}${(note.unclear_points ?? "").trim()}`;
      })
      .join("\n");
  })();

  const openTasks = input.tasks
    .filter((task) => task.status !== "done")
    .map((task) => ({ task, dueKey: toWibDateKey(task.due_date) }))
    .sort((a, b) => {
      if (a.dueKey && b.dueKey) return a.dueKey.localeCompare(b.dueKey);
      if (a.dueKey) return -1;
      if (b.dueKey) return 1;
      return 0;
    });

  const openTasksSummary = (() => {
    if (openTasks.length === 0) return "";
    const shown = openTasks.slice(0, OPEN_TASK_LIMIT);
    const lines = [
      pick(
        lang,
        `Tugas aktif (${openTasks.length}):`,
        `Open tasks (${openTasks.length}):`
      ),
    ];
    shown.forEach(({ task, dueKey }) => {
      const suffix = dueKey
        ? pick(lang, ` — tenggat ${dueKey}`, ` — due ${dueKey}`)
        : "";
      lines.push(`- ${describeTask(task)}${suffix}`);
    });
    if (openTasks.length > shown.length) {
      lines.push(pick(lang, "- …", "- …"));
    }
    return lines.join("\n");
  })();

  return {
    doneSummary,
    learningSummary,
    projectSummary,
    unclearSummary,
    openTasksSummary,
  };
}
