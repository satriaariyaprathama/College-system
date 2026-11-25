"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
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
import { formatMonthLabel, isPastDeadline, parseDeadline, toDateTimeLocalInput } from "@/lib/date";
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
} from "lucide-react";

const STATUSES: { id: TaskStatus; label: string }[] = [
  { id: "inbox", label: "Inbox" },
  { id: "planned", label: "Planned" },
  { id: "in_progress", label: "In Progress" },
  { id: "review", label: "Review" },
  { id: "done", label: "Done" },
];

const SOURCE_LABEL: Record<TaskSource, string> = {
  elearning: "E-Learning LMS",
  dosen: "Lecturer",
  personal: "Personal",
};

const PRIORITY_COLOR: Record<Priority, "zinc" | "amber" | "red"> = {
  low: "zinc",
  medium: "amber",
  high: "red",
};

const SUBMISSION_CONFIG: Record<
  SubmissionState,
  { label: string; color: "zinc" | "amber" | "indigo" | "emerald" }
> = {
  not_started: { label: "Not Started", color: "zinc" },
  drafting: { label: "Drafting", color: "amber" },
  ready_to_upload: { label: "Ready to Upload", color: "indigo" },
  submitted: { label: "Submitted", color: "emerald" },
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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  async function load() {
    setLoading(true);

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
    return tasks.filter((t) => {
      if (t.status === "done" && !showDone) return false;
      if (statusFilter && t.status !== statusFilter) return false;
      if (courseFilter) {
        const matched = resolveTaskCourse(t, courses);
        const resolvedId = matched?.id ?? t.course_id;
        const resolvedName = matched?.name ?? t.course;
        if (resolvedId !== courseFilter && resolvedName !== courseFilter) {
          return false;
        }
      }
      return true;
    });
  }, [tasks, statusFilter, courseFilter, showDone, courses]);

  const calendarTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (t.status === "done" && !showDone) return false;
      if (statusFilter && t.status !== statusFilter) return false;
      if (courseFilter) {
        const matched = resolveTaskCourse(t, courses);
        const resolvedId = matched?.id ?? t.course_id;
        const resolvedName = matched?.name ?? t.course;
        if (resolvedId !== courseFilter && resolvedName !== courseFilter) {
          return false;
        }
      }
      return true;
    });
  }, [tasks, statusFilter, courseFilter, showDone, courses]);

  function openCreate() {
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(t: Task) {
    const matched = resolveTaskCourse(t, courses);
    setForm({
      id: t.id,
      title: t.title,
      source: t.source,
      course: matched ? matched.name : (t.course ?? ""),
      course_id: matched ? matched.id : (t.course_id ?? ""),
      submission_state: t.submission_state ?? "not_started",
      due_date: toDateTimeLocalInput(t.due_date),
      status: t.status,
      priority: t.priority,
      description: t.description ?? "",
      link: t.link ?? "",
      project_id: t.project_id ?? "",
    });
    setModalOpen(true);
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
        toast.error(`Gagal memperbarui tugas: ${error.message}`);
        return;
      }
      toast.success("Tugas berhasil diperbarui.");
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Sesi berakhir. Silakan login kembali.");
        return;
      }
      const { error } = await supabase
        .from("tasks")
        .insert({ ...payload, user_id: user.id });
      if (error) {
        toast.error(`Gagal menambah tugas: ${error.message}`);
        return;
      }
      toast.success("Tugas baru ditambahkan.");
    }
    setModalOpen(false);
    load();
  }

  async function deleteTask(id: string) {
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) {
      toast.error(`Gagal menghapus tugas: ${error.message}`);
      return;
    }
    toast.success("Tugas dihapus.");
    load();
  }

  async function quickStatus(id: string, status: TaskStatus) {
    const { error } = await supabase
      .from("tasks")
      .update({
        status,
        completed_at: status === "done" ? new Date().toISOString() : null,
      })
      .eq("id", id);
    if (error) {
      toast.error(`Gagal mengubah status: ${error.message}`);
      return;
    }
    load();
  }

  async function quickSubmission(id: string, submission_state: SubmissionState) {
    const { error } = await supabase
      .from("tasks")
      .update({ submission_state })
      .eq("id", id);
    if (error) {
      toast.error(`Gagal mengubah status pengumpulan: ${error.message}`);
      return;
    }
    load();
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Tasks & Assignment Command Deck"
        description="Integrated assignment tracking, LMS upload workflow radar, and course deliverables."
        action={
          <Button onClick={openCreate}>
            <Plus size={15} /> New Task
          </Button>
        }
      />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        {/* Row 1 (Mobile): View Switcher (List | Kanban | Calendar) + Show Completed checkbox */}
        <div className="flex items-center justify-between gap-2 sm:justify-start">
          <div className="flex rounded-lg bg-slate-900 border border-slate-800 p-1 text-xs">
            {[
              { id: "list", icon: List },
              { id: "kanban", icon: Kanban },
              { id: "calendar", icon: CalendarDays },
            ].map((v) => (
              <button
                key={v.id}
                onClick={() => setView(v.id as typeof view)}
                className={`flex items-center gap-1 rounded-md px-3 py-1.5 font-medium capitalize transition cursor-pointer ${
                  view === v.id
                    ? "bg-slate-800 text-slate-100 shadow-xs font-semibold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <v.icon size={14} /> {v.id}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer sm:hidden">
            <input
              type="checkbox"
              checked={showDone}
              onChange={(e) => setShowDone(e.target.checked)}
              className="rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-blue-500"
            />
            Show Completed
          </label>
        </div>

        {/* Row 2 (Mobile): All Statuses & All Courses 50%:50% */}
        <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:items-center">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="!w-full sm:!w-auto !text-xs"
          >
            <option value="">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>

          <Select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="!w-full sm:!w-auto !text-xs"
          >
            <option value="">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code ? `[${c.code}] ` : ""}{c.name}
              </option>
            ))}
          </Select>
        </div>

        <label className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer ml-auto">
          <input
            type="checkbox"
            checked={showDone}
            onChange={(e) => setShowDone(e.target.checked)}
            className="rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-blue-500"
          />
          Show Completed
        </label>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400 py-6">Loading tasks...</p>
      ) : view === "list" ? (
        <ListView
          tasks={filtered}
          projects={projects}
          courses={courses}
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
          onEdit={openEdit}
          onStatus={quickStatus}
          onSubmission={quickSubmission}
        />
      ) : (
        <CalendarView
          tasks={calendarTasks}
          month={month}
          setMonth={setMonth}
          onEdit={openEdit}
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Edit Task" : "New Task"}
      >
        <form onSubmit={saveTask} className="space-y-3">
          <Field label="Task Title / Name">
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Assignment 3 - Relational Schema Design"
              required
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Task Source">
              <Select
                value={form.source}
                onChange={(e) =>
                  setForm({ ...form, source: e.target.value as TaskSource })
                }
              >
                <option value="elearning">E-Learning LMS</option>
                <option value="dosen">Direct Lecturer / In-Class</option>
                <option value="personal">Personal / Independent</option>
              </Select>
            </Field>

            <Field label="Submission State">
              <Select
                value={form.submission_state}
                onChange={(e) =>
                  setForm({
                    ...form,
                    submission_state: e.target.value as SubmissionState,
                  })
                }
              >
                <option value="not_started">Not Started</option>
                <option value="drafting">Drafting (In Progress)</option>
                <option value="ready_to_upload">Ready to Upload</option>
                <option value="submitted">Submitted (Uploaded)</option>
              </Select>
            </Field>
          </div>

          <Field label="Course (Academic Catalog)">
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
              <option value="">General / Non-Course Task</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code ? `[${c.code}] ` : ""}{c.name} ({c.credits} SKS)
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Project (Optional)">
            <Select
              value={form.project_id}
              onChange={(e) =>
                setForm({ ...form, project_id: e.target.value })
              }
            >
              <option value="">Not linked to a project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Due Date / Deadline">
              <Input
                type="datetime-local"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              />
            </Field>

            <Field label="Priority">
              <Select
                value={form.priority}
                onChange={(e) =>
                  setForm({ ...form, priority: e.target.value as Priority })
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
            </Field>
          </div>

          <Field label="Task Status">
            <Select
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as TaskStatus })
              }
            >
              {STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Description / Assignment Prompt">
            <Textarea
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Assignment instructions, submission format (PDF/ZIP)..."
            />
          </Field>

          <Field label="E-Learning / Resource Link">
            <Input
              value={form.link}
              onChange={(e) => setForm({ ...form, link: e.target.value })}
              placeholder="https://elearning.uad.ac.id/mod/assign/view.php?id=..."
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
                <Trash2 size={14} /> Delete
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit">Save Task</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title="Hapus Tugas"
        description="Tugas yang dihapus tidak dapat dikembalikan."
        confirmLabel="Ya, Hapus Tugas"
        onConfirm={async () => {
          if (confirmDeleteId) await deleteTask(confirmDeleteId);
        }}
      />
    </div>
  );
}

function fmtDate(d: string | null) {
  if (!d) return "No deadline";
  return new Date(d).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function isOverdue(t: Task) {
  return t.status !== "done" && isPastDeadline(t.due_date);
}

function ListView({
  tasks,
  projects,
  courses,
  onEdit,
  onDelete,
  onStatus,
  onSubmission,
}: {
  tasks: Task[];
  projects: Project[];
  courses: Course[];
  onEdit: (t: Task) => void;
  onDelete: (id: string) => void;
  onStatus: (id: string, s: TaskStatus) => void;
  onSubmission: (id: string, s: SubmissionState) => void;
}) {
  if (tasks.length === 0) return <EmptyState text="No tasks found." />;

  return (
    <div className="space-y-2">
      {tasks.map((t) => {
        const courseObj = resolveTaskCourse(t, courses);
        const courseName = courseObj?.name ?? t.course;
        const subConfig =
          SUBMISSION_CONFIG[t.submission_state ?? "not_started"];

        return (
          <Card
            key={t.id}
            className={`flex flex-wrap items-center justify-between gap-3 border-l-4 min-w-0 max-w-full overflow-hidden ${
              t.status === "done"
                ? "border-l-slate-700 opacity-60"
                : isOverdue(t)
                ? "border-l-rose-500 bg-rose-950/20"
                : t.priority === "high"
                ? "border-l-amber-500"
                : "border-l-blue-600"
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <p
                  className={`truncate text-sm font-semibold ${
                    t.status === "done"
                      ? "text-slate-400 line-through"
                      : "text-slate-100"
                  }`}
                >
                  {t.title}
                </p>
                <Badge color={PRIORITY_COLOR[t.priority]}>{t.priority}</Badge>
                {isOverdue(t) && <Badge color="red">Overdue</Badge>}
                <Badge color={subConfig.color}>{subConfig.label}</Badge>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400 min-w-0">
                <span className="font-medium text-slate-300">
                  {SOURCE_LABEL[t.source]}
                </span>
                {courseName && (
                  <span className="font-medium text-slate-200 truncate">
                    • {courseObj?.code ? `[${courseObj.code}] ` : ""}{courseName}
                  </span>
                )}
                <span className="font-mono tabular-nums">• Deadline: {fmtDate(t.due_date)}</span>
                {courseObj?.elearning_url && (
                  <a
                    href={courseObj.elearning_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:underline"
                  >
                    <ExternalLink size={11} /> LMS Moodle
                  </a>
                )}
                {t.link && (
                  <a
                    href={t.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-slate-600 hover:underline"
                  >
                    <UploadCloud size={11} /> Task Link
                  </a>
                )}
              </div>

              {t.project_id && (
                <p className="mt-0.5 text-xs text-blue-600 font-medium">
                  Project:{" "}
                  {projects.find((p) => p.id === t.project_id)?.name ??
                    "Associated Project"}
                </p>
              )}

              {t.description && (
                <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                  {t.description}
                </p>
              )}
            </div>

            <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2 border-t border-slate-800/80 pt-2.5 mt-1 sm:border-0 sm:pt-0 sm:mt-0">
              {/* Submission switcher quick button */}
              <Select
                value={t.submission_state ?? "not_started"}
                onChange={(e) =>
                  onSubmission(t.id, e.target.value as SubmissionState)
                }
                className="!w-auto !text-xs !py-1 font-medium"
                title="Submission Workflow State"
              >
                <option value="not_started">Not Started</option>
                <option value="drafting">Drafting</option>
                <option value="ready_to_upload">Ready to Upload</option>
                <option value="submitted">Submitted</option>
              </Select>

              {/* Status task */}
              <Select
                value={t.status}
                onChange={(e) =>
                  onStatus(t.id, e.target.value as TaskStatus)
                }
                className="!w-auto !text-xs !py-1 font-medium"
              >
                {STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </Select>

              <button
                onClick={() => onEdit(t)}
                className="p-1 text-slate-400 hover:text-slate-200 transition cursor-pointer"
                title="Edit Task"
              >
                <Pencil size={15} />
              </button>

              <button
                onClick={() => onDelete(t.id)}
                className="p-1 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                title="Delete Task"
              >
                <Trash2 size={15} />
              </button>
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
  onEdit,
  onStatus,
  onSubmission,
}: {
  tasks: Task[];
  projects: Project[];
  courses: Course[];
  onEdit: (t: Task) => void;
  onStatus: (id: string, s: TaskStatus) => void;
  onSubmission: (id: string, s: SubmissionState) => void;
}) {
  return (
    <div className="space-y-2.5">
      {/* Mobile Swipe Guide Banner */}
      <div className="flex sm:hidden items-center justify-between px-3 py-1.5 rounded-lg bg-blue-950/50 border border-blue-500/20 text-[11px] text-blue-300">
        <span className="flex items-center gap-1.5 font-medium">
          Swipe left/right to navigate status columns →
        </span>
        <span className="font-mono text-[10px] text-blue-400 font-bold shrink-0">
          5 Columns
        </span>
      </div>

      <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-3 -mx-3.5 px-3.5 no-scrollbar sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-5">
        {STATUSES.map((col) => {
          const items = tasks.filter((t) => t.status === col.id);
          return (
            <div key={col.id} className="min-w-[82vw] sm:min-w-0 shrink-0 snap-center">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                {col.label}{" "}
                <span className="text-slate-500 font-mono tabular-nums">({items.length})</span>
              </p>
              <div className="space-y-2">
                {items.map((t) => {
                  const courseObj = resolveTaskCourse(t, courses);
                  const courseName = courseObj?.name ?? t.course;
                  const subConfig =
                    SUBMISSION_CONFIG[t.submission_state ?? "not_started"];

                  return (
                    <Card key={t.id} className="cursor-pointer !p-3 hover:border-slate-700 transition">
                      <div onClick={() => onEdit(t)}>
                        <div className="flex items-start justify-between gap-1">
                          <p className="text-sm font-semibold text-slate-100 leading-snug break-words">
                            {t.title}
                          </p>
                          <Badge color={PRIORITY_COLOR[t.priority]}>
                            {t.priority}
                          </Badge>
                        </div>

                        <p className="mt-1 text-xs text-slate-400 font-medium truncate">
                          {courseObj?.code ? `[${courseObj.code}] ` : ""}{courseName || SOURCE_LABEL[t.source]}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-1">
                          <Badge color={subConfig.color}>
                            {subConfig.label}
                          </Badge>
                          {isOverdue(t) && <Badge color="red">Overdue</Badge>}
                        </div>

                        <p className="mt-1.5 text-[11px] text-slate-400 font-mono tabular-nums">
                          {fmtDate(t.due_date)}
                        </p>

                        {t.description && (
                          <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                            {t.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                        <button
                          className="text-[11px] font-medium text-blue-400 hover:underline cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            const nextSub: SubmissionState =
                              t.submission_state === "submitted"
                                ? "not_started"
                                : t.submission_state === "ready_to_upload"
                                ? "submitted"
                                : t.submission_state === "drafting"
                                ? "ready_to_upload"
                                : "drafting";
                            onSubmission(t.id, nextSub);
                          }}
                        >
                          Cycle Submission
                        </button>

                        {col.id !== "done" && (
                          <button
                            className="text-[11px] font-semibold text-slate-300 hover:text-white hover:underline cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              const next =
                                STATUSES[
                                  STATUSES.findIndex((s) => s.id === col.id) + 1
                                ];
                              if (next) onStatus(t.id, next.id);
                            }}
                          >
                            Advance →
                          </button>
                        )}
                      </div>
                    </Card>
                  );
                })}
                {items.length === 0 && (
                  <p className="rounded-lg border border-dashed border-slate-800 py-4 text-center text-xs text-slate-500">
                    Empty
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
  onEdit,
}: {
  tasks: Task[];
  month: Date;
  setMonth: (d: Date) => void;
  onEdit: (t: Task) => void;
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

  const byDay: Record<number, Task[]> = {};
  tasks.forEach((t) => {
    if (!t.due_date) return;
    const d = new Date(t.due_date);
    if (d.getFullYear() === year && d.getMonth() === m) {
      byDay[d.getDate()] = byDay[d.getDate()] || [];
      byDay[d.getDate()].push(t);
    }
  });

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button
          onClick={() => setMonth(new Date(year, m - 1, 1))}
          className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          aria-label="Previous Month"
        >
          <ChevronLeft size={16} />
        </button>
        <p className="text-sm font-semibold text-slate-100">{formatMonthLabel(month)}</p>
        <button
          onClick={() => setMonth(new Date(year, m + 1, 1))}
          className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          aria-label="Next Month"
        >
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((day, i) => (
          <div
            key={i}
            className={`min-h-16 rounded-lg border p-1 text-xs transition ${
              day ? "border-slate-800 bg-[#0B1120]" : "border-transparent"
            }`}
          >
            {day && (
              <>
                <p className="mb-0.5 font-bold text-slate-400 font-mono tabular-nums">{day}</p>
                <div className="space-y-0.5">
                  {(byDay[day] ?? []).slice(0, 3).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => onEdit(t)}
                      className={`block w-full truncate rounded px-1 py-0.5 text-left text-[10px] transition cursor-pointer ${
                        t.status === "done"
                          ? "bg-slate-800/70 text-slate-500 line-through"
                          : "bg-blue-950/70 text-blue-300 border border-blue-500/20 font-medium hover:bg-blue-900/60"
                      }`}
                    >
                      {t.status === "done" ? "✓ " : ""}
                      {t.title}
                    </button>
                  ))}
                  {(byDay[day]?.length ?? 0) > 3 && (
                    <p className="text-[10px] text-slate-400 font-mono tabular-nums">
                      +{byDay[day].length - 3} more
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
