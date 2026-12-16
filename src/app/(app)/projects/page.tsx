"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
  SlideOver,
  Textarea,
  useToast,
} from "@/components/ui";
import type {
  Project,
  ProjectStatus,
  PortfolioStatus,
  Task,
  TaskStatus,
  ProjectUpdate,
  Course,
} from "@/lib/types";
import { sanitizeUrl } from "@/lib/utils";
import { getWibDateKey, WIB_TIMEZONE } from "@/lib/date";
import { Plus, Pencil, Trash2, Link as LinkIcon, X, FolderKanban, Star, CheckSquare, Square, Loader2, Sparkles } from "lucide-react";
import PortfolioShowcaseTab from "./components/PortfolioShowcaseTab";

const STATUS_META: {
  id: ProjectStatus;
  color: "zinc" | "indigo" | "amber" | "emerald";
}[] = [
  { id: "idea", color: "zinc" },
  { id: "planned", color: "amber" },
  { id: "in_progress", color: "indigo" },
  { id: "completed", color: "emerald" },
  { id: "archived", color: "zinc" },
];

const emptyForm = {
  id: "" as string | null,
  name: "",
  category: "",
  description: "",
  status: "idea" as ProjectStatus,
  start_date: "",
  target_date: "",
  related_course: "",
  link: "",
  notes: "",
  portfolio_status: "no" as PortfolioStatus,
};

export default function ProjectsPage() {
  const { t } = useLanguage();
  return (
    <Suspense fallback={<p className="text-sm text-slate-400 py-6">{t.projects.loadingPage}</p>}>
      <ProjectsContent />
    </Suspense>
  );
}

function ProjectsContent() {
  const supabase = createClient();
  const toast = useToast();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "portfolio" ? "portfolio" : "projects";

  const { currentSemesterId } = useSemesters();
  const { lang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<"projects" | "portfolio">(initialTab);
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<string | null>(null);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "projects" || tabParam === "portfolio") {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const [items, setItems] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [updates, setUpdates] = useState<ProjectUpdate[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const [form, setForm] = useState(emptyForm);

  const [updateDate, setUpdateDate] = useState(() => getWibDateKey());
  const [updateContent, setUpdateContent] = useState("");
  const [quickTaskTitle, setQuickTaskTitle] = useState("");
  const [quickTaskBusy, setQuickTaskBusy] = useState(false);

  async function load() {
    setLoading(true);

    let projectQuery = supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });

    let taskQuery = supabase
      .from("tasks")
      .select("*")
      .order("due_date", { ascending: true, nullsFirst: false });

    let courseQuery = supabase
      .from("courses")
      .select("*")
      .order("name", { ascending: true });

    if (currentSemesterId) {
      projectQuery = projectQuery.eq("semester_id", currentSemesterId);
      taskQuery = taskQuery.eq("semester_id", currentSemesterId);
      courseQuery = courseQuery.eq("semester_id", currentSemesterId);
    }

    const [
      { data: projectData, error: projErr },
      { data: taskData, error: taskErr },
      { data: courseData, error: courseErr },
    ] = await Promise.all([projectQuery, taskQuery, courseQuery]);

    if (projErr) console.error("Failed to load projects:", projErr);
    if (taskErr) console.error("Failed to load tasks:", taskErr);
    if (courseErr) console.error("Failed to load courses:", courseErr);

    setItems((projectData as Project[]) ?? []);
    setTasks((taskData as Task[]) ?? []);
    setCourses((courseData as Course[]) ?? []);
    setLoading(false);
  }

  async function loadUpdates(projectId: string) {
    const { data, error: updateErr } = await supabase
      .from("project_updates")
      .select("*")
      .eq("project_id", projectId)
      .order("update_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (updateErr) console.error("Failed to load project updates:", updateErr);

    setUpdates((data as ProjectUpdate[]) ?? []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSemesterId]);

  const filtered = statusFilter
    ? items.filter((item) => item.status === statusFilter)
    : items;

  function getProjectTasks(projectId: string) {
    return tasks.filter((task) => task.project_id === projectId);
  }

  function getProgress(projectId: string) {
    const related = getProjectTasks(projectId);
    const total = related.length;
    const done = related.filter((task) => task.status === "done").length;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);

    return { total, done, percent };
  }

  function openCreate() {
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(project: Project) {
    // Case-insensitive matching for legacy string against course catalog
    const existingCourseStr = (project.related_course ?? "").trim();
    const matchedCourse = courses.find(
      (c) => c.name.trim().toLowerCase() === existingCourseStr.toLowerCase()
    );
    const resolvedCourse = matchedCourse ? matchedCourse.name : existingCourseStr;

    setForm({
      id: project.id,
      name: project.name,
      category: project.category ?? "",
      description: project.description ?? "",
      status: project.status,
      start_date: project.start_date ?? "",
      target_date: project.target_date ?? "",
      related_course: resolvedCourse,
      link: project.link ?? "",
      notes: project.notes ?? "",
      portfolio_status: project.portfolio_status,
    });

    setModalOpen(true);
  }

  async function openDetail(project: Project) {
    setSelectedProject(project);
    setUpdates([]);
    setUpdateContent("");
    setQuickTaskTitle("");
    setUpdateDate(getWibDateKey());
    setDetailOpen(true);
    await loadUpdates(project.id);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();

    const payload = {
      name: form.name,
      category: form.category || null,
      description: form.description || null,
      status: form.status,
      start_date: form.start_date || null,
      target_date: form.target_date || null,
      related_course: form.related_course || null,
      link: form.link || null,
      notes: form.notes || null,
      portfolio_status: form.portfolio_status,
      semester_id: currentSemesterId,
    };

    if (form.id) {
      const { error } = await supabase.from("projects").update(payload).eq("id", form.id);
      if (error) {
        toast.error(`${t.projects.toastUpdateErr}: ${error.message}`);
        return;
      }
      toast.success(t.projects.toastUpdated);
    } else {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error(t.common.sessionExpired);
        return;
      }

      const { error } = await supabase.from("projects").insert({
        ...payload,
        user_id: user.id,
      });

      if (error) {
        toast.error(`${t.projects.toastAddErr}: ${error.message}`);
        return;
      }
      toast.success(t.projects.toastAdded);
    }

    setModalOpen(false);
    load();
  }

  async function addUpdate(e: React.FormEvent) {
    e.preventDefault();

    if (!selectedProject || !updateContent.trim()) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast.error(t.common.sessionExpired);
      return;
    }

    const { error } = await supabase.from("project_updates").insert({
      user_id: user.id,
      project_id: selectedProject.id,
      update_date: updateDate,
      content: updateContent.trim(),
    });

    if (error) {
      toast.error(`${t.projects.toastAddUpdateErr}: ${error.message}`);
      return;
    }

    toast.success(t.projects.toastUpdateAdded);
    setUpdateContent("");
    await loadUpdates(selectedProject.id);
  }

  async function deleteUpdate(id: string) {
    const { error } = await supabase.from("project_updates").delete().eq("id", id);
    if (error) {
      toast.error(`${t.projects.toastDeleteUpdateErr}: ${error.message}`);
      return;
    }

    if (selectedProject) {
      await loadUpdates(selectedProject.id);
    }
  }

  async function updateProjectField(
    projectId: string,
    patch: Partial<Pick<Project, "status" | "portfolio_status">>
  ) {
    const prevItems = items;
    const prevSelected = selectedProject;

    setItems((prev) =>
      prev.map((item) => (item.id === projectId ? { ...item, ...patch } : item))
    );
    setSelectedProject((prev) =>
      prev && prev.id === projectId ? { ...prev, ...patch } : prev
    );

    const { error } = await supabase
      .from("projects")
      .update(patch)
      .eq("id", projectId);

    if (error) {
      setItems(prevItems);
      setSelectedProject(prevSelected);
      toast.error(`${t.projects.toastUpdateErr}: ${error.message}`);
      return;
    }

    toast.success(t.projects.toastUpdated);
  }

  async function toggleProjectTask(task: Task) {
    const nextStatus: TaskStatus = task.status === "done" ? "planned" : "done";
    const nextCompletedAt =
      nextStatus === "done" ? new Date().toISOString() : null;

    let snapshot: Task[] = [];
    setTasks((prev) => {
      snapshot = prev;
      return prev.map((item) =>
        item.id === task.id
          ? { ...item, status: nextStatus, completed_at: nextCompletedAt }
          : item
      );
    });

    const { error } = await supabase
      .from("tasks")
      .update({ status: nextStatus, completed_at: nextCompletedAt })
      .eq("id", task.id);

    if (error) {
      setTasks(snapshot);
      toast.error(`${t.projects.taskToggleErr}: ${error.message}`);
    }
  }

  async function addQuickTask(e: React.FormEvent) {
    e.preventDefault();
    const title = quickTaskTitle.trim();
    if (!selectedProject || !title) return;

    if (!currentSemesterId) {
      toast.error(t.common.selectActiveSemesterFirst);
      return;
    }

    setQuickTaskBusy(true);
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
          project_id: selectedProject.id,
          source: "personal",
          priority: "medium",
          status: "planned",
          submission_state: "not_started",
          completed_at: null,
        })
        .select("*")
        .single();

      if (error) {
        toast.error(`${t.projects.quickTaskErr}: ${error.message}`);
        return;
      }

      if (data) setTasks((prev) => [...prev, data as Task]);
      setQuickTaskTitle("");
      toast.success(t.projects.quickTaskAddedToast);
    } finally {
      setQuickTaskBusy(false);
    }
  }

  async function remove(id: string) {
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) {
      toast.error(`${t.projects.toastDeleteErr}: ${error.message}`);
      return;
    }

    if (selectedProject?.id === id) {
      setSelectedProject(null);
      setDetailOpen(false);
    }

    toast.success(t.projects.toastDeleted);
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800/80 pb-4">
        <div>
          <PageHeader
            title={t.projectsPage.title}
            description={t.projectsPage.desc}
          />
        </div>

        {activeTab === "projects" && (
          <Button onClick={openCreate} className="w-full sm:w-auto shrink-0">
            <Plus size={15} /> {t.projects.newProjectBtn}
          </Button>
        )}
      </div>

      {/* Tab Switcher: 2 Columns on Mobile, Flex on Desktop */}
      <SegmentedTabs
        value={activeTab}
        onChange={setActiveTab}
        className="grid grid-cols-2 sm:flex sm:w-fit gap-1"
        options={[
          {
            id: "projects",
            label: t.projects.tabProjectsFull,
            mobileLabel: t.projects.tabProjectsShort,
            icon: <FolderKanban size={14} />,
          },
          {
            id: "portfolio",
            label: t.projects.tabPortfolioFull,
            mobileLabel: t.projects.tabPortfolioShort,
            icon: (
              <Star
                size={14}
                className={activeTab === "portfolio" ? "text-amber-300" : "text-amber-400"}
              />
            ),
          },
        ]}
      />

      {activeTab === "portfolio" && (
        <div key="projects-portfolio" className="kh-tab-enter">
          <PortfolioShowcaseTab />
        </div>
      )}

      {activeTab === "projects" && (
        <div key="projects-list" className="kh-tab-enter space-y-6">
          <div className="mb-4">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="!w-auto"
            >
              <option value="">{t.projects.allStatuses}</option>
              {STATUS_META.map((status) => (
                <option key={status.id} value={status.id}>
                  {t.projects.statuses[status.id]}
                </option>
              ))}
            </Select>
          </div>

          {loading ? (
            <p className="text-sm text-slate-400">{t.projects.loadingProjects}</p>
          ) : filtered.length === 0 ? (
            <EmptyState text={t.projects.emptyProjects} />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filtered.map((project) => {
                const status = STATUS_META.find(
                  (item) => item.id === project.status
                )!;
                const progress = getProgress(project.id);

                return (
                  <Card key={project.id} interactive className="min-w-0 max-w-full overflow-hidden">
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="min-w-0 flex-1">
                        <button
                          onClick={() => openDetail(project)}
                          className="truncate block w-full text-left text-sm font-semibold text-slate-100 hover:text-blue-400 transition cursor-pointer"
                        >
                          {project.name}
                        </button>

                        <p className="text-xs text-slate-400 truncate">
                          {project.category || "-"}
                        </p>
                      </div>

                      <div className="flex shrink-0 gap-2">
                        <button
                          onClick={() => openEdit(project)}
                          className="text-slate-400 hover:text-slate-200 transition cursor-pointer"
                          title={t.common.edit}
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          onClick={() => setConfirmDeleteProjectId(project.id)}
                          className="text-slate-400 hover:text-rose-400 transition cursor-pointer"
                          title={t.common.delete}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {project.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs text-slate-300 break-words">
                        {project.description}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-1.5 min-w-0">
                      <Badge color={status.color}>{t.projects.statuses[status.id]}</Badge>

                      {project.related_course && (
                        <Badge color="zinc">{project.related_course}</Badge>
                      )}

                      {project.portfolio_status !== "no" && (
                        <Badge
                          color={
                            project.portfolio_status === "yes"
                              ? "emerald"
                              : "amber"
                          }
                        >
                          {t.projects.portfolioBadge(
                            project.portfolio_status === "yes"
                              ? t.projects.portfolioYes
                              : t.projects.portfolioMaybe
                          )}
                        </Badge>
                      )}

                      {project.link && sanitizeUrl(project.link) && (
                        <a
                          href={sanitizeUrl(project.link)!}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-blue-400 hover:underline truncate"
                        >
                          <LinkIcon size={11} className="shrink-0" /> <span className="truncate">{t.projects.linkLabel}</span>
                        </a>
                      )}
                    </div>

                    <button
                      onClick={() => openDetail(project)}
                      className="mt-3 w-full rounded-lg bg-slate-900/80 border border-slate-800 px-3 py-2 text-left hover:bg-slate-800/80 transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-300">
                          {t.projects.taskProgress}
                        </span>

                        <span className="text-slate-400 font-mono tabular-nums">
                          {progress.total === 0
                            ? t.projects.noTasks
                            : t.projects.tasksDoneProgress(progress.done, progress.total, progress.percent)}
                        </span>
                      </div>

                      {progress.total > 0 && (
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-blue-500"
                            style={{ width: progress.percent + "%" }}
                          />
                        </div>
                      )}
                    </button>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Slide-Over Project Workbench */}
          <SlideOver
            open={detailOpen}
            onClose={() => setDetailOpen(false)}
            title={selectedProject?.name ?? t.projects.detailFallbackTitle}
          >
            {selectedProject && (
              <div className="space-y-5">
                <p className="text-[11px] leading-relaxed text-slate-400">
                  {t.projects.workbenchHint}
                </p>

                <section className="space-y-3 rounded-xl border border-slate-800 bg-[#0B1120] p-3">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <Field label={t.projects.fieldStatus}>
                      <Select
                        value={selectedProject.status}
                        onChange={(e) =>
                          updateProjectField(selectedProject.id, {
                            status: e.target.value as ProjectStatus,
                          })
                        }
                        className="!text-xs"
                      >
                        {STATUS_META.map((status) => (
                          <option key={status.id} value={status.id}>
                            {t.projects.statuses[status.id]}
                          </option>
                        ))}
                      </Select>
                    </Field>

                    <Field label={t.projects.fieldPortfolioShowcase}>
                      <Select
                        value={selectedProject.portfolio_status}
                        onChange={(e) =>
                          updateProjectField(selectedProject.id, {
                            portfolio_status: e.target.value as PortfolioStatus,
                          })
                        }
                        className="!text-xs"
                      >
                        <option value="no">{t.projects.portfolioNo}</option>
                        <option value="maybe">{t.projects.portfolioMaybe}</option>
                        <option value="yes">{t.projects.portfolioYes}</option>
                      </Select>
                    </Field>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      color={
                        STATUS_META.find(
                          (status) => status.id === selectedProject.status
                        )?.color ?? "zinc"
                      }
                    >
                      {t.projects.statuses[selectedProject.status] ?? selectedProject.status}
                    </Badge>

                    {selectedProject.related_course && (
                      <Badge color="zinc">{selectedProject.related_course}</Badge>
                    )}

                    {selectedProject.category && (
                      <Badge color="zinc">{selectedProject.category}</Badge>
                    )}
                  </div>

                  {selectedProject.description && (
                    <p className="text-xs leading-relaxed text-slate-300">
                      {selectedProject.description}
                    </p>
                  )}

                  {selectedProject.link && sanitizeUrl(selectedProject.link) && (
                    <a
                      href={sanitizeUrl(selectedProject.link)!}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-blue-400 hover:underline"
                    >
                      <LinkIcon size={12} /> {t.projects.linkLabel}
                    </a>
                  )}
                </section>

                <section>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-100">
                      {t.projects.relatedTasksTitle}
                    </h3>
                    <span className="font-mono text-xs tabular-nums text-slate-400">
                      {getProgress(selectedProject.id).done}/
                      {getProgress(selectedProject.id).total}
                    </span>
                  </div>

                  {(() => {
                    const related = getProjectTasks(selectedProject.id);
                    const progress = getProgress(selectedProject.id);

                    return (
                      <div className="space-y-2">
                        {progress.total > 0 && (
                          <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full bg-blue-500 transition-all"
                              style={{ width: progress.percent + "%" }}
                            />
                          </div>
                        )}

                        <p className="text-xs text-slate-400">
                          {related.length === 0
                            ? t.projects.noRelatedTasks
                            : t.projects.tasksCompletedSummary(
                                progress.done,
                                progress.total,
                                progress.percent
                              )}
                        </p>

                        <div className="space-y-1.5">
                          {related.map((task) => (
                            <div
                              key={task.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-3 py-2"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => toggleProjectTask(task)}
                                  className="shrink-0 text-slate-400 transition hover:text-emerald-400 cursor-pointer"
                                  title={
                                    task.status === "done"
                                      ? t.projects.taskToggleOpenTitle
                                      : t.projects.taskToggleDoneTitle
                                  }
                                  aria-label={
                                    task.status === "done"
                                      ? t.projects.taskToggleOpenTitle
                                      : t.projects.taskToggleDoneTitle
                                  }
                                >
                                  {task.status === "done" ? (
                                    <CheckSquare size={16} className="text-emerald-400" />
                                  ) : (
                                    <Square size={16} />
                                  )}
                                </button>
                                <span
                                  className={`min-w-0 truncate text-xs ${
                                    task.status === "done"
                                      ? "text-slate-400 line-through"
                                      : "text-slate-200"
                                  }`}
                                >
                                  {task.title}
                                </span>
                              </div>

                              <Badge color={task.status === "done" ? "emerald" : "zinc"}>
                                {t.taskStatuses[task.status]}
                              </Badge>
                            </div>
                          ))}
                        </div>

                        <form onSubmit={addQuickTask} className="flex items-center gap-2 pt-1">
                          <Input
                            value={quickTaskTitle}
                            onChange={(e) => setQuickTaskTitle(e.target.value)}
                            placeholder={t.projects.quickTaskPlaceholder}
                            className="!text-xs"
                          />
                          <Button
                            type="submit"
                            disabled={quickTaskBusy || !quickTaskTitle.trim()}
                            className="min-h-10 shrink-0 !text-xs sm:min-h-0"
                          >
                            {quickTaskBusy ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <Plus size={13} />
                            )}
                            {t.projects.quickTaskAddBtn}
                          </Button>
                        </form>
                      </div>
                    );
                  })()}
                </section>

                <section>
                  <h3 className="mb-2 text-sm font-semibold text-slate-100">
                    {t.projects.updateLogTitle}
                  </h3>

                  <form onSubmit={addUpdate} className="space-y-2">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <Input
                        type="date"
                        value={updateDate}
                        onChange={(e) => setUpdateDate(e.target.value)}
                        className="!text-xs"
                      />

                      <div className="sm:col-span-2">
                        <Input
                          value={updateContent}
                          onChange={(e) => setUpdateContent(e.target.value)}
                          placeholder={t.projects.updatePlaceholder}
                          className="!text-xs"
                        />
                      </div>
                    </div>

                    <Button type="submit" className="min-h-10 w-full !text-xs sm:min-h-0 sm:w-auto">
                      <Plus size={13} /> {t.projects.addUpdateBtn}
                    </Button>
                  </form>

                  <div className="mt-4">
                    {updates.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        {t.projects.emptyUpdates}
                      </p>
                    ) : (
                      <ol className="relative space-y-2.5 border-l-2 border-slate-800 pl-4">
                        {updates.map((update) => (
                          <li key={update.id} className="relative">
                            <span className="absolute -left-[23px] top-3 h-2.5 w-2.5 rounded-full border-2 border-[#0F172A] bg-blue-500" />
                            <div className="flex items-start justify-between gap-3 rounded-lg border border-slate-800 bg-[#0B1120] px-3 py-2">
                              <div className="min-w-0">
                                <p className="text-[11px] font-medium text-slate-400">
                                  {new Date(
                                    update.update_date + "T00:00:00+07:00"
                                  ).toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
                                    timeZone: WIB_TIMEZONE,
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </p>

                                <p className="mt-0.5 break-words text-xs text-slate-200">
                                  {update.content}
                                </p>
                              </div>

                              <button
                                onClick={() => deleteUpdate(update.id)}
                                className="shrink-0 text-slate-400 hover:text-rose-400 cursor-pointer"
                                title={t.projects.deleteUpdateTitle}
                              >
                                <X size={14} />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                </section>
              </div>
            )}
          </SlideOver>

          {/* Modal Create/Edit Project */}
          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title={form.id ? t.projects.modalEditTitle : t.projects.modalCreateTitle}
          >
            <form
              onSubmit={save}
              className="space-y-3"
            >
              {!form.id && (
                <Link
                  href={`/ai?prompt=${encodeURIComponent(
                    t.ai.copilot.aiDraftProjectPrompt(form.name)
                  )}&autorun=1`}
                  onClick={() => setModalOpen(false)}
                  className="inline-flex min-h-10 sm:min-h-0 w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-950/35 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-900/45 hover:text-white active:scale-[0.97]"
                >
                  <Sparkles size={13} className="text-cyan-400 shrink-0" />
                  {t.ai.copilot.aiDraftProjectBtn}
                </Link>
              )}
              <Field label={t.projects.fieldName}>
                <Input
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  required
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label={t.projects.fieldCategory}>
                  <Input
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    placeholder={t.projects.categoryPlaceholder}
                  />
                </Field>

                <Field label={t.projects.fieldStatus}>
                  <Select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as ProjectStatus,
                      })
                    }
                  >
                    {STATUS_META.map((status) => (
                      <option key={status.id} value={status.id}>
                        {t.projects.statuses[status.id]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label={t.projects.fieldDescription}>
                <Textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label={t.projects.fieldStartDate}>
                  <Input
                    type="date"
                    value={form.start_date}
                    onChange={(e) =>
                      setForm({ ...form, start_date: e.target.value })
                    }
                  />
                </Field>

                <Field label={t.projects.fieldTargetDate}>
                  <Input
                    type="date"
                    value={form.target_date}
                    onChange={(e) =>
                      setForm({ ...form, target_date: e.target.value })
                    }
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Strict Course Picker from courses catalog */}
                <Field label={t.projects.fieldRelatedCourse}>
                  <Select
                    value={form.related_course}
                    onChange={(e) =>
                      setForm({ ...form, related_course: e.target.value })
                    }
                  >
                    <option value="">{t.projects.noCourseOption}</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.code ? `${c.code} - ${c.name}` : c.name}
                      </option>
                    ))}
                    {/* Auto-match preservation for legacy course strings */}
                    {form.related_course &&
                      !courses.some(
                        (c) =>
                          c.name.trim().toLowerCase() ===
                          form.related_course.trim().toLowerCase()
                      ) && (
                        <option value={form.related_course}>
                          {form.related_course} {t.projects.legacyCourseSuffix}
                        </option>
                      )}
                  </Select>
                </Field>

                <Field label={t.projects.fieldPortfolioShowcase}>
                  <Select
                    value={form.portfolio_status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        portfolio_status: e.target.value as PortfolioStatus,
                      })
                    }
                  >
                    <option value="no">{t.projects.portfolioNo}</option>
                    <option value="maybe">{t.projects.portfolioMaybe}</option>
                    <option value="yes">{t.projects.portfolioYes}</option>
                  </Select>
                </Field>
              </div>

              <Field label={t.projects.fieldRepoUrl}>
                <Input
                  value={form.link}
                  onChange={(e) =>
                    setForm({ ...form, link: e.target.value })
                  }
                  placeholder="https://..."
                />
              </Field>

              <Field label={t.projects.fieldNotes}>
                <Textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) =>
                    setForm({ ...form, notes: e.target.value })
                  }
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
                      setConfirmDeleteProjectId(idToDelete);
                    }}
                  >
                    <Trash2 size={14} /> {t.common.delete}
                  </Button>
                ) : (
                  <span />
                )}

                <Button type="submit">{t.projects.saveProjectBtn}</Button>
              </div>
            </form>
          </Modal>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDeleteProjectId)}
        onClose={() => setConfirmDeleteProjectId(null)}
        title={t.projects.deleteModalTitle}
        description={t.projects.deleteModalDesc}
        confirmLabel={t.projects.deleteModalBtn}
        onConfirm={async () => {
          if (confirmDeleteProjectId) await remove(confirmDeleteProjectId);
        }}
      />
    </div>
  );
}
