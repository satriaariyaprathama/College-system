"use client";

import { useState } from "react";
import {
  Award,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Target,
  UserCheck,
} from "lucide-react";
import { Input, Select, Textarea } from "@/components/ui";
import { useLanguage } from "@/context/LanguageContext";
import { getWibDateKey, getWibMondayKey } from "@/lib/date";
import type {
  AcademicEventDraftType,
  CopilotAcademicEventDraftCard,
  CopilotDpaGuidanceDraftCard,
  CopilotMonthlyPlanDraftCard,
  CopilotMonthlyReviewDraftCard,
  CopilotSemesterCompassDraftCard,
  CopilotSemesterReviewDraftCard,
  CopilotWeeklyPlanDraftCard,
  CopilotWeeklyReviewDraftCard,
} from "@/lib/aiService";
import { CardActionFooter, CardShell } from "./CopilotCardShared";

export function WeeklyPlanDraftCard({
  card,
  onSave,
  onNavigate,
}: {
  card: CopilotWeeklyPlanDraftCard;
  onSave: (edited: CopilotWeeklyPlanDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotWeeklyPlanDraftCard>(() => ({
    ...card,
    weekStart: card.weekStart || getWibMondayKey(),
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
    <CardShell title={copy.cardWeeklyPlanTitle} tone="blue">
      <Input
        type="date"
        value={draft.weekStart}
        onChange={(e) => setDraft({ ...draft, weekStart: e.target.value })}
        aria-label={copy.fieldWeekStart}
        className="!py-1.5 !text-xs font-mono"
      />
      <Textarea
        rows={3}
        value={draft.nextPriorities}
        onChange={(e) => setDraft({ ...draft, nextPriorities: e.target.value })}
        placeholder={copy.fieldWeeklyPriorities}
        aria-label={copy.fieldWeeklyPriorities}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.taskOpen}
        onChange={(e) => setDraft({ ...draft, taskOpen: e.target.value })}
        placeholder={copy.fieldWeeklyOpenTasks}
        aria-label={copy.fieldWeeklyOpenTasks}
        className="!text-xs"
      />
      <Input
        value={draft.taskNextDeadline}
        onChange={(e) => setDraft({ ...draft, taskNextDeadline: e.target.value })}
        placeholder={copy.fieldWeeklyDeadlines}
        aria-label={copy.fieldWeeklyDeadlines}
        className="!py-1.5 !text-xs"
      />
      <Textarea
        rows={2}
        value={draft.learningWhat}
        onChange={(e) => setDraft({ ...draft, learningWhat: e.target.value })}
        placeholder={copy.fieldWeeklyLearning}
        aria-label={copy.fieldWeeklyLearning}
        className="!text-xs"
      />
      <CardActionFooter
        href="/review?tab=weekly"
        linkLabel={copy.openReviewBtn}
        linkIcon={<Target size={11} />}
        onNavigate={onNavigate}
        saved={saved}
        saving={saving}
        disabled={
          !draft.nextPriorities.trim() &&
          !draft.taskOpen.trim() &&
          !draft.learningWhat.trim()
        }
        saveLabel={copy.saveWeeklyPlanBtn}
        saveIcon={<Target size={12} />}
        onSave={handleSave}
      />
    </CardShell>
  );
}

export function WeeklyReviewDraftCard({
  card,
  onSave,
  onNavigate,
}: {
  card: CopilotWeeklyReviewDraftCard;
  onSave: (edited: CopilotWeeklyReviewDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotWeeklyReviewDraftCard>(() => ({
    ...card,
    weekStart: card.weekStart || getWibMondayKey(),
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
    <CardShell title={copy.cardWeeklyReviewTitle} tone="emerald">
      <Input
        type="date"
        value={draft.weekStart}
        onChange={(e) => setDraft({ ...draft, weekStart: e.target.value })}
        aria-label={copy.fieldWeekStart}
        className="!py-1.5 !text-xs font-mono"
      />
      <Textarea
        rows={2}
        value={draft.academicDone}
        onChange={(e) => setDraft({ ...draft, academicDone: e.target.value })}
        placeholder={copy.fieldReviewDone}
        aria-label={copy.fieldReviewDone}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.academicPending}
        onChange={(e) => setDraft({ ...draft, academicPending: e.target.value })}
        placeholder={copy.fieldReviewPending}
        aria-label={copy.fieldReviewPending}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.learningProgress}
        onChange={(e) => setDraft({ ...draft, learningProgress: e.target.value })}
        placeholder={copy.fieldReviewLearning}
        aria-label={copy.fieldReviewLearning}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.projectProgress}
        onChange={(e) => setDraft({ ...draft, projectProgress: e.target.value })}
        placeholder={copy.fieldReviewProject}
        aria-label={copy.fieldReviewProject}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.nextImprove}
        onChange={(e) => setDraft({ ...draft, nextImprove: e.target.value })}
        placeholder={copy.fieldReviewImprove}
        aria-label={copy.fieldReviewImprove}
        className="!text-xs"
      />
      <CardActionFooter
        href="/review?tab=weekly"
        linkLabel={copy.openReviewBtn}
        linkColorClass="text-emerald-300"
        linkIcon={<ClipboardCheck size={11} />}
        onNavigate={onNavigate}
        saved={saved}
        saving={saving}
        disabled={
          !draft.academicDone.trim() &&
          !draft.learningProgress.trim() &&
          !draft.nextImprove.trim()
        }
        saveLabel={copy.saveWeeklyReviewBtn}
        saveIcon={<ClipboardCheck size={12} />}
        onSave={handleSave}
      />
    </CardShell>
  );
}

export function MonthlyPlanDraftCard({
  card,
  onSave,
  onNavigate,
}: {
  card: CopilotMonthlyPlanDraftCard;
  onSave: (edited: CopilotMonthlyPlanDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotMonthlyPlanDraftCard>(() => ({
    ...card,
    monthStart: card.monthStart || `${getWibDateKey().slice(0, 7)}-01`,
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
    <CardShell title={copy.cardMonthlyPlanTitle} tone="violet">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <Input
          type="date"
          value={draft.monthStart}
          onChange={(e) => setDraft({ ...draft, monthStart: e.target.value })}
          aria-label={copy.fieldMonthStart}
          className="!py-1.5 !text-xs font-mono"
        />
        <Input
          value={draft.focus}
          onChange={(e) => setDraft({ ...draft, focus: e.target.value })}
          placeholder={copy.fieldMonthlyFocus}
          aria-label={copy.fieldMonthlyFocus}
          className="!py-1.5 !text-xs"
        />
      </div>
      <Textarea
        rows={2}
        value={draft.academicGoals}
        onChange={(e) => setDraft({ ...draft, academicGoals: e.target.value })}
        placeholder={copy.fieldMonthlyAcademic}
        aria-label={copy.fieldMonthlyAcademic}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.projectGoals}
        onChange={(e) => setDraft({ ...draft, projectGoals: e.target.value })}
        placeholder={copy.fieldMonthlyProjects}
        aria-label={copy.fieldMonthlyProjects}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.priorities}
        onChange={(e) => setDraft({ ...draft, priorities: e.target.value })}
        placeholder={copy.fieldMonthlyPriorities}
        aria-label={copy.fieldMonthlyPriorities}
        className="!text-xs"
      />
      <CardActionFooter
        href="/review?tab=monthly"
        linkLabel={copy.openReviewBtn}
        linkColorClass="text-violet-300"
        linkIcon={<CalendarDays size={11} />}
        onNavigate={onNavigate}
        saved={saved}
        saving={saving}
        disabled={
          !draft.focus.trim() &&
          !draft.academicGoals.trim() &&
          !draft.projectGoals.trim() &&
          !draft.priorities.trim()
        }
        saveLabel={copy.saveMonthlyPlanBtn}
        saveIcon={<CheckCircle2 size={12} />}
        onSave={handleSave}
      />
    </CardShell>
  );
}

export function MonthlyReviewDraftCard({
  card,
  onSave,
  onNavigate,
}: {
  card: CopilotMonthlyReviewDraftCard;
  onSave: (edited: CopilotMonthlyReviewDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotMonthlyReviewDraftCard>(() => ({
    ...card,
    monthStart: card.monthStart || `${getWibDateKey().slice(0, 7)}-01`,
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
    <CardShell title={copy.cardMonthlyReviewTitle} tone="emerald">
      <Input
        type="date"
        value={draft.monthStart}
        onChange={(e) => setDraft({ ...draft, monthStart: e.target.value })}
        aria-label={copy.fieldMonthStart}
        className="!py-1.5 !text-xs font-mono"
      />
      <Textarea
        rows={2}
        value={draft.academicDone}
        onChange={(e) => setDraft({ ...draft, academicDone: e.target.value })}
        placeholder={copy.fieldReviewDone}
        aria-label={copy.fieldReviewDone}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.learningSummary}
        onChange={(e) => setDraft({ ...draft, learningSummary: e.target.value })}
        placeholder={copy.fieldReviewLearning}
        aria-label={copy.fieldReviewLearning}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.projectProgress}
        onChange={(e) => setDraft({ ...draft, projectProgress: e.target.value })}
        placeholder={copy.fieldReviewProject}
        aria-label={copy.fieldReviewProject}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.nextFocus}
        onChange={(e) => setDraft({ ...draft, nextFocus: e.target.value })}
        placeholder={copy.fieldReviewNextFocus}
        aria-label={copy.fieldReviewNextFocus}
        className="!text-xs"
      />
      <CardActionFooter
        href="/review?tab=monthly"
        linkLabel={copy.openReviewBtn}
        linkColorClass="text-emerald-300"
        linkIcon={<ClipboardCheck size={11} />}
        onNavigate={onNavigate}
        saved={saved}
        saving={saving}
        disabled={
          !draft.academicDone.trim() &&
          !draft.learningSummary.trim() &&
          !draft.projectProgress.trim() &&
          !draft.nextFocus.trim()
        }
        saveLabel={copy.saveMonthlyReviewBtn}
        saveIcon={<ClipboardCheck size={12} />}
        onSave={handleSave}
      />
    </CardShell>
  );
}

export function SemesterCompassDraftCard({
  card,
  onSave,
  onNavigate,
}: {
  card: CopilotSemesterCompassDraftCard;
  onSave: (edited: CopilotSemesterCompassDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotSemesterCompassDraftCard>(card);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardCompassTitle} tone="emerald">
      <Input
        value={draft.focus}
        onChange={(e) => setDraft({ ...draft, focus: e.target.value })}
        placeholder={copy.fieldCompassFocus}
        aria-label={copy.fieldCompassFocus}
        className="!py-1.5 !text-xs font-semibold"
      />
      <Textarea
        rows={2}
        value={draft.academicGoals}
        onChange={(e) => setDraft({ ...draft, academicGoals: e.target.value })}
        placeholder={copy.fieldCompassAcademic}
        aria-label={copy.fieldCompassAcademic}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.learningGoals}
        onChange={(e) => setDraft({ ...draft, learningGoals: e.target.value })}
        placeholder={copy.fieldCompassLearning}
        aria-label={copy.fieldCompassLearning}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.projectGoals}
        onChange={(e) => setDraft({ ...draft, projectGoals: e.target.value })}
        placeholder={copy.fieldCompassProjects}
        aria-label={copy.fieldCompassProjects}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.priorities}
        onChange={(e) => setDraft({ ...draft, priorities: e.target.value })}
        placeholder={copy.fieldCompassPriorities}
        aria-label={copy.fieldCompassPriorities}
        className="!text-xs"
      />
      <CardActionFooter
        href="/review?tab=semester"
        linkLabel={copy.openReviewBtn}
        linkColorClass="text-emerald-300"
        linkIcon={<Compass size={11} />}
        onNavigate={onNavigate}
        saved={saved}
        saving={saving}
        disabled={
          !draft.focus.trim() &&
          !draft.academicGoals.trim() &&
          !draft.learningGoals.trim() &&
          !draft.projectGoals.trim() &&
          !draft.priorities.trim()
        }
        saveLabel={copy.saveCompassBtn}
        saveIcon={<Compass size={12} />}
        onSave={handleSave}
      />
    </CardShell>
  );
}

export function SemesterReviewDraftCard({
  card,
  onSave,
  onNavigate,
}: {
  card: CopilotSemesterReviewDraftCard;
  onSave: (edited: CopilotSemesterReviewDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotSemesterReviewDraftCard>(card);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardSemesterReviewTitle} tone="emerald">
      <Textarea
        rows={2}
        value={draft.academicProgress}
        onChange={(e) => setDraft({ ...draft, academicProgress: e.target.value })}
        placeholder={copy.fieldRetroAcademic}
        aria-label={copy.fieldRetroAcademic}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.skillGrowth}
        onChange={(e) => setDraft({ ...draft, skillGrowth: e.target.value })}
        placeholder={copy.fieldRetroSkills}
        aria-label={copy.fieldRetroSkills}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.projectSummary}
        onChange={(e) => setDraft({ ...draft, projectSummary: e.target.value })}
        placeholder={copy.fieldReviewProject}
        aria-label={copy.fieldReviewProject}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.nextFocus}
        onChange={(e) => setDraft({ ...draft, nextFocus: e.target.value })}
        placeholder={copy.fieldReviewNextFocus}
        aria-label={copy.fieldReviewNextFocus}
        className="!text-xs"
      />
      <CardActionFooter
        href="/review?tab=semester"
        linkLabel={copy.openReviewBtn}
        linkColorClass="text-emerald-300"
        linkIcon={<Award size={11} />}
        onNavigate={onNavigate}
        saved={saved}
        saving={saving}
        disabled={
          !draft.academicProgress.trim() &&
          !draft.skillGrowth.trim() &&
          !draft.projectSummary.trim() &&
          !draft.nextFocus.trim()
        }
        saveLabel={copy.saveSemesterReviewBtn}
        saveIcon={<Award size={12} />}
        onSave={handleSave}
      />
    </CardShell>
  );
}

const EVENT_TYPE_OPTIONS: AcademicEventDraftType[] = [
  "Midterm (UTS)",
  "Final Exam (UAS)",
  "Course Registration (KRS)",
  "Tuition Payment",
  "Holiday",
  "Administrative",
  "Other",
];

export function AcademicEventDraftCard({
  card,
  onSave,
  onNavigate,
}: {
  card: CopilotAcademicEventDraftCard;
  onSave: (edited: CopilotAcademicEventDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotAcademicEventDraftCard>(card);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardEventTitle} tone="amber">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <Input
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          placeholder={copy.fieldEventName}
          aria-label={copy.fieldEventName}
          className="!py-1.5 !text-xs"
        />
        <Select
          value={draft.eventType}
          onChange={(e) =>
            setDraft({ ...draft, eventType: e.target.value as AcademicEventDraftType })
          }
          aria-label={copy.fieldEventType}
          className="!py-1.5 !text-xs"
        >
          {EVENT_TYPE_OPTIONS.map((evType) => (
            <option key={evType} value={evType}>
              {t.review.calendar.eventTypes[evType] ?? evType}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <Input
          type="date"
          value={draft.startDate}
          onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
          aria-label={copy.fieldEventStart}
          className="!py-1.5 !text-xs font-mono"
        />
        <Input
          type="date"
          value={draft.endDate}
          onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
          aria-label={copy.fieldEventEnd}
          className="!py-1.5 !text-xs font-mono"
        />
      </div>
      <Textarea
        rows={2}
        value={draft.notes}
        onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
        placeholder={copy.fieldEventNotes}
        aria-label={copy.fieldEventNotes}
        className="!text-xs"
      />
      <CardActionFooter
        href="/review?tab=timeline"
        linkLabel={copy.openReviewBtn}
        linkColorClass="text-amber-300"
        linkIcon={<CalendarClock size={11} />}
        onNavigate={onNavigate}
        saved={saved}
        saving={saving}
        disabled={!draft.name.trim() || !draft.startDate}
        saveLabel={copy.saveEventBtn}
        saveIcon={<CalendarDays size={12} />}
        onSave={handleSave}
      />
    </CardShell>
  );
}

export function DpaGuidanceDraftCard({
  card,
  onSave,
  onNavigate,
}: {
  card: CopilotDpaGuidanceDraftCard;
  onSave: (edited: CopilotDpaGuidanceDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotDpaGuidanceDraftCard>(card);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardDpaTitle} tone="amber">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <Select
          value={draft.meetingNumber}
          onChange={(e) => {
            const num = Number(e.target.value);
            const resolved: 1 | 2 | 3 = num === 2 ? 2 : num === 3 ? 3 : 1;
            setDraft({ ...draft, meetingNumber: resolved });
          }}
          aria-label={copy.fieldDpaMeeting}
          className="!py-1.5 !text-xs"
        >
          {[1, 2, 3].map((n) => (
            <option key={n} value={n}>
              #{n} · {t.review.calendar.dpaTopics[n] ?? `DPA ${n}`}
            </option>
          ))}
        </Select>
        <Input
          type="date"
          value={draft.guidanceDate}
          onChange={(e) => setDraft({ ...draft, guidanceDate: e.target.value })}
          aria-label={copy.fieldDpaDate}
          className="!py-1.5 !text-xs font-mono"
        />
      </div>
      <Input
        value={draft.topic}
        onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
        placeholder={copy.fieldDpaTopic}
        aria-label={copy.fieldDpaTopic}
        className="!py-1.5 !text-xs font-semibold"
      />
      <Textarea
        rows={2}
        value={draft.notes}
        onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
        placeholder={copy.fieldDpaNotes}
        aria-label={copy.fieldDpaNotes}
        className="!text-xs"
      />
      <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
        <input
          type="checkbox"
          checked={draft.isCompleted}
          onChange={(e) => setDraft({ ...draft, isCompleted: e.target.checked })}
          className="h-3.5 w-3.5 rounded border-slate-700 bg-[#0B1120] accent-emerald-500"
        />
        <span>{copy.fieldDpaCompleted}</span>
      </label>
      <CardActionFooter
        href="/review?tab=timeline"
        linkLabel={copy.openReviewBtn}
        linkColorClass="text-amber-300"
        linkIcon={<UserCheck size={11} />}
        onNavigate={onNavigate}
        saved={saved}
        saving={saving}
        disabled={!draft.topic.trim() && !draft.notes.trim()}
        saveLabel={copy.saveDpaBtn}
        saveIcon={<UserCheck size={12} />}
        onSave={handleSave}
      />
    </CardShell>
  );
}
