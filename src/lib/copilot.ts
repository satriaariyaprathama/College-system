import type { Lang } from "./i18n";
import type {
  PortfolioStatus,
  Priority,
  ProjectStatus,
  SubmissionState,
  TaskSource,
  TaskStatus,
} from "./types";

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

export interface CopilotProjectDraftCard {
  type: "project_draft";
  name: string;
  category: string;
  description: string;
  status: ProjectStatus;
  portfolioStatus: PortfolioStatus;
  startDate: string;
  targetDate: string;
  relatedCourse: string | null;
  notes: string;
}

export interface CopilotProjectUpdateDraftCard {
  type: "project_update_draft";
  projectId: string | null;
  projectName: string;
  updateDate: string;
  content: string;
}

export interface CopilotCourseDraftCard {
  type: "course_draft";
  name: string;
  code: string;
  credits: number;
  lecturer: string;
  dayOfWeek: number; // 1..7
  startTime: string; // HH:mm or ""
  endTime: string; // HH:mm or ""
  room: string;
  targetGrade: string;
  weeklyStudyTargetHours: number;
}

export interface CopilotLectureNoteDraftCard {
  type: "lecture_note_draft";
  courseId: string | null;
  courseName: string;
  meetingNumber: number | null;
  noteDate: string;
  topic: string;
  keyConcepts: string;
  notes: string;
  unclearPoints: string;
  conclusion: string;
}

export interface CopilotTaskStatusDraftCard {
  type: "task_status_draft";
  taskId: string;
  taskTitle: string;
  status: TaskStatus;
  submissionState: SubmissionState;
}

export interface CopilotWeeklyReviewDraftCard {
  type: "weekly_review_draft";
  weekStart: string;
  academicDone: string;
  academicPending: string;
  academicUnclear: string;
  learningProgress: string;
  projectProgress: string;
  projectBlocked: string;
  nextImprove: string;
}

export interface CopilotMonthlyReviewDraftCard {
  type: "monthly_review_draft";
  monthStart: string;
  academicDone: string;
  academicPending: string;
  academicUnclear: string;
  learningSummary: string;
  projectProgress: string;
  problems: string;
  improvements: string;
  nextFocus: string;
}

export interface CopilotSemesterReviewDraftCard {
  type: "semester_review_draft";
  academicProgress: string;
  skillGrowth: string;
  selfLearning: string;
  projectSummary: string;
  portfolioSummary: string;
  problems: string;
  improvements: string;
  nextFocus: string;
}

export interface CopilotDpaGuidanceDraftCard {
  type: "dpa_guidance_draft";
  meetingNumber: 1 | 2 | 3;
  guidanceDate: string;
  topic: string;
  notes: string;
  isCompleted: boolean;
}

export type CopilotActionCard =
  | CopilotTaskDraftCard
  | CopilotTaskStatusDraftCard
  | CopilotScheduleBriefCard
  | CopilotStudySprintCard
  | CopilotNoteClarifyCard
  | CopilotProjectDraftCard
  | CopilotProjectUpdateDraftCard
  | CopilotCourseDraftCard
  | CopilotLectureNoteDraftCard
  | CopilotWeeklyPlanDraftCard
  | CopilotWeeklyReviewDraftCard
  | CopilotMonthlyPlanDraftCard
  | CopilotMonthlyReviewDraftCard
  | CopilotSemesterCompassDraftCard
  | CopilotSemesterReviewDraftCard
  | CopilotAcademicEventDraftCard
  | CopilotDpaGuidanceDraftCard;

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
    id?: string;
    title: string;
    courseName: string | null;
    dueDate: string | null;
    priority: Priority;
    status?: TaskStatus;
    submissionState?: SubmissionState;
  }>;
  unclearPoints: Array<{ courseName: string; topic: string | null; text: string }>;
  studyQuota?: { loggedHours: number; targetHours: number };
  projects?: Array<{
    id?: string;
    name: string;
    status: string;
    targetDate: string | null;
    relatedCourse?: string | null;
  }>;
  upcomingEvents?: Array<{
    name: string;
    type: string;
    startDate: string;
    endDate: string | null;
  }>;
  dpaGuidance?: Array<{
    meetingNumber: number;
    guidanceDate: string | null;
    topic: string | null;
    isCompleted: boolean;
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
export const COPILOT_MAX_CARDS = 8;

const TASK_SOURCES: TaskSource[] = ["elearning", "dosen", "personal"];
const PRIORITIES: Priority[] = ["low", "medium", "high"];
const TASK_STATUSES: TaskStatus[] = ["inbox", "planned", "in_progress", "review", "done"];
const SUBMISSION_STATES: SubmissionState[] = [
  "not_started",
  "drafting",
  "ready_to_upload",
  "submitted",
];
const PROJECT_STATUSES: ProjectStatus[] = [
  "idea",
  "planned",
  "in_progress",
  "completed",
  "archived",
];
const PORTFOLIO_STATUSES: PortfolioStatus[] = ["no", "maybe", "yes"];
const ACADEMIC_EVENT_TYPES: AcademicEventDraftType[] = [
  "Midterm (UTS)",
  "Final Exam (UAS)",
  "Course Registration (KRS)",
  "Tuition Payment",
  "Holiday",
  "Administrative",
  "Other",
];

function isValidTimeHm(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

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
    validProjectIds?: string[];
    validTaskIds?: string[];
    lang: Lang;
    defaultWeekStart?: string;
    defaultMonthStart?: string;
    defaultToday?: string;
  }
): Pick<CopilotTurnResult, "reply" | "cards" | "followUps"> {
  const isId = opts.lang === "id";
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const validIds = new Set(opts.validCourseIds.filter((id) => typeof id === "string" && id));
  const validProjectIds = new Set(
    (opts.validProjectIds ?? []).filter((id) => typeof id === "string" && id)
  );
  const validTaskIds = new Set(
    (opts.validTaskIds ?? []).filter((id) => typeof id === "string" && id)
  );
  const fallbackToday =
    opts.defaultToday && isValidDateKey(opts.defaultToday) ? opts.defaultToday : "";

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
      continue;
    }

    if (type === "project_draft") {
      const name = asText(card.name).slice(0, 160);
      if (!name) continue;
      const startRaw = asText(card.startDate);
      const targetRaw = asText(card.targetDate);
      cards.push({
        type: "project_draft",
        name,
        category: asText(card.category).slice(0, 80),
        description: asText(card.description).slice(0, 2000),
        status: PROJECT_STATUSES.includes(card.status as ProjectStatus)
          ? (card.status as ProjectStatus)
          : "planned",
        portfolioStatus: PORTFOLIO_STATUSES.includes(card.portfolioStatus as PortfolioStatus)
          ? (card.portfolioStatus as PortfolioStatus)
          : "no",
        startDate: isValidDateKey(startRaw) ? startRaw : fallbackToday,
        targetDate: isValidDateKey(targetRaw) ? targetRaw : "",
        relatedCourse: asText(card.relatedCourse).slice(0, 120) || null,
        notes: asText(card.notes).slice(0, 2000),
      });
      continue;
    }

    if (type === "project_update_draft") {
      const content = asText(card.content).slice(0, 2000);
      if (!content) continue;
      const rawProjectId = asText(card.projectId);
      const rawDate = asText(card.updateDate);
      cards.push({
        type: "project_update_draft",
        projectId: rawProjectId && validProjectIds.has(rawProjectId) ? rawProjectId : null,
        projectName: asText(card.projectName).slice(0, 160),
        updateDate: isValidDateKey(rawDate) ? rawDate : fallbackToday,
        content,
      });
      continue;
    }

    if (type === "course_draft") {
      const name = asText(card.name).slice(0, 160);
      if (!name) continue;
      const rawCredits = Math.round(Number(card.credits));
      const rawDay = Math.round(Number(card.dayOfWeek));
      const rawStudyHours = Math.round(Number(card.weeklyStudyTargetHours));
      const startRaw = asText(card.startTime).slice(0, 5);
      const endRaw = asText(card.endTime).slice(0, 5);
      cards.push({
        type: "course_draft",
        name,
        code: asText(card.code).slice(0, 30),
        credits:
          Number.isFinite(rawCredits) && rawCredits >= 1 && rawCredits <= 6 ? rawCredits : 3,
        lecturer: asText(card.lecturer).slice(0, 120),
        dayOfWeek: Number.isFinite(rawDay) && rawDay >= 1 && rawDay <= 7 ? rawDay : 1,
        startTime: isValidTimeHm(startRaw) ? startRaw : "",
        endTime: isValidTimeHm(endRaw) ? endRaw : "",
        room: asText(card.room).slice(0, 60),
        targetGrade: asText(card.targetGrade).slice(0, 4) || "A",
        weeklyStudyTargetHours:
          Number.isFinite(rawStudyHours) && rawStudyHours >= 1 && rawStudyHours <= 20
            ? rawStudyHours
            : 2,
      });
      continue;
    }

    if (type === "lecture_note_draft") {
      const topic = asText(card.topic).slice(0, 200);
      const keyConcepts = asText(card.keyConcepts).slice(0, 2000);
      const notes = asText(card.notes).slice(0, 4000);
      if (!topic && !keyConcepts && !notes) continue;
      const rawCourseId = asText(card.courseId);
      const rawMeeting = Math.round(Number(card.meetingNumber));
      const rawDate = asText(card.noteDate);
      cards.push({
        type: "lecture_note_draft",
        courseId: rawCourseId && validIds.has(rawCourseId) ? rawCourseId : null,
        courseName: asText(card.courseName).slice(0, 160),
        meetingNumber:
          Number.isFinite(rawMeeting) && rawMeeting >= 1 && rawMeeting <= 20
            ? rawMeeting
            : null,
        noteDate: isValidDateKey(rawDate) ? rawDate : fallbackToday,
        topic,
        keyConcepts,
        notes,
        unclearPoints: asText(card.unclearPoints).slice(0, 2000),
        conclusion: asText(card.conclusion).slice(0, 2000),
      });
      continue;
    }

    if (type === "task_status_draft") {
      const taskId = asText(card.taskId);
      if (!taskId || !validTaskIds.has(taskId)) continue;
      cards.push({
        type: "task_status_draft",
        taskId,
        taskTitle: asText(card.taskTitle).slice(0, 160),
        status: TASK_STATUSES.includes(card.status as TaskStatus)
          ? (card.status as TaskStatus)
          : "in_progress",
        submissionState: SUBMISSION_STATES.includes(card.submissionState as SubmissionState)
          ? (card.submissionState as SubmissionState)
          : "not_started",
      });
      continue;
    }

    if (type === "weekly_review_draft") {
      const academicDone = asText(card.academicDone).slice(0, 2000);
      const academicPending = asText(card.academicPending).slice(0, 2000);
      const academicUnclear = asText(card.academicUnclear).slice(0, 2000);
      const learningProgress = asText(card.learningProgress).slice(0, 2000);
      const projectProgress = asText(card.projectProgress).slice(0, 2000);
      const projectBlocked = asText(card.projectBlocked).slice(0, 2000);
      const nextImprove = asText(card.nextImprove).slice(0, 2000);
      if (
        !academicDone &&
        !academicPending &&
        !learningProgress &&
        !projectProgress &&
        !nextImprove
      ) {
        continue;
      }
      const rawWeek = asText(card.weekStart);
      const weekStart = isValidDateKey(rawWeek)
        ? rawWeek
        : opts.defaultWeekStart && isValidDateKey(opts.defaultWeekStart)
        ? opts.defaultWeekStart
        : "";
      cards.push({
        type: "weekly_review_draft",
        weekStart,
        academicDone,
        academicPending,
        academicUnclear,
        learningProgress,
        projectProgress,
        projectBlocked,
        nextImprove,
      });
      continue;
    }

    if (type === "monthly_review_draft") {
      const academicDone = asText(card.academicDone).slice(0, 2000);
      const academicPending = asText(card.academicPending).slice(0, 2000);
      const academicUnclear = asText(card.academicUnclear).slice(0, 2000);
      const learningSummary = asText(card.learningSummary).slice(0, 2000);
      const projectProgress = asText(card.projectProgress).slice(0, 2000);
      const problems = asText(card.problems).slice(0, 2000);
      const improvements = asText(card.improvements).slice(0, 2000);
      const nextFocus = asText(card.nextFocus).slice(0, 2000);
      if (!academicDone && !learningSummary && !projectProgress && !nextFocus) continue;
      cards.push({
        type: "monthly_review_draft",
        monthStart: normalizeMonthStart(asText(card.monthStart), opts.defaultMonthStart),
        academicDone,
        academicPending,
        academicUnclear,
        learningSummary,
        projectProgress,
        problems,
        improvements,
        nextFocus,
      });
      continue;
    }

    if (type === "semester_review_draft") {
      const academicProgress = asText(card.academicProgress).slice(0, 2000);
      const skillGrowth = asText(card.skillGrowth).slice(0, 2000);
      const selfLearning = asText(card.selfLearning).slice(0, 2000);
      const projectSummary = asText(card.projectSummary).slice(0, 2000);
      const portfolioSummary = asText(card.portfolioSummary).slice(0, 2000);
      const problems = asText(card.problems).slice(0, 2000);
      const improvements = asText(card.improvements).slice(0, 2000);
      const nextFocus = asText(card.nextFocus).slice(0, 2000);
      if (!academicProgress && !skillGrowth && !projectSummary && !nextFocus) continue;
      cards.push({
        type: "semester_review_draft",
        academicProgress,
        skillGrowth,
        selfLearning,
        projectSummary,
        portfolioSummary,
        problems,
        improvements,
        nextFocus,
      });
      continue;
    }

    if (type === "dpa_guidance_draft") {
      const rawNum = Math.round(Number(card.meetingNumber));
      const meetingNumber: 1 | 2 | 3 = rawNum === 2 ? 2 : rawNum === 3 ? 3 : 1;
      const topic = asText(card.topic).slice(0, 200);
      const notes = asText(card.notes).slice(0, 2000);
      if (!topic && !notes) continue;
      const rawDate = asText(card.guidanceDate);
      cards.push({
        type: "dpa_guidance_draft",
        meetingNumber,
        guidanceDate: isValidDateKey(rawDate) ? rawDate : fallbackToday,
        topic,
        notes,
        isCompleted: Boolean(card.isCompleted),
      });
    }
  }

  const followUps = (Array.isArray(source.followUps) ? source.followUps : [])
    .map((f) => asText(f))
    .filter((f) => f.length > 0)
    .slice(0, 3);

  return { reply, cards: cards.slice(0, COPILOT_MAX_CARDS), followUps };
}
