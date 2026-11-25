"use client";

import { Suspense, useEffect, useState } from "react";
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
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import type {
  Project,
  ProjectStatus,
  PortfolioStatus,
  Task,
  ProjectUpdate,
  Course,
} from "@/lib/types";
import { sanitizeUrl } from "@/lib/utils";
import { formatLocalDateKey } from "@/lib/date";
import { Plus, Pencil, Trash2, Link as LinkIcon, X, FolderKanban, GraduationCap, Star } from "lucide-react";
import SelfLearningTab from "./components/SelfLearningTab";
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
  related_skill: "",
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
  const initialTab = (searchParams.get("tab") as "projects" | "learning" | "portfolio") || "projects";

  const { currentSemesterId } = useSemesters();
  const { lang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<"projects" | "learning" | "portfolio">(initialTab);
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<string | null>(null);

  useEffect(() => {
    const tabParam = searchParams.get("tab") as "projects" | "learning" | "portfolio";
    if (tabParam && (tabParam === "projects" || tabParam === "learning" || tabParam === "portfolio")) {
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

  const [updateDate, setUpdateDate] = useState(() =>
    formatLocalDateKey(new Date())
  );
  const [updateContent, setUpdateContent] = useState("");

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
      related_skill: project.related_skill ?? "",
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
    setUpdateDate(formatLocalDateKey(new Date()));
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
      related_skill: form.related_skill || null,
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

      {/* Tab Switcher: 3 Full Columns on Mobile, Flex on Desktop */}
      <div className="grid grid-cols-3 sm:flex sm:w-fit rounded-xl bg-slate-900/90 border border-slate-800 p-1 text-xs sm:text-sm font-medium gap-1">
        <button
          onClick={() => setActiveTab("projects")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3.5 py-2 sm:py-1.5 transition truncate ${
            activeTab === "projects"
              ? "bg-blue-600 text-white font-semibold shadow-xs"
              : "text-slate-400 hover:text-slate-100"
          }`}
        >
          <FolderKanban size={14} className="shrink-0" />
          <span className="sm:hidden">{t.projects.tabProjectsShort}</span>
          <span className="hidden sm:inline">{t.projects.tabProjectsFull}</span>
        </button>
        <button
          onClick={() => setActiveTab("learning")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3.5 py-2 sm:py-1.5 transition truncate ${
            activeTab === "learning"
              ? "bg-blue-600 text-white font-semibold shadow-xs"
              : "text-slate-400 hover:text-slate-100"
          }`}
        >
          <GraduationCap size={14} className="shrink-0" />
          <span className="sm:hidden">{t.projects.tabSkillsShort}</span>
          <span className="hidden sm:inline">{t.projects.tabSkillsFull}</span>
        </button>
        <button
          onClick={() => setActiveTab("portfolio")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3.5 py-2 sm:py-1.5 transition truncate ${
            activeTab === "portfolio"
              ? "bg-blue-600 text-white font-semibold shadow-xs"
              : "text-slate-400 hover:text-slate-100"
          }`}
        >
          <Star size={14} className={activeTab === "portfolio" ? "text-amber-300 shrink-0" : "text-amber-400 shrink-0"} />
          <span className="sm:hidden">{t.projects.tabPortfolioShort}</span>
          <span className="hidden sm:inline">{t.projects.tabPortfolioFull}</span>
        </button>
      </div>

      {activeTab === "learning" && <SelfLearningTab />}
      {activeTab === "portfolio" && <PortfolioShowcaseTab />}

      {activeTab === "projects" && (
        <>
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
                  <Card key={project.id} className="min-w-0 max-w-full overflow-hidden">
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

          {/* Modal Project Details */}
          <Modal
            open={detailOpen}
            onClose={() => setDetailOpen(false)}
            title={selectedProject?.name ?? t.projects.detailFallbackTitle}
          >
            {selectedProject && (
              <div className="max-h-[75vh] space-y-5 overflow-y-auto pr-1">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge
                      color={
                        STATUS_META.find(
                          (status) => status.id === selectedProject.status
                        )?.color ?? "zinc"
                      }
                    >
                      {t.projects.statuses[selectedProject.status] ?? selectedProject.status}
                    </Badge>

                    {selectedProject.category && (
                      <span className="text-xs text-slate-400">
                        {selectedProject.category}
                      </span>
                    )}
                  </div>

                  {selectedProject.description && (
                    <p className="mt-2 text-sm text-slate-300">
                      {selectedProject.description}
                    </p>
                  )}
                </div>

                <section>
                  <h3 className="mb-2 text-sm font-semibold text-slate-100">
                    {t.projects.relatedTasksTitle}
                  </h3>

                  {(() => {
                    const related = getProjectTasks(selectedProject.id);
                    const progress = getProgress(selectedProject.id);

                    if (related.length === 0) {
                      return (
                        <p className="text-xs text-slate-400">
                          {t.projects.noRelatedTasks}
                        </p>
                      );
                    }

                    return (
                      <div>
                        <div className="mb-2 text-xs text-slate-400">
                          {t.projects.tasksCompletedSummary(progress.done, progress.total, progress.percent)}
                        </div>

                        <div className="space-y-1.5">
                          {related.map((task) => (
                            <div
                              key={task.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-3 py-2"
                            >
                              <span
                                className={
                                  task.status === "done"
                                    ? "text-xs text-slate-500 line-through"
                                    : "text-xs text-slate-200"
                                }
                              >
                                {task.title}
                              </span>

                              <Badge
                                color={
                                  task.status === "done" ? "emerald" : "zinc"
                                }
                              >
                                {t.taskStatuses[task.status]}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </section>

                <section>
                  <h3 className="mb-2 text-sm font-semibold text-slate-100">
                    {t.projects.updateLogTitle}
                  </h3>

                  <form onSubmit={addUpdate} className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <Input
                        type="date"
                        value={updateDate}
                        onChange={(e) => setUpdateDate(e.target.value)}
                      />

                      <div className="sm:col-span-2">
                        <Input
                          value={updateContent}
                          onChange={(e) => setUpdateContent(e.target.value)}
                          placeholder={t.projects.updatePlaceholder}
                        />
                      </div>
                    </div>

                    <Button type="submit">{t.projects.addUpdateBtn}</Button>
                  </form>

                  <div className="mt-3 space-y-2">
                    {updates.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        {t.projects.emptyUpdates}
                      </p>
                    ) : (
                      updates.map((update) => (
                        <div
                          key={update.id}
                          className="flex items-start justify-between gap-3 rounded-lg border border-slate-800 bg-[#0B1120] px-3 py-2"
                        >
                          <div>
                            <p className="text-[11px] font-medium text-slate-400">
                              {new Date(
                                update.update_date + "T00:00:00"
                              ).toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </p>

                            <p className="mt-0.5 text-xs text-slate-200">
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
                      ))
                    )}
                  </div>
                </section>
              </div>
            )}
          </Modal>

          {/* Modal Create/Edit Project */}
          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title={form.id ? t.projects.modalEditTitle : t.projects.modalCreateTitle}
          >
            <form
              onSubmit={save}
              className="max-h-[70vh] space-y-3 overflow-y-auto pr-1"
            >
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
                <Field label={t.projects.fieldRelatedSkill}>
                  <Input
                    value={form.related_skill}
                    onChange={(e) =>
                      setForm({ ...form, related_skill: e.target.value })
                    }
                    placeholder={t.projects.skillPlaceholder}
                  />
                </Field>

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
        </>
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
