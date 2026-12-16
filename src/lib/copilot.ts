import type { Lang } from "./i18n";
import type { Priority, TaskSource } from "./types";

/**
 * Shared, dependency-free contracts for the Global Flight Copilot.
 * Kept free of "@/" path aliases and browser/supabase imports so the pure
 * response normalizer can be unit-tested with `node --test`.
 */

export interface CopilotChatMessage {
  role: "user" | "assistant";
  text: string;
}

export interface CopilotTaskDraftCard {
  type: "task_draft";
  title: string;
  courseId: string | null;
  courseName: string | null;
  source: TaskSource;
  priority: Priority;
  dueDate: string;
  description: string;
}

export interface CopilotScheduleItem {
  courseName: string;
  time: string;
  room: string | null;
  alert?: string;
}

export interface CopilotScheduleBriefCard {
  type: "schedule_brief";
  items: CopilotScheduleItem[];
}

export interface CopilotStudySprintCard {
  type: "study_sprint";
  courseId: string | null;
  courseName: string;
  topic: string;
  durationMinutes: number;
  reason: string;
}

export interface CopilotNoteClarifyCard {
  type: "note_clarify";
  topic: string;
  summary: string;
  actionTip: string;
}

export type AcademicEventDraftType =
  | "Midterm (UTS)"
  | "Final Exam (UAS)"
  | "Course Registration (KRS)"
  | "Tuition Payment"
  | "Holiday"
  | "Administrative"
  | "Other";

export interface CopilotWeeklyPlanDraftCard {
  type: "weekly_plan_draft";
  weekStart: string;
  nextPriorities: string;
  taskOpen: string;
  taskNextDeadline: string;
  learningWhat: string;
}

export interface CopilotMonthlyPlanDraftCard {
  type: "monthly_plan_draft";
  monthStart: string;
  focus: string;
  academicGoals: string;
  projectGoals: string;
  priorities: string;
  notes: string;
}

export interface CopilotSemesterCompassDraftCard {
  type: "semester_compass_draft";
  focus: string;
  academicGoals: string;
  learningGoals: string;
  projectGoals: string;
  priorities: string;
}

export interface CopilotAcademicEventDraftCard {
  type: "academic_event_draft";
  name: string;
  eventType: AcademicEventDraftType;
  startDate: string;
  endDate: string;
  notes: string;
}

export type CopilotActionCard =
  | CopilotTaskDraftCard
  | CopilotScheduleBriefCard
  | CopilotStudySprintCard
  | CopilotNoteClarifyCard
  | CopilotWeeklyPlanDraftCard
  | CopilotMonthlyPlanDraftCard
  | CopilotSemesterCompassDraftCard
  | CopilotAcademicEventDraftCard;

export interface CopilotContextCourse {
  id: string;
  name: string;
  code?: string | null;
  dayOfWeek: number | null;
  startTime: string | null;
  endTime: string | null;
  room: string | null;
  absentCount: number;
  totalMeetings: number;
}

export interface CopilotContext {
  semesterLabel?: string | null;
  program?: string | null;
  university?: string | null;
  courses: CopilotContextCourse[];
  openTasks: Array<{
    title: string;
    courseName: string | null;
    dueDate: string | null;
    priority: Priority;
  }>;
  unclearPoints: Array<{ courseName: string; topic: string | null; text: string }>;
  studyQuota?: { loggedHours: number; targetHours: number };
  projects?: Array<{
    name: string;
    status: string;
    targetDate: string | null;
  }>;
  upcomingEvents?: Array<{
    name: string;
    type: string;
    startDate: string;
    endDate: string | null;
  }>;
  weeklyPlan?: {
    weekStart: string;
    priorities: string | null;
    learningWhat: string | null;
  } | null;
  monthlyPlan?: {
    monthStart: string;
    focus: string | null;
    priorities: string | null;
  } | null;
  semesterCompass?: {
    focus: string | null;
    academicGoals: string | null;
    learningGoals: string | null;
    projectGoals: string | null;
    priorities: string | null;
  } | null;
  todayWib: string;
  currentMondayWib?: string;
  currentMonthStartWib?: string;
}

export interface CopilotTurnResult {
  reply: string;
  cards: CopilotActionCard[];
  followUps: string[];
  model: string;
  provider: "gemini" | "openrouter" | "groq";
}

/** Maximum conversation turns sent to the provider (token budget guard). */
export const COPILOT_HISTORY_LIMIT = 10;

/** Maximum Generative UI action cards returned per Copilot turn. */
export const COPILOT_MAX_CARDS = 6;

const TASK_SOURCES: TaskSource[] = ["elearning", "dosen", "personal"];
const PRIORITIES: Priority[] = ["low", "medium", "high"];
const ACADEMIC_EVENT_TYPES: AcademicEventDraftType[] = [
  "Midterm (UTS)",
  "Final Exam (UAS)",
  "Course Registration (KRS)",
  "Tuition Payment",
  "Holiday",
  "Administrative",
  "Other",
];

function normalizeEventType(raw: unknown): AcademicEventDraftType {
  const value = asText(raw);
  if (!value) return "Other";
  if (ACADEMIC_EVENT_TYPES.includes(value as AcademicEventDraftType)) {
    return value as AcademicEventDraftType;
  }
  const lower = value.toLowerCase();
  if (lower.includes("uts") || lower.includes("midterm")) return "Midterm (UTS)";
  if (lower.includes("uas") || lower.includes("final")) return "Final Exam (UAS)";
  if (lower.includes("krs") || lower.includes("registration")) {
    return "Course Registration (KRS)";
  }
  if (lower.includes("ukt") || lower.includes("pembayaran") || lower.includes("tuition")) {
    return "Tuition Payment";
  }
  if (lower.includes("libur") || lower.includes("holiday")) return "Holiday";
  if (lower.includes("admin")) return "Administrative";
  return "Other";
}

export function clampCopilotHistory(
  messages: CopilotChatMessage[],
  limit: number = COPILOT_HISTORY_LIMIT
): CopilotChatMessage[] {
  return messages
    .filter(
      (m): m is CopilotChatMessage =>
        Boolean(m) &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.text === "string" &&
        m.text.trim().length > 0
    )
    .slice(-limit);
}

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Accepts `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm` (WIB wall-clock) only when the
 * calendar date actually exists. Guards against hallucinated 2026-13-99 fields.
 */
function isValidWibDateTime(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return false;
  }

  if (match[4] !== undefined && (Number(match[4]) > 23 || Number(match[5]) > 59)) {
    return false;
  }
  return true;
}

function isValidDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && isValidWibDateTime(value);
}

function normalizeMonthStart(value: string, fallback?: string): string {
  const clean = value.trim();
  const ym = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(clean);
  if (ym) {
    const candidate = `${ym[1]}-${ym[2]}-01`;
    if (isValidDateKey(candidate)) return candidate;
  }
  return fallback && isValidDateKey(fallback) ? fallback : "";
}

/**
 * Validates and coerces a raw AI JSON payload into typed Generative UI cards.
 * Unknown shapes are dropped instead of rendered, so the drawer never crashes
 * on hallucinated fields. `validCourseIds` prevents forged cross-course FK hits.
 */
export function normalizeCopilotTurn(
  raw: unknown,
  opts: {
    validCourseIds: string[];
    lang: Lang;
    defaultWeekStart?: string;
    defaultMonthStart?: string;
  }
): Pick<CopilotTurnResult, "reply" | "cards" | "followUps"> {
  const isId = opts.lang === "id";
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const validIds = new Set(opts.validCourseIds.filter((id) => typeof id === "string" && id));

  const reply =
    asText(source.reply) ||
    (isId
      ? "Maaf, Copilot belum bisa menyusun jawaban. Coba perjelas pertanyaan Anda."
      : "Sorry, the Copilot could not compose a reply. Please clarify your question.");

  const rawCards = Array.isArray(source.cards) ? source.cards : [];
  const cards: CopilotActionCard[] = [];

  for (const item of rawCards) {
    if (!item || typeof item !== "object") continue;
    const card = item as Record<string, unknown>;
    const type = card.type;

    if (type === "task_draft") {
      const title = asText(card.title);
      if (!title) continue;
      const rawCourseId = asText(card.courseId);
      const dueRaw = asText(card.dueDate);
      const validDue = isValidWibDateTime(dueRaw) ? dueRaw : "";
      cards.push({
        type: "task_draft",
        title: title.slice(0, 160),
        courseId: rawCourseId && validIds.has(rawCourseId) ? rawCourseId : null,
        courseName: asText(card.courseName) || null,
        source: TASK_SOURCES.includes(card.source as TaskSource)
          ? (card.source as TaskSource)
          : "personal",
        priority: PRIORITIES.includes(card.priority as Priority)
          ? (card.priority as Priority)
          : "medium",
        dueDate: validDue,
        description: asText(card.description),
      });
      continue;
    }

    if (type === "schedule_brief") {
      const items = (Array.isArray(card.items) ? card.items : [])
        .slice(0, 6)
        .map((entry) => {
          const row = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
          return {
            courseName: asText(row.courseName),
            time: asText(row.time),
            room: asText(row.room) || null,
            alert: asText(row.alert) || undefined,
          };
        })
        .filter((row) => row.courseName && row.time);
      if (items.length === 0) continue;
      cards.push({ type: "schedule_brief", items });
      continue;
    }

    if (type === "study_sprint") {
      const courseName = asText(card.courseName);
      if (!courseName) continue;
      const rawCourseId = asText(card.courseId);
      const minutes = Math.round(Number(card.durationMinutes));
      cards.push({
        type: "study_sprint",
        courseId: rawCourseId && validIds.has(rawCourseId) ? rawCourseId : null,
        courseName,
        topic: asText(card.topic) || courseName,
        durationMinutes:
          Number.isFinite(minutes) && minutes >= 15 && minutes <= 240 ? minutes : 60,
        reason: asText(card.reason),
      });
      continue;
    }

    if (type === "note_clarify") {
      const topic = asText(card.topic);
      const summary = asText(card.summary);
      if (!topic && !summary) continue;
      cards.push({
        type: "note_clarify",
        topic,
        summary,
        actionTip: asText(card.actionTip),
      });
      continue;
    }

    if (type === "weekly_plan_draft") {
      const nextPriorities = asText(card.nextPriorities).slice(0, 2000);
      const taskOpen = asText(card.taskOpen).slice(0, 2000);
      const taskNextDeadline = asText(card.taskNextDeadline).slice(0, 1000);
      const learningWhat = asText(card.learningWhat).slice(0, 2000);
      if (!nextPriorities && !taskOpen && !learningWhat) continue;
      const rawWeek = asText(card.weekStart);
      const weekStart = isValidDateKey(rawWeek)
        ? rawWeek
        : opts.defaultWeekStart && isValidDateKey(opts.defaultWeekStart)
        ? opts.defaultWeekStart
        : "";
      cards.push({
        type: "weekly_plan_draft",
        weekStart,
        nextPriorities,
        taskOpen,
        taskNextDeadline,
        learningWhat,
      });
      continue;
    }

    if (type === "monthly_plan_draft") {
      const focus = asText(card.focus).slice(0, 500);
      const academicGoals = asText(card.academicGoals).slice(0, 2000);
      const projectGoals = asText(card.projectGoals).slice(0, 2000);
      const priorities = asText(card.priorities).slice(0, 2000);
      const notes = asText(card.notes).slice(0, 2000);
      if (!focus && !academicGoals && !projectGoals && !priorities) continue;
      const monthStart = normalizeMonthStart(asText(card.monthStart), opts.defaultMonthStart);
      cards.push({
        type: "monthly_plan_draft",
        monthStart,
        focus,
        academicGoals,
        projectGoals,
        priorities,
        notes,
      });
      continue;
    }

    if (type === "semester_compass_draft") {
      const focus = asText(card.focus).slice(0, 200);
      const academicGoals = asText(card.academicGoals).slice(0, 2000);
      const learningGoals = asText(card.learningGoals).slice(0, 2000);
      const projectGoals = asText(card.projectGoals).slice(0, 2000);
      const priorities = asText(card.priorities).slice(0, 2000);
      if (!focus && !academicGoals && !learningGoals && !projectGoals && !priorities) {
        continue;
      }
      cards.push({
        type: "semester_compass_draft",
        focus,
        academicGoals,
        learningGoals,
        projectGoals,
        priorities,
      });
      continue;
    }

    if (type === "academic_event_draft") {
      const name = asText(card.name).slice(0, 160);
      const startDate = asText(card.startDate);
      if (!name || !isValidDateKey(startDate)) continue;
      const rawEnd = asText(card.endDate);
      const endDate =
        isValidDateKey(rawEnd) && rawEnd >= startDate ? rawEnd : "";
      cards.push({
        type: "academic_event_draft",
        name,
        eventType: normalizeEventType(card.eventType),
        startDate,
        endDate,
        notes: asText(card.notes).slice(0, 1000),
      });
    }
  }

  const followUps = (Array.isArray(source.followUps) ? source.followUps : [])
    .map((f) => asText(f))
    .filter((f) => f.length > 0)
    .slice(0, 3);

  return { reply, cards: cards.slice(0, COPILOT_MAX_CARDS), followUps };
}
