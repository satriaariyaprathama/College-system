"use client";

import { useEffect, useMemo, useState } from "react";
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
  PageHeader,
  SegmentedTabs,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import type {
  Task,
  TaskStatus,
  TaskSource,
  Priority,
  Project,
  Course,
  SubmissionState,
} from "@/lib/types";
import type { I18nDictionary, Lang } from "@/lib/i18n";
import {
  formatMonthLabel,
  getWibDateKey,
  isPastDeadline,
  parseDeadline,
  toDateTimeLocalInput,
  WIB_TIMEZONE,
} from "@/lib/date";
import { sanitizeUrl } from "@/lib/utils";
import { AiServiceError, parseTaskFromText } from "@/lib/aiService";
import {
  Plus,
  Pencil,
  Trash2,
  List,
  Kanban,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  UploadCloud,
  Sparkles,
  Loader2,
  Check,
} from "lucide-react";

const STATUS_IDS: TaskStatus[] = ["inbox", "planned", "in_progress", "review", "done"];

const PRIORITY_COLOR: Record<Priority, "zinc" | "amber" | "red"> = {
  low: "zinc",
  medium: "amber",
  high: "red",
};

const SUBMISSION_COLOR: Record<SubmissionState, "zinc" | "amber" | "indigo" | "emerald"> = {
  not_started: "zinc",
  drafting: "amber",
  ready_to_upload: "indigo",
  submitted: "emerald",
};

const emptyForm = {
  id: "" as string | null,
  title: "",
  source: "personal" as TaskSource,
  course: "",
  course_id: "" as string | null,
  submission_state: "not_started" as SubmissionState,
  due_date: "",
  status: "inbox" as TaskStatus,
  priority: "medium" as Priority,
  description: "",
  link: "",
  project_id: "",
};

function resolveTaskCourse(
  task: { course_id?: string | null; course?: string | null },
  courses: Course[]
): Course | undefined {
  if (task.course_id) {
    const found = courses.find((c) => c.id === task.course_id);
    if (found) return found;
  }
  if (task.course && task.course.trim()) {
    const clean = task.course.trim().toLowerCase();
    return courses.find((c) => c.name.trim().toLowerCase() === clean);
  }
  return undefined;
}

export default function TasksPage() {
  const supabase = createClient();
  const toast = useToast();
  const { currentSemesterId } = useSemesters();
  const { lang, t } = useLanguage();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"list" | "kanban" | "calendar">("list");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [courseFilter, setCourseFilter] = useState<string>("");
  const [showDone, setShowDone] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [rawTaskText, setRawTaskText] = useState("");
  const [parsingTask, setParsingTask] = useState(false);
  const [quickCapture, setQuickCapture] = useState("");
  const [quickAdding, setQuickAdding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  async function load(silent = false) {
    if (!silent) setLoading(true);

    let taskQuery = supabase
      .from("tasks")
      .select("*")
      .order("due_date", { ascending: true, nullsFirst: false });

    let projectQuery = supabase
      .from("projects")
      .select("*")
      .order("name", { ascending: true });

    let courseQuery = supabase
      .from("courses")
      .select("*")
      .order("name", { ascending: true });

    if (currentSemesterId) {
      taskQuery = taskQuery.eq("semester_id", currentSemesterId);
      projectQuery = projectQuery.eq("semester_id", currentSemesterId);
      courseQuery = courseQuery.eq("semester_id", currentSemesterId);
    }

    const [
      { data: taskData, error: taskErr },
      { data: projectData, error: projectErr },
      { data: courseData, error: courseErr },
    ] = await Promise.all([taskQuery, projectQuery, courseQuery]);

    if (taskErr) console.error("Failed to load tasks:", taskErr);
    if (projectErr) console.error("Failed to load projects:", projectErr);
    if (courseErr) console.error("Failed to load courses:", courseErr);

    setTasks((taskData as Task[]) ?? []);
    setProjects((projectData as Project[]) ?? []);
    setCourses((courseData as Course[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSemesterId]);

  const filtered = useMemo(() => {
    return tasks.filter((tItem) => {
      if (tItem.status === "done" && !showDone) return false;
      if (statusFilter && tItem.status !== statusFilter) return false;
      if (courseFilter) {
        const matched = resolveTaskCourse(tItem, courses);
        const resolvedId = matched?.id ?? tItem.course_id;
        const resolvedName = matched?.name ?? tItem.course;
        if (resolvedId !== courseFilter && resolvedName !== courseFilter) {
          return false;
        }
      }
      return true;
    });
  }, [tasks, statusFilter, courseFilter, showDone, courses]);

  const calendarTasks = filtered;

  function openCreate(prefill: Partial<typeof emptyForm> = {}) {
    setForm({ ...emptyForm, ...prefill });
    setRawTaskText("");
    setModalOpen(true);
  }

  function openEdit(taskItem: Task) {
    const matched = resolveTaskCourse(taskItem, courses);
    setRawTaskText("");
    setForm({
      id: taskItem.id,
      title: taskItem.title,
      source: taskItem.source,
      course: matched ? matched.name : (taskItem.course ?? ""),
      course_id: matched ? matched.id : (taskItem.course_id ?? ""),
      submission_state: taskItem.submission_state ?? "not_started",
      due_date: toDateTimeLocalInput(taskItem.due_date),
      status: taskItem.status,
      priority: taskItem.priority,
      description: taskItem.description ?? "",
      link: taskItem.link ?? "",
      project_id: taskItem.project_id ?? "",
    });
    setModalOpen(true);
  }

  async function handleParseTaskWithAi(source: "modal" | "quick" = "modal") {
    const text = source === "quick" ? quickCapture : rawTaskText;
    if (!text.trim()) {
      toast.error(t.ai.parser.emptyInputToast);
      return;
    }
    setParsingTask(true);
    try {
      const parsed = await parseTaskFromText({
        rawText: text,
        courses,
        lang,
      });
      const matchedCourse = parsed.course_id
        ? courses.find((c) => c.id === parsed.course_id)
        : undefined;

      if (source === "quick") {
        setForm({
          ...emptyForm,
          title: parsed.title,
          course_id: matchedCourse ? matchedCourse.id : null,
          course: matchedCourse ? matchedCourse.name : "",
          source: parsed.source,
          priority: parsed.priority,
          due_date: parsed.due_date,
          description: parsed.description,
        });
        setQuickCapture("");
        setModalOpen(true);
      } else {
        setForm((prev) => ({
          ...prev,
          title: parsed.title || prev.title,
          course_id: matchedCourse ? matchedCourse.id : prev.course_id,
          course: matchedCourse ? matchedCourse.name : prev.course,
          source: parsed.source,
          priority: parsed.priority,
          due_date: parsed.due_date || prev.due_date,
          description: parsed.description || prev.description,
        }));
      }
      toast.success(t.ai.parser.parsedSuccessToast);
    } catch (err) {
      if (err instanceof AiServiceError && err.code === "NO_API_KEY") {
        toast.error(t.ai.noKeyHint);
      } else {
        toast.error(
          `${t.ai.genericError}: ${err instanceof Error ? err.message : ""}`
        );
      }
    } finally {
      setParsingTask(false);
    }
  }

  async function quickAddTask() {
    const title = quickCapture.trim();
    if (!title) {
      toast.error(t.tasks.quickAddEmptyToast);
      return;
    }
    if (!currentSemesterId) {
      toast.error(t.common.selectActiveSemesterFirst);
      return;
    }
    setQuickAdding(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error(t.common.sessionExpired);
        return;
      }

      const { data, error } = await supabase
        .from("tasks")
        .insert({
          user_id: user.id,
          semester_id: currentSemesterId,
          title,
          source: "personal",
          priority: "medium",
          status: "inbox",
          submission_state: "not_started",
          completed_at: null,
        })
        .select("*")
        .single();

      if (error) {
        toast.error(`${t.tasks.quickAddErr}: ${error.message}`);
        return;
      }

      if (data) setTasks((prev) => [...prev, data as Task]);
      setQuickCapture("");
      toast.success(t.tasks.quickAddedToast);
    } finally {
      setQuickAdding(false);
    }
  }

  async function saveTask(e: React.FormEvent) {
    e.preventDefault();
    const selectedCourseObj = courses.find((c) => c.id === form.course_id);

    const payload = {
      title: form.title.trim(),
      source: form.source,
      course: selectedCourseObj ? selectedCourseObj.name : null,
      course_id: form.course_id || null,
      submission_state: form.submission_state,
      due_date: form.due_date ? parseDeadline(form.due_date).toISOString() : null,
      status: form.status,
      priority: form.priority,
      description: form.description ? form.description.trim() : null,
      link: form.link ? form.link.trim() : null,
      project_id: form.project_id || null,
      semester_id: currentSemesterId,
      completed_at: form.status === "done" ? new Date().toISOString() : null,
    };

    if (form.id) {
      const { error } = await supabase
        .from("tasks")
        .update(payload)
        .eq("id", form.id);
      if (error) {
        toast.error(`${t.tasks.toastUpdateErr}: ${error.message}`);
        return;
      }
      toast.success(t.tasks.toastUpdated);
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error(t.common.sessionExpired);
        return;
      }
      const { error } = await supabase
        .from("tasks")
        .insert({ ...payload, user_id: user.id });
      if (error) {
        toast.error(`${t.tasks.toastAddErr}: ${error.message}`);
        return;
      }
      toast.success(t.tasks.toastAdded);
    }
    setModalOpen(false);
    load();
  }

  async function deleteTask(id: string) {
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) {
      toast.error(`${t.tasks.toastDeleteErr}: ${error.message}`);
      return;
    }
    toast.success(t.tasks.toastDeleted);
    load();
  }

  async function quickStatus(id: string, status: TaskStatus) {
    let snapshot: Task[] = [];
    const nextCompletedAt = status === "done" ? new Date().toISOString() : null;

    setTasks((prev) => {
      snapshot = prev;
      return prev.map((taskItem) =>
        taskItem.id === id
          ? { ...taskItem, status, completed_at: nextCompletedAt }
          : taskItem
      );
    });

    const { error } = await supabase
      .from("tasks")
      .update({ status, completed_at: nextCompletedAt })
      .eq("id", id);

    if (error) {
      setTasks(snapshot);
      toast.error(`${t.tasks.toastStatusErr}: ${error.message}`);
    }
  }

  async function quickSubmission(id: string, submission_state: SubmissionState) {
    const { error } = await supabase
      .from("tasks")
      .update({ submission_state })
      .eq("id", id);
    if (error) {
      toast.error(`${t.tasks.toastSubErr}: ${error.message}`);
      return;
    }
    load();
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t.tasks.pageTitle}
        description={t.tasks.pageDesc}
        action={
          <Button onClick={() => openCreate()} className="w-full sm:w-auto">
            <Plus size={15} /> {t.tasks.newTaskBtn}
          </Button>
        }
      />

      <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-2.5 sm:p-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            quickAddTask();
          }}
          className="flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          <div className="relative min-w-0 flex-1">
            <Sparkles
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-violet-400"
            />
            <Input
              value={quickCapture}
              onChange={(e) => setQuickCapture(e.target.value)}
              placeholder={t.tasks.quickCapturePlaceholder}
              className="!pl-9 !text-sm"
              aria-label={t.tasks.quickCapturePlaceholder}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <Button
              type="submit"
              disabled={quickAdding}
              className="min-h-10 !text-xs sm:min-h-0"
            >
              {quickAdding ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Plus size={13} />
              )}
              {t.tasks.quickAddBtn}
            </Button>

            <Button
              type="button"
              variant="secondary"
              disabled={parsingTask}
              onClick={() => handleParseTaskWithAi("quick")}
              className="min-h-10 !text-xs border-violet-500/40 bg-violet-900/30 text-violet-100 hover:bg-violet-800/50 sm:min-h-0"
              title={t.ai.parser.sectionDesc}
            >
              {parsingTask ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Sparkles size={13} className="text-violet-300" />
              )}
              {t.tasks.aiParseBtn}
            </Button>
          </div>
        </form>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        {/* Row 1 (Mobile): Full-width single-line 3-way View Switcher */}
        <SegmentedTabs
          value={view}
          onChange={setView}
          variant="subtle"
          size="sm"
          className="grid grid-cols-3 sm:flex w-full sm:w-auto gap-1"
          options={[
            {
              id: "list",
              label: t.tasks.views.list,
              mobileLabel: t.tasks.views.list,
              icon: <List size={14} />,
            },
            {
              id: "kanban",
              label: t.tasks.views.kanban,
              mobileLabel: "Kanban",
              icon: <Kanban size={14} />,
            },
            {
              id: "calendar",
              label: t.tasks.views.calendar,
              mobileLabel: t.tasks.views.calendar,
              icon: <CalendarDays size={14} />,
            },
          ]}
        />

        {/* Row 2 (Mobile): All Statuses & All Courses 50%:50% */}
        <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:items-center">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="!w-full sm:!w-auto !text-xs"
          >
            <option value="">{t.tasks.allStatuses}</option>
            {STATUS_IDS.map((id) => (
              <option key={id} value={id}>
                {t.taskStatuses[id]}
              </option>
            ))}
          </Select>

          <Select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="!w-full sm:!w-auto !text-xs"
          >
            <option value="">{t.tasks.allCourses}</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code ? `[${c.code}] ` : ""}{c.name}
              </option>
            ))}
          </Select>
        </div>

        <label className="flex items-center justify-end sm:justify-start gap-2 text-xs text-slate-400 cursor-pointer sm:ml-auto py-0.5">
          <input
            type="checkbox"
            checked={showDone}
            onChange={(e) => setShowDone(e.target.checked)}
            className="rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-blue-500"
          />
          <span>{t.tasks.showCompleted}</span>
        </label>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400 py-6">{t.tasks.loadingTasks}</p>
      ) : (
        <div key={view} className="kh-tab-enter">
          {view === "list" ? (
            <ListView
              tasks={filtered}
              projects={projects}
              courses={courses}
              lang={lang}
              t={t}
              onEdit={openEdit}
              onDelete={(id) => setConfirmDeleteId(id)}
              onStatus={quickStatus}
              onSubmission={quickSubmission}
            />
          ) : view === "kanban" ? (
            <KanbanView
              tasks={filtered}
              projects={projects}
              courses={courses}
              lang={lang}
              t={t}
              onEdit={openEdit}
              onStatus={quickStatus}
              onSubmission={quickSubmission}
            />
          ) : (
            <CalendarView
              tasks={calendarTasks}
              month={month}
              setMonth={setMonth}
              t={t}
              onEdit={openEdit}
              onAddOnDate={(dateKey) =>
                openCreate({ due_date: `${dateKey}T23:59` })
              }
            />
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? t.tasks.modalEditTitle : t.tasks.modalCreateTitle}
      >
        <form onSubmit={saveTask} className="space-y-3">
          {!form.id && (
            <div className="rounded-xl border border-violet-500/30 bg-violet-950/20 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-violet-200 flex items-center gap-1.5">
                    <Sparkles size={13} className="text-violet-400 shrink-0" />
                    {t.ai.parser.sectionTitle}
                  </p>
                  <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                    {t.ai.parser.sectionDesc}
                  </p>
                </div>
              </div>
              <Textarea
                rows={2}
                value={rawTaskText}
                onChange={(e) => setRawTaskText(e.target.value)}
                placeholder={t.ai.parser.placeholder}
                className="!text-xs"
              />
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleParseTaskWithAi("modal")}
                  disabled={parsingTask}
                  className="!text-xs !py-1 !px-2.5 border-violet-500/40 bg-violet-900/30 text-violet-100 hover:bg-violet-800/50"
                >
                  {parsingTask ? (
                    <>
                      <Loader2 size={12} className="animate-spin" /> {t.ai.parser.parsingBtn}
                    </>
                  ) : (
                    <>
                      <Sparkles size={12} className="text-violet-300" /> {t.ai.parser.parseBtn}
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          <Field label={t.tasks.fieldTitle}>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={t.tasks.titlePlaceholder}
              required
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t.tasks.fieldSource}>
              <Select
                value={form.source}
                onChange={(e) =>
                  setForm({ ...form, source: e.target.value as TaskSource })
                }
              >
                <option value="elearning">{t.taskSources.elearning}</option>
                <option value="dosen">{t.taskSources.dosenFull}</option>
                <option value="personal">{t.taskSources.personalFull}</option>
              </Select>
            </Field>

            <Field label={t.tasks.fieldSubmissionState}>
              <Select
                value={form.submission_state}
                onChange={(e) =>
                  setForm({
                    ...form,
                    submission_state: e.target.value as SubmissionState,
                  })
                }
              >
                <option value="not_started">{t.submissionStates.not_started}</option>
                <option value="drafting">{t.submissionStates.drafting}</option>
                <option value="ready_to_upload">{t.submissionStates.ready_to_upload}</option>
                <option value="submitted">{t.submissionStates.submitted}</option>
              </Select>
            </Field>
          </div>

          <Field label={t.tasks.fieldCourse}>
            <Select
              value={form.course_id ?? ""}
              onChange={(e) => {
                const cid = e.target.value;
                const c = courses.find((x) => x.id === cid);
                setForm({
                  ...form,
                  course_id: cid || null,
                  course: c ? c.name : "",
                });
              }}
            >
              <option value="">{t.tasks.generalCourseOption}</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code ? `[${c.code}] ` : ""}{c.name} ({c.credits} {t.common.sks})
                </option>
              ))}
            </Select>
          </Field>

          <Field label={t.tasks.fieldProject}>
            <Select
              value={form.project_id}
              onChange={(e) =>
                setForm({ ...form, project_id: e.target.value })
              }
            >
              <option value="">{t.tasks.noProjectOption}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t.tasks.fieldDueDate}>
              <Input
                type="datetime-local"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              />
            </Field>

            <Field label={t.tasks.fieldPriority}>
              <Select
                value={form.priority}
                onChange={(e) =>
                  setForm({ ...form, priority: e.target.value as Priority })
                }
              >
                <option value="low">{t.priorities.low}</option>
                <option value="medium">{t.priorities.medium}</option>
                <option value="high">{t.priorities.high}</option>
              </Select>
            </Field>
          </div>

          <Field label={t.tasks.fieldStatus}>
            <Select
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as TaskStatus })
              }
            >
              {STATUS_IDS.map((id) => (
                <option key={id} value={id}>
                  {t.taskStatuses[id]}
                </option>
              ))}
            </Select>
          </Field>

          <Field label={t.tasks.fieldDescription}>
            <Textarea
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder={t.tasks.descriptionPlaceholder}
            />
          </Field>

          <Field label={t.tasks.fieldLink}>
            <Input
              value={form.link}
              onChange={(e) => setForm({ ...form, link: e.target.value })}
              placeholder="https://lms.university.edu/mod/assign/view.php?id=..."
            />
          </Field>

          <div className="flex justify-between pt-2">
            {form.id ? (
              <Button
                type="button"
                variant="danger"
                onClick={() => {
                  const idToDelete = form.id!;
                  setModalOpen(false);
                  setConfirmDeleteId(idToDelete);
                }}
              >
                <Trash2 size={14} /> {t.common.delete}
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit">{t.tasks.saveTaskBtn}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title={t.tasks.deleteTitle}
        description={t.tasks.deleteDesc}
        confirmLabel={t.tasks.deleteBtn}
        onConfirm={async () => {
          if (confirmDeleteId) await deleteTask(confirmDeleteId);
        }}
      />
    </div>
  );
}

function fmtDate(d: string | null, lang: Lang, noDeadlineLabel: string) {
  if (!d) return noDeadlineLabel;
  return parseDeadline(d).toLocaleString(lang === "id" ? "id-ID" : "en-US", {
    timeZone: WIB_TIMEZONE,
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function isOverdue(taskItem: Task) {
  return taskItem.status !== "done" && isPastDeadline(taskItem.due_date);
}

function ListView({
  tasks,
  projects,
  courses,
  lang,
  t,
  onEdit,
  onDelete,
  onStatus,
  onSubmission,
}: {
  tasks: Task[];
  projects: Project[];
  courses: Course[];
  lang: Lang;
  t: I18nDictionary;
  onEdit: (taskItem: Task) => void;
  onDelete: (id: string) => void;
  onStatus: (id: string, s: TaskStatus) => void;
  onSubmission: (id: string, s: SubmissionState) => void;
}) {
  if (tasks.length === 0) return <EmptyState text={t.tasks.emptyTasks} />;

  return (
    <div className="space-y-2">
      {tasks.map((taskItem) => {
        const courseObj = resolveTaskCourse(taskItem, courses);
        const courseName = courseObj?.name ?? taskItem.course;
        const subState = taskItem.submission_state ?? "not_started";
        const subLabel = t.submissionStates[subState];
        const subColor = SUBMISSION_COLOR[subState];
        const safeElearningUrl = sanitizeUrl(courseObj?.elearning_url);
        const safeTaskLink = sanitizeUrl(taskItem.link);

        return (
          <Card
            key={taskItem.id}
            className={`flex flex-wrap items-center justify-between gap-3 border-l-4 min-w-0 max-w-full overflow-hidden ${
              taskItem.status === "done"
                ? "border-l-slate-700 opacity-60"
                : isOverdue(taskItem)
                ? "border-l-rose-500 bg-rose-950/20"
                : taskItem.priority === "high"
                ? "border-l-amber-500"
                : "border-l-blue-600"
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                <p
                  className={`text-sm font-semibold leading-snug break-words ${
                    taskItem.status === "done"
                      ? "text-slate-400 line-through"
                      : "text-slate-100"
                  }`}
                >
                  {taskItem.title}
                </p>
                <Badge color={PRIORITY_COLOR[taskItem.priority]}>
                  {t.priorities[taskItem.priority]}
                </Badge>
                {isOverdue(taskItem) && <Badge color="red">{t.tasks.overdueBadge}</Badge>}
                <Badge color={subColor}>{subLabel}</Badge>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400 min-w-0">
                <span className="font-medium text-slate-300">
                  {t.taskSources[taskItem.source]}
                </span>
                {courseName && (
                  <span className="font-medium text-slate-200 truncate">
                    • {courseObj?.code ? `[${courseObj.code}] ` : ""}{courseName}
                  </span>
                )}
                <span className="font-mono tabular-nums">
                  • {t.tasks.deadlinePrefix}: {fmtDate(taskItem.due_date, lang, t.common.noDeadline)}
                </span>
                {safeElearningUrl && (
                  <a
                    href={safeElearningUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:underline"
                  >
                    <ExternalLink size={11} /> {t.tasks.lmsMoodle}
                  </a>
                )}
                {safeTaskLink && (
                  <a
                    href={safeTaskLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:underline"
                  >
                    <UploadCloud size={11} /> {t.tasks.taskLink}
                  </a>
                )}
              </div>

              {taskItem.project_id && (
                <p className="mt-0.5 text-xs text-blue-400 font-medium">
                  {t.tasks.projectPrefix}:{" "}
                  {projects.find((p) => p.id === taskItem.project_id)?.name ??
                    t.tasks.associatedProject}
                </p>
              )}

              {taskItem.description && (
                <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                  {taskItem.description}
                </p>
              )}
            </div>

            <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:items-center gap-2 border-t border-slate-800/80 pt-2.5 mt-1 sm:border-0 sm:pt-0 sm:mt-0">
              <Select
                value={subState}
                onChange={(e) =>
                  onSubmission(taskItem.id, e.target.value as SubmissionState)
                }
                className="w-full sm:!w-auto !text-xs !py-1.5 sm:!py-1 font-medium"
                title={t.tasks.submissionTooltip}
              >
                <option value="not_started">{t.submissionStates.not_started}</option>
                <option value="drafting">{t.submissionStates.drafting}</option>
                <option value="ready_to_upload">{t.submissionStates.ready_to_upload}</option>
                <option value="submitted">{t.submissionStates.submitted}</option>
              </Select>

              <div className="flex items-center justify-between sm:justify-end gap-2">
                <Select
                  value={taskItem.status}
                  onChange={(e) =>
                    onStatus(taskItem.id, e.target.value as TaskStatus)
                  }
                  className="flex-1 sm:flex-initial sm:!w-auto !text-xs !py-1.5 sm:!py-1 font-medium"
                >
                  {STATUS_IDS.map((id) => (
                    <option key={id} value={id}>
                      {t.taskStatuses[id]}
                    </option>
                  ))}
                </Select>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => onEdit(taskItem)}
                    className="rounded-lg p-1.5 sm:p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer"
                    title={t.tasks.editTaskTitle}
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    onClick={() => onDelete(taskItem.id)}
                    className="rounded-lg p-1.5 sm:p-1 text-slate-400 hover:bg-rose-950/40 hover:text-rose-400 transition cursor-pointer"
                    title={t.tasks.deleteTaskTitle}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function KanbanView({
  tasks,
  courses,
  lang,
  t,
  onEdit,
  onStatus,
  onSubmission,
}: {
  tasks: Task[];
  projects: Project[];
  courses: Course[];
  lang: Lang;
  t: I18nDictionary;
  onEdit: (taskItem: Task) => void;
  onStatus: (id: string, s: TaskStatus) => void;
  onSubmission: (id: string, s: SubmissionState) => void;
}) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  function handleDrop(colId: TaskStatus) {
    if (draggingId) {
      const dragged = tasks.find((taskItem) => taskItem.id === draggingId);
      if (dragged && dragged.status !== colId) onStatus(draggingId, colId);
    }
    setDraggingId(null);
    setDragOverCol(null);
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-blue-950/50 border border-blue-500/20 text-[11px] text-blue-300">
        <span className="sm:hidden flex items-center gap-1.5 font-medium">
          {t.tasks.kanbanSwipeGuide}
        </span>
        <span className="hidden sm:inline flex items-center gap-1.5 font-medium">
          {t.tasks.kanbanDndHint}
        </span>
        <span className="font-mono text-[10px] text-blue-400 font-bold shrink-0">
          {t.tasks.kanbanColumnsCount}
        </span>
      </div>

      <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-3 -mx-3.5 px-3.5 no-scrollbar sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-5">
        {STATUS_IDS.map((colId) => {
          const items = tasks.filter((taskItem) => taskItem.status === colId);
          const isDragTarget = dragOverCol === colId;
          return (
            <div
              key={colId}
              className={`min-w-[82vw] sm:min-w-0 shrink-0 snap-center rounded-xl transition ${
                isDragTarget
                  ? "bg-blue-950/30 ring-2 ring-blue-500/50"
                  : "ring-0"
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (dragOverCol !== colId) setDragOverCol(colId);
              }}
              onDragLeave={(e) => {
                if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
                setDragOverCol((prev) => (prev === colId ? null : prev));
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleDrop(colId);
              }}
            >
              <p className="mb-2 px-1 pt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                {t.taskStatuses[colId]}{" "}
                <span className="text-slate-400 font-mono tabular-nums">({items.length})</span>
              </p>
              <div className="space-y-2 min-h-20 px-1 pb-1">
                {items.map((taskItem) => {
                  const courseObj = resolveTaskCourse(taskItem, courses);
                  const courseName = courseObj?.name ?? taskItem.course;
                  const subState = taskItem.submission_state ?? "not_started";
                  const subLabel = t.submissionStates[subState];
                  const subColor = SUBMISSION_COLOR[subState];

                  return (
                    <Card
                      key={taskItem.id}
                      interactive
                      className={`cursor-pointer !p-3 hover:border-slate-700 transition ${
                        draggingId === taskItem.id ? "opacity-50" : ""
                      }`}
                    >
                      <div
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", taskItem.id);
                          setDraggingId(taskItem.id);
                        }}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDragOverCol(null);
                        }}
                        onClick={() => onEdit(taskItem)}
                        className="active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-1">
                          <p className="text-sm font-semibold text-slate-100 leading-snug break-words">
                            {taskItem.title}
                          </p>
                          <Badge color={PRIORITY_COLOR[taskItem.priority]}>
                            {t.priorities[taskItem.priority]}
                          </Badge>
                        </div>

                        <p className="mt-1 text-xs text-slate-400 font-medium truncate">
                          {courseObj?.code ? `[${courseObj.code}] ` : ""}
                          {courseName || t.taskSources[taskItem.source]}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-1">
                          <Badge color={subColor}>{subLabel}</Badge>
                          {isOverdue(taskItem) && (
                            <Badge color="red">{t.tasks.overdueBadge}</Badge>
                          )}
                        </div>

                        <p className="mt-1.5 text-[11px] text-slate-400 font-mono tabular-nums">
                          {fmtDate(taskItem.due_date, lang, t.common.noDeadline)}
                        </p>

                        {taskItem.description && (
                          <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                            {taskItem.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                        <button
                          className="text-[11px] font-medium text-blue-400 hover:underline cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            const nextSub: SubmissionState =
                              taskItem.submission_state === "submitted"
                                ? "not_started"
                                : taskItem.submission_state === "ready_to_upload"
                                ? "submitted"
                                : taskItem.submission_state === "drafting"
                                ? "ready_to_upload"
                                : "drafting";
                            onSubmission(taskItem.id, nextSub);
                          }}
                        >
                          {t.tasks.cycleSubmission}
                        </button>

                        {colId !== "done" && (
                          <button
                            className="text-[11px] font-semibold text-slate-300 hover:text-white hover:underline cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              const nextId = STATUS_IDS[STATUS_IDS.indexOf(colId) + 1];
                              if (nextId) onStatus(taskItem.id, nextId);
                            }}
                          >
                            {t.tasks.advanceBtn}
                          </button>
                        )}
                      </div>
                    </Card>
                  );
                })}
                {items.length === 0 && (
                  <p className="rounded-lg border border-dashed border-slate-800 py-4 text-center text-xs text-slate-400">
                    {t.tasks.emptyColumn}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}


function CalendarView({
  tasks,
  month,
  setMonth,
  t,
  onEdit,
  onAddOnDate,
}: {
  tasks: Task[];
  month: Date;
  setMonth: (d: Date) => void;
  t: I18nDictionary;
  onEdit: (taskItem: Task) => void;
  onAddOnDate: (dateKey: string) => void;
}) {
  const year = month.getFullYear();
  const m = month.getMonth();
  const firstDay = new Date(year, m, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, m + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const [selectedDate, setSelectedDate] = useState<string | null>(() => {
    const todayKey = getWibDateKey();
    const monthKey = `${year}-${String(m + 1).padStart(2, "0")}`;
    return todayKey.slice(0, 7) === monthKey ? todayKey : null;
  });

  function dateKey(day: number) {
    return `${year}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  function changeMonth(delta: number) {
    setSelectedDate(null);
    setMonth(new Date(year, m + delta, 1));
  }

  const byDay: Record<number, Task[]> = {};
  tasks.forEach((taskItem) => {
    if (!taskItem.due_date) return;
    const wibLocal = toDateTimeLocalInput(parseDeadline(taskItem.due_date).toISOString());
    if (!wibLocal) return;
    const [yStr, mStr, dStr] = wibLocal.slice(0, 10).split("-");
    const dy = Number(yStr);
    const dm = Number(mStr) - 1;
    const dd = Number(dStr);
    if (dy === year && dm === m) {
      byDay[dd] = byDay[dd] || [];
      byDay[dd].push(taskItem);
    }
  });

  const selectedDayTasks = selectedDate
    ? byDay[Number(selectedDate.slice(8, 10))] ?? []
    : [];

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button
          onClick={() => changeMonth(-1)}
          className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          aria-label={t.tasks.prevMonthAria}
        >
          <ChevronLeft size={16} />
        </button>
        <p className="text-sm font-semibold text-slate-100">{formatMonthLabel(month)}</p>
        <button
          onClick={() => changeMonth(1)}
          className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          aria-label={t.tasks.nextMonthAria}
        >
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
        {t.weekdaysShort.map((d) => (
          <div key={d} className="min-w-0 truncate">{d}</div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (!day) {
            return <div key={i} className="min-h-16 rounded-lg border border-transparent" />;
          }
          const key = dateKey(day);
          const isSelected = selectedDate === key;
          return (
            <div
              key={i}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={key}
              onClick={() => setSelectedDate(key)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedDate(key);
                }
              }}
              className={`min-h-16 min-w-0 overflow-hidden cursor-pointer rounded-lg border p-1 text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
                isSelected
                  ? "border-blue-500 bg-blue-950/40 ring-1 ring-blue-500/50"
                  : "border-slate-800 bg-[#0B1120] hover:border-slate-700"
              }`}
            >
              <p
                className={`mb-0.5 font-bold font-mono tabular-nums ${
                  isSelected ? "text-blue-300" : "text-slate-400"
                }`}
              >
                {day}
              </p>
              <div className="space-y-0.5">
                {(byDay[day] ?? []).slice(0, 3).map((taskItem) => (
                  <button
                    key={taskItem.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(taskItem);
                    }}
                    className={`block w-full truncate rounded px-1 py-0.5 text-left text-[10px] transition cursor-pointer ${
                      taskItem.status === "done"
                        ? "bg-slate-800/70 text-slate-400 line-through"
                        : "bg-blue-950/70 text-blue-300 border border-blue-500/20 font-medium hover:bg-blue-900/60"
                    }`}
                  >
                    {taskItem.status === "done" && (
                      <Check size={10} className="inline mr-0.5 shrink-0" />
                    )}
                    {taskItem.title}
                  </button>
                ))}
                {(byDay[day]?.length ?? 0) > 3 && (
                  <p className="text-[10px] text-slate-400 font-mono tabular-nums">
                    {t.tasks.moreTasks((byDay[day]?.length ?? 0) - 3)}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl border border-slate-800 bg-[#0F172A] p-3">
        <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-semibold text-slate-200">
            {t.tasks.selectedAgendaTitle}
            {selectedDate ? (
              <span className="ml-1.5 font-mono text-[11px] text-blue-300">{selectedDate}</span>
            ) : null}
          </p>
          <Button
            variant="secondary"
            disabled={!selectedDate}
            onClick={() => {
              if (selectedDate) onAddOnDate(selectedDate);
            }}
            className="min-h-10 w-full !text-xs sm:min-h-0 sm:w-auto"
          >
            <Plus size={13} /> {t.tasks.addTaskOnDateBtn}
          </Button>
        </div>

        {selectedDayTasks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-800 px-3 py-3 text-center text-xs text-slate-400">
            {t.tasks.selectedAgendaEmpty}
          </p>
        ) : (
          <div className="space-y-1.5">
            {selectedDayTasks.map((taskItem) => (
              <button
                key={taskItem.id}
                onClick={() => onEdit(taskItem)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition cursor-pointer ${
                  taskItem.status === "done"
                    ? "border-slate-800 bg-slate-900/50 text-slate-400"
                    : "border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-700"
                }`}
              >
                <span className={`min-w-0 truncate text-xs ${taskItem.status === "done" ? "line-through" : ""}`}>
                  {taskItem.title}
                </span>
                <Badge color={taskItem.status === "done" ? "emerald" : "zinc"}>
                  {t.taskStatuses[taskItem.status]}
                </Badge>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

