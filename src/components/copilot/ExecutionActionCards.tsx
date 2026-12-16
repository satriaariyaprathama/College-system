"use client";

import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  GraduationCap,
  ListChecks,
  Loader2,
  NotebookPen,
} from "lucide-react";
import { Badge, Button, Input, Select, Textarea } from "@/components/ui";
import { useLanguage } from "@/context/LanguageContext";
import { getWibDateKey } from "@/lib/date";
import type {
  CopilotCourseDraftCard,
  CopilotLectureNoteDraftCard,
  CopilotNoteClarifyCard,
  CopilotProjectDraftCard,
  CopilotProjectUpdateDraftCard,
  CopilotScheduleBriefCard,
  CopilotStudySprintCard,
  CopilotTaskDraftCard,
  CopilotTaskStatusDraftCard,
} from "@/lib/aiService";
import type {
  Course,
  PortfolioStatus,
  Priority,
  ProjectStatus,
  SubmissionState,
  TaskSource,
  TaskStatus,
} from "@/lib/types";
import { CardActionFooter, CardShell } from "./CopilotCardShared";

export function TaskDraftCard({
  card,
  courses,
  onSave,
}: {
  card: CopilotTaskDraftCard;
  courses: Course[];
  onSave: (original: CopilotTaskDraftCard, edited: CopilotTaskDraftCard) => Promise<boolean>;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotTaskDraftCard>(() => ({
    ...card,
    courseId: card.courseId ?? "",
    dueDate: card.dueDate
      ? card.dueDate.includes("T")
        ? card.dueDate
        : `${card.dueDate}T23:59`
      : "",
  }));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(card, draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardTaskTitle}>
      <Input
        value={draft.title}
        onChange={(event) => setDraft({ ...draft, title: event.target.value })}
        placeholder={copy.fieldTitle}
        aria-label={copy.fieldTitle}
        className="!py-1.5 !text-xs"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <Select
          value={draft.courseId ?? ""}
          onChange={(event) => {
            const id = event.target.value || null;
            setDraft({
              ...draft,
              courseId: id,
              courseName: courses.find((course) => course.id === id)?.name ?? null,
            });
          }}
          aria-label={copy.fieldCourse}
          className="!py-1.5 !text-xs"
        >
          <option value="">{copy.noCourseOption}</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.code ? `[${course.code}] ` : ""}
              {course.name}
            </option>
          ))}
        </Select>
        <Select
          value={draft.priority}
          onChange={(event) =>
            setDraft({ ...draft, priority: event.target.value as Priority })
          }
          aria-label={copy.fieldPriority}
          className="!py-1.5 !text-xs"
        >
          <option value="low">{t.priorities.low}</option>
          <option value="medium">{t.priorities.medium}</option>
          <option value="high">{t.priorities.high}</option>
        </Select>
      </div>
      <Input
        type="datetime-local"
        value={draft.dueDate}
        onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })}
        aria-label={copy.fieldDueDate}
        className="!py-1.5 !text-xs"
      />
      <Textarea
        rows={2}
        value={draft.description}
        onChange={(event) => setDraft({ ...draft, description: event.target.value })}
        placeholder={copy.fieldDescription}
        aria-label={copy.fieldDescription}
        className="!text-xs"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <Select
          value={draft.source}
          onChange={(event) =>
            setDraft({ ...draft, source: event.target.value as TaskSource })
          }
          aria-label="source"
          className="!w-auto !py-1 !text-[11px]"
        >
          <option value="elearning">{t.taskSources.elearning}</option>
          <option value="dosen">{t.taskSources.dosen}</option>
          <option value="personal">{t.taskSources.personal}</option>
        </Select>
        {saved ? (
          <Badge color="emerald" className="kh-save-pulse">
            <CheckCircle2 size={11} className="mr-1" /> {copy.savedTaskBadge}
          </Badge>
        ) : (
          <Button
            onClick={handleSave}
            disabled={saving || !draft.title.trim()}
            className="!text-[11px] !py-1"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
            {copy.saveTaskBtn}
          </Button>
        )}
      </div>
    </CardShell>
  );
}

export function TaskStatusDraftCard({
  card,
  onSave,
  onNavigate,
}: {
  card: CopilotTaskStatusDraftCard;
  onSave: (edited: CopilotTaskStatusDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotTaskStatusDraftCard>(card);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardTaskStatusTitle} tone="blue">
      <p className="text-xs font-semibold text-slate-100">{draft.taskTitle}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <Select
          value={draft.status}
          onChange={(e) => setDraft({ ...draft, status: e.target.value as TaskStatus })}
          aria-label={copy.fieldTaskStatus}
          className="!py-1.5 !text-xs"
        >
          {(["inbox", "planned", "in_progress", "review", "done"] as TaskStatus[]).map((st) => (
            <option key={st} value={st}>
              {t.taskStatuses[st]}
            </option>
          ))}
        </Select>
        <Select
          value={draft.submissionState}
          onChange={(e) =>
            setDraft({ ...draft, submissionState: e.target.value as SubmissionState })
          }
          aria-label={copy.fieldSubmissionState}
          className="!py-1.5 !text-xs"
        >
          {(
            ["not_started", "drafting", "ready_to_upload", "submitted"] as SubmissionState[]
          ).map((sub) => (
            <option key={sub} value={sub}>
              {t.submissionStates[sub]}
            </option>
          ))}
        </Select>
      </div>
      <CardActionFooter
        href="/tasks"
        linkLabel={copy.openTasksBtn}
        linkIcon={<ListChecks size={11} />}
        onNavigate={onNavigate}
        saved={saved}
        saving={saving}
        saveLabel={copy.saveTaskStatusBtn}
        saveIcon={<ListChecks size={12} />}
        onSave={handleSave}
      />
    </CardShell>
  );
}

export function ScheduleBriefCard({ card }: { card: CopilotScheduleBriefCard }) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  return (
    <CardShell title={copy.cardScheduleTitle} tone="amber">
      <ul className="space-y-1.5">
        {card.items.map((item, index) => {
          const risk = Boolean(item.alert);
          return (
            <li
              key={`${item.courseName}-${index}`}
              className="flex items-start justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-2.5 py-1.5"
            >
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-slate-100">
                  {item.courseName}
                </p>
                <p className="text-[10px] text-slate-400">
                  {item.time}
                  {item.room ? ` · ${item.room}` : ""}
                </p>
              </div>
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                  risk
                    ? "border border-rose-500/30 bg-rose-950/50 text-rose-300"
                    : "border border-emerald-500/30 bg-emerald-950/40 text-emerald-300"
                }`}
              >
                {risk ? copy.attendanceRiskLabel : copy.attendanceSafeLabel}
              </span>
            </li>
          );
        })}
      </ul>
      {card.items.some((item) => item.alert) && (
        <p className="flex items-start gap-1 text-[10px] text-amber-300">
          <CalendarClock size={11} className="mt-0.5 shrink-0" />
          {card.items.find((item) => item.alert)?.alert}
        </p>
      )}
    </CardShell>
  );
}

export function StudySprintCard({
  card,
  onLog,
}: {
  card: CopilotStudySprintCard;
  onLog: (card: CopilotStudySprintCard) => Promise<boolean>;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleLog() {
    setSaving(true);
    const ok = await onLog(card);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardSprintTitle} tone="violet">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold text-slate-100">{card.courseName}</p>
          <p className="truncate text-[10px] text-slate-400">{card.topic}</p>
        </div>
        <Badge color="blue">
          {card.durationMinutes} {t.common.minutesShort}
        </Badge>
      </div>
      {card.reason && <p className="text-[10px] leading-relaxed text-slate-400">{card.reason}</p>}
      <div className="flex justify-end">
        {saved ? (
          <Badge color="emerald" className="kh-save-pulse">
            <CheckCircle2 size={11} className="mr-1" /> {copy.sprintSavedToast}
          </Badge>
        ) : (
          <Button onClick={handleLog} disabled={saving} className="!text-[11px] !py-1">
            {saving ? (
              <Loader2 size={12} className="animate-spin" />
            ) : card.courseId ? (
              <BookOpenCheck size={12} />
            ) : (
              <ArrowRight size={12} />
            )}
            {card.courseId ? copy.sprintLogBtn : copy.sprintOpenLearningBtn}
          </Button>
        )}
      </div>
    </CardShell>
  );
}

export function NoteClarifyCard({ card }: { card: CopilotNoteClarifyCard }) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  return (
    <CardShell title={copy.cardNoteTitle} tone="emerald">
      <p className="text-[11px] font-semibold text-emerald-200">{card.topic}</p>
      <p className="whitespace-pre-line text-[11px] leading-relaxed text-slate-200">
        {card.summary}
      </p>
      {card.actionTip && (
        <p className="rounded-lg border border-slate-800 bg-[#0B1120] px-2 py-1.5 text-[10px] leading-relaxed text-slate-300">
          {card.actionTip}
        </p>
      )}
    </CardShell>
  );
}

export function ProjectDraftCard({
  card,
  courses,
  onSave,
  onNavigate,
}: {
  card: CopilotProjectDraftCard;
  courses: Course[];
  onSave: (edited: CopilotProjectDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotProjectDraftCard>(() => ({
    ...card,
    startDate: card.startDate || getWibDateKey(),
  }));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardProjectTitle} tone="violet">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <Input
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          placeholder={copy.fieldProjectName}
          aria-label={copy.fieldProjectName}
          className="!py-1.5 !text-xs font-semibold"
        />
        <Input
          value={draft.category}
          onChange={(e) => setDraft({ ...draft, category: e.target.value })}
          placeholder={copy.fieldProjectCategory}
          aria-label={copy.fieldProjectCategory}
          className="!py-1.5 !text-xs"
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
        <Select
          value={draft.status}
          onChange={(e) => setDraft({ ...draft, status: e.target.value as ProjectStatus })}
          aria-label={copy.fieldProjectStatus}
          className="!py-1.5 !text-xs"
        >
          {(["idea", "planned", "in_progress", "completed", "archived"] as ProjectStatus[]).map(
            (st) => (
              <option key={st} value={st}>
                {t.projects.statuses[st]}
              </option>
            )
          )}
        </Select>
        <Select
          value={draft.portfolioStatus}
          onChange={(e) =>
            setDraft({ ...draft, portfolioStatus: e.target.value as PortfolioStatus })
          }
          aria-label={copy.fieldProjectPortfolio}
          className="!py-1.5 !text-xs"
        >
          <option value="no">{t.projects.portfolioNo}</option>
          <option value="maybe">{t.projects.portfolioMaybe}</option>
          <option value="yes">{t.projects.portfolioYes}</option>
        </Select>
        <Select
          value={draft.relatedCourse ?? ""}
          onChange={(e) => setDraft({ ...draft, relatedCourse: e.target.value || null })}
          aria-label={copy.fieldProjectCourse}
          className="!py-1.5 !text-xs"
        >
          <option value="">{copy.noCourseOption}</option>
          {courses.map((c) => (
            <option key={c.id} value={c.name}>
              {c.code ? `[${c.code}] ` : ""}
              {c.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <Input
          type="date"
          value={draft.startDate}
          onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
          aria-label={t.projects.fieldStartDate}
          className="!py-1.5 !text-xs font-mono"
        />
        <Input
          type="date"
          value={draft.targetDate}
          onChange={(e) => setDraft({ ...draft, targetDate: e.target.value })}
          aria-label={t.projects.fieldTargetDate}
          className="!py-1.5 !text-xs font-mono"
        />
      </div>
      <Textarea
        rows={2}
        value={draft.description}
        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
        placeholder={copy.fieldProjectDesc}
        aria-label={copy.fieldProjectDesc}
        className="!text-xs"
      />
      <CardActionFooter
        href="/projects"
        linkLabel={copy.openProjectsBtn}
        linkColorClass="text-violet-300"
        linkIcon={<FolderKanban size={11} />}
        onNavigate={onNavigate}
        saved={saved}
        saving={saving}
        disabled={!draft.name.trim()}
        saveLabel={copy.saveProjectBtn}
        saveIcon={<FolderKanban size={12} />}
        onSave={handleSave}
      />
    </CardShell>
  );
}

export function ProjectUpdateDraftCard({
  card,
  projects,
  onSave,
  onNavigate,
}: {
  card: CopilotProjectUpdateDraftCard;
  projects: Array<{ id: string; name: string }>;
  onSave: (edited: CopilotProjectUpdateDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotProjectUpdateDraftCard>(() => ({
    ...card,
    projectId: card.projectId ?? projects[0]?.id ?? null,
    updateDate: card.updateDate || getWibDateKey(),
  }));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardProjectUpdateTitle} tone="violet">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <Select
          value={draft.projectId ?? ""}
          onChange={(e) => {
            const id = e.target.value || null;
            setDraft({
              ...draft,
              projectId: id,
              projectName: projects.find((p) => p.id === id)?.name ?? draft.projectName,
            });
          }}
          aria-label={copy.fieldSelectProject}
          className="!py-1.5 !text-xs"
        >
          <option value="">{copy.fieldSelectProject}</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Input
          type="date"
          value={draft.updateDate}
          onChange={(e) => setDraft({ ...draft, updateDate: e.target.value })}
          aria-label={copy.fieldUpdateDate}
          className="!py-1.5 !text-xs font-mono"
        />
      </div>
      <Textarea
        rows={2}
        value={draft.content}
        onChange={(e) => setDraft({ ...draft, content: e.target.value })}
        placeholder={copy.fieldUpdateContent}
        aria-label={copy.fieldUpdateContent}
        className="!text-xs"
      />
      <CardActionFooter
        href="/projects"
        linkLabel={copy.openProjectsBtn}
        linkColorClass="text-violet-300"
        linkIcon={<FolderKanban size={11} />}
        onNavigate={onNavigate}
        saved={saved}
        saving={saving}
        disabled={!draft.projectId || !draft.content.trim()}
        saveLabel={copy.saveProjectUpdateBtn}
        saveIcon={<FolderKanban size={12} />}
        onSave={handleSave}
      />
    </CardShell>
  );
}

export function CourseDraftCard({
  card,
  onSave,
  onNavigate,
}: {
  card: CopilotCourseDraftCard;
  onSave: (edited: CopilotCourseDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotCourseDraftCard>(card);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardCourseTitle} tone="blue">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
        <Input
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          placeholder={copy.fieldCourseName}
          aria-label={copy.fieldCourseName}
          className="sm:col-span-2 !py-1.5 !text-xs font-semibold"
        />
        <Input
          value={draft.code}
          onChange={(e) => setDraft({ ...draft, code: e.target.value })}
          placeholder={copy.fieldCourseCode}
          aria-label={copy.fieldCourseCode}
          className="!py-1.5 !text-xs font-mono"
        />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        <Select
          value={draft.dayOfWeek}
          onChange={(e) => setDraft({ ...draft, dayOfWeek: Number(e.target.value) })}
          aria-label={copy.fieldCourseDay}
          className="!py-1.5 !text-xs"
        >
          {[1, 2, 3, 4, 5, 6, 7].map((day) => (
            <option key={day} value={day}>
              {t.days[day] ?? day}
            </option>
          ))}
        </Select>
        <Input
          type="time"
          value={draft.startTime}
          onChange={(e) => setDraft({ ...draft, startTime: e.target.value })}
          aria-label={copy.fieldCourseStart}
          className="!py-1.5 !text-xs font-mono"
        />
        <Input
          type="time"
          value={draft.endTime}
          onChange={(e) => setDraft({ ...draft, endTime: e.target.value })}
          aria-label={copy.fieldCourseEnd}
          className="!py-1.5 !text-xs font-mono"
        />
        <Input
          type="number"
          min={1}
          max={6}
          value={draft.credits}
          onChange={(e) => setDraft({ ...draft, credits: Number(e.target.value) || 3 })}
          aria-label={copy.fieldCourseCredits}
          className="!py-1.5 !text-xs font-mono"
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
        <Input
          value={draft.lecturer}
          onChange={(e) => setDraft({ ...draft, lecturer: e.target.value })}
          placeholder={copy.fieldCourseLecturer}
          aria-label={copy.fieldCourseLecturer}
          className="!py-1.5 !text-xs"
        />
        <Input
          value={draft.room}
          onChange={(e) => setDraft({ ...draft, room: e.target.value })}
          placeholder={copy.fieldCourseRoom}
          aria-label={copy.fieldCourseRoom}
          className="!py-1.5 !text-xs"
        />
        <Input
          value={draft.targetGrade}
          onChange={(e) => setDraft({ ...draft, targetGrade: e.target.value })}
          placeholder={copy.fieldCourseGrade}
          aria-label={copy.fieldCourseGrade}
          className="!py-1.5 !text-xs font-mono"
        />
      </div>
      <CardActionFooter
        href="/academics"
        linkLabel={copy.openAcademicsBtn}
        linkColorClass="text-blue-300"
        linkIcon={<GraduationCap size={11} />}
        onNavigate={onNavigate}
        saved={saved}
        saving={saving}
        disabled={!draft.name.trim()}
        saveLabel={copy.saveCourseBtn}
        saveIcon={<GraduationCap size={12} />}
        onSave={handleSave}
      />
    </CardShell>
  );
}

export function LectureNoteDraftCard({
  card,
  courses,
  onSave,
  onNavigate,
}: {
  card: CopilotLectureNoteDraftCard;
  courses: Course[];
  onSave: (edited: CopilotLectureNoteDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotLectureNoteDraftCard>(() => ({
    ...card,
    courseId: card.courseId ?? courses[0]?.id ?? null,
    courseName:
      card.courseName ||
      courses.find((c) => c.id === card.courseId)?.name ||
      courses[0]?.name ||
      "",
    noteDate: card.noteDate || getWibDateKey(),
  }));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardLectureNoteTitle} tone="emerald">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
        <Select
          value={draft.courseId ?? ""}
          onChange={(e) => {
            const id = e.target.value || null;
            setDraft({
              ...draft,
              courseId: id,
              courseName: courses.find((c) => c.id === id)?.name ?? draft.courseName,
            });
          }}
          aria-label={copy.fieldCourse}
          className="sm:col-span-2 !py-1.5 !text-xs"
        >
          <option value="">{copy.noCourseOption}</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code ? `[${c.code}] ` : ""}
              {c.name}
            </option>
          ))}
        </Select>
        <Input
          type="date"
          value={draft.noteDate}
          onChange={(e) => setDraft({ ...draft, noteDate: e.target.value })}
          aria-label={copy.fieldNoteDate}
          className="!py-1.5 !text-xs font-mono"
        />
      </div>
      <Input
        value={draft.topic}
        onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
        placeholder={copy.fieldNoteTopic}
        aria-label={copy.fieldNoteTopic}
        className="!py-1.5 !text-xs font-semibold"
      />
      <Textarea
        rows={2}
        value={draft.keyConcepts}
        onChange={(e) => setDraft({ ...draft, keyConcepts: e.target.value })}
        placeholder={copy.fieldNoteConcepts}
        aria-label={copy.fieldNoteConcepts}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.notes}
        onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
        placeholder={copy.fieldNoteBody}
        aria-label={copy.fieldNoteBody}
        className="!text-xs"
      />
      <Textarea
        rows={1}
        value={draft.unclearPoints}
        onChange={(e) => setDraft({ ...draft, unclearPoints: e.target.value })}
        placeholder={copy.fieldNoteUnclear}
        aria-label={copy.fieldNoteUnclear}
        className="!text-xs"
      />
      <CardActionFooter
        href="/academics?tab=notes"
        linkLabel={copy.openNotesBtn}
        linkColorClass="text-emerald-300"
        linkIcon={<BookOpen size={11} />}
        onNavigate={onNavigate}
        saved={saved}
        saving={saving}
        disabled={!draft.topic.trim() && !draft.notes.trim() && !draft.keyConcepts.trim()}
        saveLabel={copy.saveLectureNoteBtn}
        saveIcon={<NotebookPen size={12} />}
        onSave={handleSave}
      />
    </CardShell>
  );
}
