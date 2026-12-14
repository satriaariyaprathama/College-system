"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { useLanguage } from "@/context/LanguageContext";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import type { AcademicEvent, DpaGuidance } from "@/lib/types";
import { getWibDateKey, WIB_TIMEZONE } from "@/lib/date";
import { sanitizeUrl } from "@/lib/utils";
import { format } from "date-fns";
import { enUS, id as idLocale } from "date-fns/locale";
import {
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  CalendarCheck2,
  Calendar as CalendarIcon,
  Link as LinkIcon,
  FileCheck,
} from "lucide-react";

const EVENT_TYPES = [
  "All",
  "Midterm (UTS)",
  "Final Exam (UAS)",
  "Course Registration (KRS)",
  "Tuition Payment",
  "Holiday",
  "Administrative",
  "Other",
];

const LEGACY_TYPE_MAP: Record<string, string> = {
  "UTS": "Midterm (UTS)",
  "UAS": "Final Exam (UAS)",
  "KRS": "Course Registration (KRS)",
  "Pembayaran": "Tuition Payment",
  "Libur": "Holiday",
  "Administratif": "Administrative",
  "Lainnya": "Other",
  "Semua": "All",
};

function formatEventType(type: string): string {
  return LEGACY_TYPE_MAP[type] ?? type;
}

const DEFAULT_DPA_TOPICS: Record<number, string> = {
  1: "Course Registration (KRS) & Initial Study Plan",
  2: "Midterm Evaluation (Post-UTS) & Credit Target Review",
  3: "Final Semester Evaluation, Exam Results & GPA Reflection",
};

const emptyEventForm = {
  id: "" as string | null,
  name: "",
  type: "Other",
  start_date: "",
  end_date: "",
  notes: "",
  source_link: "",
};

function AcademicCalendar({
  items,
  month,
  setMonth,
  selectedDate,
  onSelectDate,
  onAddOnDate,
}: {
  items: AcademicEvent[];
  month: Date;
  setMonth: (date: Date) => void;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onAddOnDate: (dateKey: string) => void;
}) {
  const { lang, t } = useLanguage();
  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: (number | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  function dateKey(day: number) {
    const m = String(monthIndex + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${year}-${m}-${d}`;
  }

  function hasEvent(day: number) {
    const key = dateKey(day);
    return items.some((event) => {
      const start = event.start_date;
      const end = event.end_date ?? event.start_date;
      return key >= start && key <= end;
    });
  }

  const todayKey = getWibDateKey();

  return (
    <Card className="!p-4 min-w-0 max-w-full overflow-hidden">
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}
          className="rounded-lg p-1.5 hover:bg-slate-800 text-slate-300 transition cursor-pointer"
          aria-label={t.review.calendar.prevMonthAria}
        >
          <ChevronLeft size={17} />
        </button>

        <p className="text-sm font-semibold text-slate-100">
          {format(month, "MMMM yyyy", { locale: lang === "id" ? idLocale : enUS })}
        </p>

        <button
          onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}
          className="rounded-lg p-1.5 hover:bg-slate-800 text-slate-300 transition cursor-pointer"
          aria-label={t.review.calendar.nextMonthAria}
        >
          <ChevronRight size={17} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-0.5 sm:gap-1 text-center text-[10px] font-medium text-slate-400">
        {t.weekdaysShort.map((day) => (
          <div key={day} className="min-w-0 truncate py-1">
            {day}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-0.5 sm:gap-1">
        {cells.map((day, index) => {
          if (!day) {
            return <div key={`empty-${index}`} className="min-h-10 rounded-lg" />;
          }

          const key = dateKey(day);
          const event = hasEvent(day);
          const isToday = key === todayKey;
          const isSelected = key === selectedDate;

          return (
            <button
              type="button"
              key={key}
              onClick={() => onSelectDate(key)}
              aria-pressed={isSelected}
              aria-label={key}
              className={`flex min-h-10 min-w-0 cursor-pointer flex-col items-center justify-center rounded-lg border text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
                isSelected
                  ? "border-blue-500 bg-blue-950/60 text-blue-200 ring-1 ring-blue-500/50"
                  : isToday
                  ? "border-blue-500/40 bg-blue-950/40 text-blue-300 hover:bg-blue-950/60"
                  : "border-slate-800 bg-[#0B1120] text-slate-300 hover:border-slate-700 hover:bg-slate-900"
              }`}
            >
              <span
                className={`font-medium ${
                  isSelected || isToday ? "text-blue-300 font-bold" : "text-slate-300"
                }`}
              >
                {day}
              </span>

              {event && (
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-blue-400" />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
        <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
        {t.review.calendar.academicMilestoneLegend}
      </div>

      {(() => {
        const agenda = items.filter((event) => {
          const end = event.end_date ?? event.start_date;
          return selectedDate >= event.start_date && selectedDate <= end;
        });

        return (
          <div className="mt-4 rounded-xl border border-slate-800 bg-[#0B1120] p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
              <p className="text-xs font-semibold text-slate-200">
                {t.review.calendar.selectedAgendaTitle}
                <span className="ml-1.5 font-mono text-[11px] text-blue-300">
                  {selectedDate}
                </span>
              </p>
              <Badge color={agenda.length > 0 ? "indigo" : "zinc"}>
                {t.review.calendar.eventsOnDate(agenda.length)}
              </Badge>
            </div>

            {agenda.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-800 px-3 py-3 text-center text-xs text-slate-400">
                {t.review.calendar.selectedAgendaEmpty}
              </p>
            ) : (
              <div className="space-y-1.5">
                {agenda.map((event) => (
                  <div
                    key={event.id}
                    className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2"
                  >
                    <p className="text-xs font-medium text-slate-200">{event.name}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {t.review.calendar.eventTypes[formatEventType(event.type)] ??
                        formatEventType(event.type)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <Button
              variant="secondary"
              onClick={() => onAddOnDate(selectedDate)}
              className="mt-2.5 min-h-10 w-full !text-xs"
            >
              <Plus size={13} /> {t.review.calendar.addMilestoneOnDateBtn}
            </Button>
          </div>
        );
      })()}
    </Card>
  );
}

export default function CalendarDpaTab() {
  const supabase = createClient();
  const toast = useToast();
  const { currentSemesterId } = useSemesters();
  const { lang, t } = useLanguage();
  const [confirmDeleteEventId, setConfirmDeleteEventId] = useState<string | null>(null);

  // DPA Guidance state
  const [dpaList, setDpaList] = useState<DpaGuidance[]>([]);
  const [dpaModalOpen, setDpaModalOpen] = useState(false);
  const [editingDpa, setEditingDpa] = useState<{
    meeting_number: number;
    guidance_date: string;
    topic: string;
    notes: string;
    is_completed: boolean;
  }>({
    meeting_number: 1,
    guidance_date: "",
    topic: "",
    notes: "",
    is_completed: false,
  });

  // Academic Timeline state
  const [events, setEvents] = useState<AcademicEvent[]>([]);
  const [typeFilter, setTypeFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [eventForm, setEventForm] = useState(emptyEventForm);
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    // Derive from the WIB date key so SSR prerender and client hydration agree
    // regardless of the host server timezone.
    const [y, m] = getWibDateKey().split("-").map(Number);
    return new Date(y, m - 1, 1);
  });
  const [selectedDateKey, setSelectedDateKey] = useState(() => getWibDateKey());

  async function loadData() {
    setLoading(true);

    let eventQuery = supabase
      .from("academic_events")
      .select("*")
      .order("start_date", { ascending: true });

    let dpaQuery = supabase
      .from("dpa_guidance")
      .select("*")
      .order("meeting_number", { ascending: true });

    if (currentSemesterId) {
      eventQuery = eventQuery.eq("semester_id", currentSemesterId);
      dpaQuery = dpaQuery.eq("semester_id", currentSemesterId);
    }

    const [{ data: eventData, error: eventErr }, { data: dpaData, error: dpaErr }] = await Promise.all([
      eventQuery,
      dpaQuery,
    ]);

    if (eventErr) console.error("Failed to load academic events:", eventErr);
    if (dpaErr) console.error("Failed to load DPA guidance:", dpaErr);

    setEvents((eventData as AcademicEvent[]) ?? []);
    setDpaList((dpaData as DpaGuidance[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSemesterId]);

  // DPA handlers
  async function toggleDpaComplete(meetingNumber: number) {
    if (!currentSemesterId) {
      toast.error(t.common.selectActiveSemesterFirst);
      return;
    }

    const existing = dpaList.find((d) => d.meeting_number === meetingNumber);
    const newCompleted = !existing?.is_completed;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error(t.common.sessionExpired);
      return;
    }

    const { error } = await supabase.from("dpa_guidance").upsert(
      {
        user_id: user.id,
        semester_id: currentSemesterId,
        meeting_number: meetingNumber,
        topic: existing?.topic || t.review.calendar.dpaTopics[meetingNumber] || DEFAULT_DPA_TOPICS[meetingNumber],
        guidance_date:
          existing?.guidance_date || getWibDateKey(),
        notes: existing?.notes || null,
        is_completed: newCompleted,
      },
      { onConflict: "user_id,semester_id,meeting_number" }
    );

    if (error) {
      toast.error(`${t.review.calendar.toastDpaToggleErr}: ${error.message}`);
      return;
    }

    toast.success(t.review.calendar.toastDpaUpdated);
    loadData();
  }

  function openEditDpa(meetingNumber: number) {
    const existing = dpaList.find((d) => d.meeting_number === meetingNumber);
    setEditingDpa({
      meeting_number: meetingNumber,
      guidance_date: existing?.guidance_date ?? getWibDateKey(),
      topic: existing?.topic ?? t.review.calendar.dpaTopics[meetingNumber] ?? DEFAULT_DPA_TOPICS[meetingNumber],
      notes: existing?.notes ?? "",
      is_completed: existing?.is_completed ?? false,
    });
    setDpaModalOpen(true);
  }

  async function saveDpa(e: React.FormEvent) {
    e.preventDefault();
    if (!currentSemesterId) {
      toast.error(t.common.selectActiveSemesterFirst);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      toast.error(t.common.sessionExpired);
      return;
    }

    const { error } = await supabase.from("dpa_guidance").upsert(
      {
        user_id: user.id,
        semester_id: currentSemesterId,
        meeting_number: editingDpa.meeting_number,
        topic: editingDpa.topic.trim(),
        guidance_date: editingDpa.guidance_date || null,
        notes: editingDpa.notes.trim() || null,
        is_completed: editingDpa.is_completed,
      },
      { onConflict: "user_id,semester_id,meeting_number" }
    );

    if (error) {
      toast.error(`${t.review.calendar.toastDpaSaveErr}: ${error.message}`);
      return;
    }

    toast.success(t.review.calendar.toastDpaSaved);
    setDpaModalOpen(false);
    loadData();
  }

  // Academic Events handlers
  function openCreateEvent(prefillStart?: string) {
    setEventForm({ ...emptyEventForm, start_date: prefillStart ?? "" });
    setEventModalOpen(true);
  }

  function openEditEvent(ev: AcademicEvent) {
    setEventForm({
      id: ev.id,
      name: ev.name,
      type: formatEventType(ev.type),
      start_date: ev.start_date,
      end_date: ev.end_date ?? "",
      notes: ev.notes ?? "",
      source_link: ev.source_link ?? "",
    });
    setEventModalOpen(true);
  }

  async function saveEvent(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      name: eventForm.name,
      type: eventForm.type,
      start_date: eventForm.start_date,
      end_date: eventForm.end_date || null,
      notes: eventForm.notes || null,
      source_link: eventForm.source_link || null,
      semester_id: currentSemesterId,
    };

    if (eventForm.id) {
      const { error } = await supabase
        .from("academic_events")
        .update(payload)
        .eq("id", eventForm.id);
      if (error) {
        toast.error(`${t.review.calendar.toastEventUpdateErr}: ${error.message}`);
        return;
      }
      toast.success(t.review.calendar.toastEventUpdated);
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error(t.common.sessionExpired);
        return;
      }
      const { error } = await supabase
        .from("academic_events")
        .insert({ ...payload, user_id: user.id });
      if (error) {
        toast.error(`${t.review.calendar.toastEventAddErr}: ${error.message}`);
        return;
      }
      toast.success(t.review.calendar.toastEventAdded);
    }

    setEventModalOpen(false);
    loadData();
  }

  async function removeEvent(id: string) {
    const { error } = await supabase
      .from("academic_events")
      .delete()
      .eq("id", id);
    if (error) {
      toast.error(`${t.review.calendar.toastEventDeleteErr}: ${error.message}`);
      return;
    }
    toast.success(t.review.calendar.toastEventDeleted);
    loadData();
  }

  const today = getWibDateKey();

  const completedDpaCount = dpaList.filter((d) => d.is_completed).length;

  const filteredEvents =
    typeFilter === "All"
      ? events
      : events.filter(
          (ev) =>
            ev.type === typeFilter || formatEventType(ev.type) === typeFilter
        );

  return (
    <div className="space-y-8">
      {/* SECTION 1: 3x DPA Guidance Tracker */}
      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800/80 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <CalendarCheck2 className="text-blue-400 shrink-0" size={18} />
              <h2 className="text-sm sm:text-base font-bold text-slate-100">
                {t.review.calendar.dpaTitle}
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {t.review.calendar.dpaDesc}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-slate-300">
              {t.review.calendar.dpaProgress(completedDpaCount)}
            </span>
            <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-800 border border-slate-700">
              <div
                className={`h-full transition-all ${
                  completedDpaCount === 3 ? "bg-emerald-500" : "bg-blue-600"
                }`}
                style={{
                  width: `${Math.round((completedDpaCount / 3) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[1, 2, 3].map((num) => {
            const dpa = dpaList.find((d) => d.meeting_number === num);
            const isDone = dpa?.is_completed ?? false;
            const topic = dpa?.topic || t.review.calendar.dpaTopics[num] || DEFAULT_DPA_TOPICS[num];

            return (
              <Card
                key={num}
                interactive
                className={`flex flex-col justify-between transition min-w-0 max-w-full overflow-hidden border ${
                  isDone
                    ? "border-emerald-500/30 bg-emerald-950/20"
                    : "border-slate-800 hover:border-slate-700"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-bold text-slate-200 shrink-0">
                      {t.review.calendar.dpaMeetingBadge(num)}
                    </span>
                    <button
                      onClick={() => toggleDpaComplete(num)}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold transition shrink-0 whitespace-nowrap cursor-pointer ${
                        isDone
                          ? "bg-emerald-950/70 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-900/60"
                          : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      <CheckCircle2 size={13} className="shrink-0" />
                      {isDone ? t.review.calendar.dpaCompleted : t.review.calendar.dpaMarkCompleted}
                    </button>
                  </div>

                  <h3 className="mt-2 text-sm font-semibold text-slate-100 leading-snug break-words">
                    {topic}
                  </h3>

                  <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                    <CalendarIcon size={13} className="text-slate-400 shrink-0" />
                    <span>
                      {dpa?.guidance_date
                        ? new Date(
                            `${dpa.guidance_date}T00:00:00+07:00`
                          ).toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
                            timeZone: WIB_TIMEZONE,
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : t.review.calendar.dpaDateUnrecorded}
                    </span>
                  </div>

                  {dpa?.notes && (
                    <div className="mt-2.5 rounded-md bg-slate-900/80 p-2 border border-slate-800 text-xs text-slate-300">
                      <span className="font-semibold text-blue-400 block mb-0.5 text-[11px]">
                        {t.review.calendar.dpaAdvisorNotes}
                      </span>
                      <p className="line-clamp-3 whitespace-pre-wrap">{dpa.notes}</p>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-2 border-t border-slate-800/80 flex justify-end">
                  <button
                    onClick={() => openEditDpa(num)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:underline cursor-pointer"
                  >
                    <Pencil size={12} className="shrink-0" /> {t.review.calendar.dpaEditDetailsBtn}
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: Academic Timeline & Events */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800/80 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <CalendarIcon className="text-blue-400 shrink-0" size={18} />
              <h2 className="text-sm sm:text-base font-bold text-slate-100">
                {t.review.calendar.timelineTitle}
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {t.review.calendar.timelineDesc}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="!w-auto !text-xs !py-1.5"
            >
              {EVENT_TYPES.map((typeKey) => (
                <option key={typeKey} value={typeKey}>
                  {typeKey === "All"
                    ? t.review.calendar.allTypes
                    : t.review.calendar.eventTypes[typeKey] ?? typeKey}
                </option>
              ))}
            </Select>

            <Button onClick={() => openCreateEvent()} className="!text-xs !py-1.5 shrink-0 whitespace-nowrap">
              <Plus size={14} className="shrink-0" /> {t.review.calendar.newMilestoneBtn}
            </Button>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400">{t.review.calendar.loadingMilestones}</p>
        ) : events.length === 0 ? (
          <EmptyState text={t.review.calendar.emptyMilestones} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5">
              <AcademicCalendar
                items={events}
                month={calendarMonth}
                setMonth={setCalendarMonth}
                selectedDate={selectedDateKey}
                onSelectDate={setSelectedDateKey}
                onAddOnDate={(dateKey) => openCreateEvent(dateKey)}
              />
            </div>

            <div className="lg:col-span-7">
              <div className="relative space-y-2.5 border-l-2 border-slate-800 pl-4">
                {filteredEvents.map((ev) => {
                  const past = ev.end_date
                    ? ev.end_date < today
                    : ev.start_date < today;

                  const normalizedType = formatEventType(ev.type);
                  const displayType = t.review.calendar.eventTypes[normalizedType] ?? normalizedType;
                  const eventEnd = ev.end_date ?? ev.start_date;
                  const coversSelected =
                    selectedDateKey >= ev.start_date && selectedDateKey <= eventEnd;

                  return (
                    <div key={ev.id} className="relative">
                      <span
                        className={`absolute -left-[23px] top-3.5 h-2.5 w-2.5 rounded-full border-2 border-[#070B14] ${
                          coversSelected ? "bg-blue-400" : past ? "bg-slate-600" : "bg-blue-500"
                        }`}
                      />
                      <Card
                        interactive
                        className={`flex items-start justify-between gap-3 !p-3.5 transition hover:border-slate-700 ${
                          coversSelected
                            ? "border-blue-500/50 ring-1 ring-blue-500/40"
                            : ""
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-slate-100">
                              {ev.name}
                            </p>
                            <Badge color={past ? "zinc" : "indigo"}>
                              {displayType}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-slate-400 flex items-center gap-1.5">
                            <CalendarIcon size={12} className="text-slate-400" />
                            {ev.start_date}
                            {ev.end_date ? ` ${t.review.calendar.toDateSeparator} ${ev.end_date}` : ""}
                          </p>
                          {ev.notes && (
                            <p className="mt-1.5 text-xs text-slate-300">
                              {ev.notes}
                            </p>
                          )}
                          {ev.source_link && sanitizeUrl(ev.source_link) && (
                            <a
                              href={sanitizeUrl(ev.source_link)!}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-blue-400 hover:underline"
                            >
                              <LinkIcon size={11} /> {t.review.calendar.officialSourceLink}
                            </a>
                          )}
                        </div>

                        <div className="flex shrink-0 gap-1.5">
                          <button
                            onClick={() => openEditEvent(ev)}
                            className="p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
                            title={t.common.edit}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteEventId(ev.id)}
                            className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                            title={t.common.delete}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </Card>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* DPA Edit Modal */}
      <Modal
        open={dpaModalOpen}
        onClose={() => setDpaModalOpen(false)}
        title={t.review.calendar.modalDpaTitle(editingDpa.meeting_number)}
      >
        <form onSubmit={saveDpa} className="space-y-3">
          <Field label={t.review.calendar.fieldDpaTopic}>
            <Input
              value={editingDpa.topic}
              onChange={(e) =>
                setEditingDpa({ ...editingDpa, topic: e.target.value })
              }
              placeholder={t.review.calendar.dpaTopicPlaceholder}
              required
            />
          </Field>

          <Field label={t.review.calendar.fieldDpaDate}>
            <Input
              type="date"
              value={editingDpa.guidance_date}
              onChange={(e) =>
                setEditingDpa({ ...editingDpa, guidance_date: e.target.value })
              }
            />
          </Field>

          <Field label={t.review.calendar.fieldDpaNotes}>
            <Textarea
              rows={4}
              value={editingDpa.notes}
              onChange={(e) =>
                setEditingDpa({ ...editingDpa, notes: e.target.value })
              }
              placeholder={t.review.calendar.dpaNotesPlaceholder}
            />
          </Field>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="dpa_completed_check"
              checked={editingDpa.is_completed}
              onChange={(e) =>
                setEditingDpa({
                  ...editingDpa,
                  is_completed: e.target.checked,
                })
              }
              className="h-4 w-4 rounded border-slate-700 bg-[#0B1120] text-blue-600 focus:ring-blue-500"
            />
            <label
              htmlFor="dpa_completed_check"
              className="text-xs font-medium text-slate-200"
            >
              {t.review.calendar.dpaCompletedCheckbox}
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDpaModalOpen(false)}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit">
              <FileCheck size={14} /> {t.review.calendar.saveDpaBtn}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Event Add/Edit Modal */}
      <Modal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        title={eventForm.id ? t.review.calendar.modalEventEditTitle : t.review.calendar.modalEventNewTitle}
      >
        <form onSubmit={saveEvent} className="space-y-3">
          <Field label={t.review.calendar.fieldEventName}>
            <Input
              value={eventForm.name}
              onChange={(e) =>
                setEventForm({ ...eventForm, name: e.target.value })
              }
              placeholder={t.review.calendar.eventNamePlaceholder}
              required
            />
          </Field>

          <Field label={t.review.calendar.fieldEventType}>
            <Select
              value={eventForm.type}
              onChange={(e) =>
                setEventForm({ ...eventForm, type: e.target.value })
              }
            >
              {EVENT_TYPES.filter((typeKey) => typeKey !== "All").map((typeKey) => (
                <option key={typeKey} value={typeKey}>
                  {t.review.calendar.eventTypes[typeKey] ?? typeKey}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t.review.calendar.fieldEventStart}>
              <Input
                type="date"
                value={eventForm.start_date}
                onChange={(e) =>
                  setEventForm({ ...eventForm, start_date: e.target.value })
                }
                required
              />
            </Field>

            <Field label={t.review.calendar.fieldEventEnd}>
              <Input
                type="date"
                value={eventForm.end_date}
                onChange={(e) =>
                  setEventForm({ ...eventForm, end_date: e.target.value })
                }
              />
            </Field>
          </div>

          <Field label={t.review.calendar.fieldEventNotes}>
            <Textarea
              rows={2}
              value={eventForm.notes}
              onChange={(e) =>
                setEventForm({ ...eventForm, notes: e.target.value })
              }
              placeholder={t.review.calendar.eventNotesPlaceholder}
            />
          </Field>

          <Field label={t.review.calendar.fieldEventLink}>
            <Input
              value={eventForm.source_link}
              onChange={(e) =>
                setEventForm({ ...eventForm, source_link: e.target.value })
              }
              placeholder="https://..."
            />
          </Field>

          <div className="flex justify-between pt-2">
            {eventForm.id ? (
              <Button
                type="button"
                variant="danger"
                onClick={() => {
                  const idToDelete = eventForm.id!;
                  setEventModalOpen(false);
                  setConfirmDeleteEventId(idToDelete);
                }}
              >
                <Trash2 size={14} /> {t.common.delete}
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit">{t.review.calendar.saveMilestoneBtn}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteEventId)}
        onClose={() => setConfirmDeleteEventId(null)}
        title={t.review.calendar.deleteTitle}
        description={t.review.calendar.deleteDesc}
        confirmLabel={t.review.calendar.deleteBtn}
        onConfirm={async () => {
          if (confirmDeleteEventId) await removeEvent(confirmDeleteEventId);
        }}
      />
    </div>
  );
}
