"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/context/LanguageContext";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Select,
  SlideOver,
  useToast,
} from "@/components/ui";
import type { Project, ProjectUpdate, Semester } from "@/lib/types";
import { sanitizeUrl } from "@/lib/utils";
import { Check, Link as LinkIcon, Loader2, Star } from "lucide-react";

const WIB_DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export default function PortfolioShowcaseTab() {
  const supabase = createClient();
  const toast = useToast();
  const { t } = useLanguage();
  const [items, setItems] = useState<Project[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [filter, setFilter] = useState<"yes" | "maybe" | "all">("yes");
  const [loading, setLoading] = useState(true);

  const [preview, setPreview] = useState<Project | null>(null);
  const [previewUpdates, setPreviewUpdates] = useState<ProjectUpdate[]>([]);
  const [updatesLoading, setUpdatesLoading] = useState(false);
  const [copying, setCopying] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [{ data: projects, error: projectsErr }, { data: sems, error: semsErr }] = await Promise.all([
        supabase
          .from("projects")
          .select("*")
          .neq("portfolio_status", "no")
          .order("created_at", { ascending: false }),
        supabase.from("semesters").select("*"),
      ]);

      if (projectsErr) console.error("Failed to load portfolio:", projectsErr);
      if (semsErr) console.error("Failed to load portfolio semesters:", semsErr);

      setItems((projects as Project[]) ?? []);
      setSemesters((sems as Semester[]) ?? []);
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = items.filter((p) =>
    filter === "all" ? true : p.portfolio_status === filter
  );

  function semesterLabel(id: string | null) {
    const s = semesters.find((x) => x.id === id);
    if (!s) return "-";
    return s.label || `${s.academic_year} \u00B7 ${t.common.semesterLabel} ${s.semester_number}`;
  }

  function formatUpdateDate(value: string) {
    const date = new Date(`${value}T00:00:00+07:00`);
    if (Number.isNaN(date.getTime())) return value;
    return WIB_DATE_FORMAT.format(date);
  }

  async function openPreview(project: Project) {
    setPreview(project);
    setPreviewUpdates([]);
    setCopied(false);
    setUpdatesLoading(true);
    try {
      const { data, error } = await supabase
        .from("project_updates")
        .select("*")
        .eq("project_id", project.id)
        .order("update_date", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Failed to load case-study milestones:", error);
        toast.error(t.projects.portfolio.copyErrToast);
        return;
      }
      setPreviewUpdates((data as ProjectUpdate[]) ?? []);
    } finally {
      setUpdatesLoading(false);
    }
  }

  function buildMarkdown(project: Project, updates: ProjectUpdate[]) {
    const status = t.projects.statuses[project.status] ?? project.status;
    const lines: string[] = [`# ${project.name}`, ""];

    lines.push(`- **${t.projects.fieldStatus}:** ${status}`);
    if (project.related_course) {
      lines.push(`- **${t.projects.fieldRelatedCourse}:** ${project.related_course}`);
    }
    if (project.category) {
      lines.push(`- **${t.projects.fieldCategory}:** ${project.category}`);
    }
    lines.push(`- **${t.common.semesterLabel}:** ${semesterLabel(project.semester_id)}`);
    const safeLink = sanitizeUrl(project.link);
    if (safeLink) {
      lines.push(`- **${t.projects.fieldRepoUrl}:** ${safeLink}`);
    }

    if (project.description) {
      lines.push("", `## ${t.projects.fieldDescription}`, project.description);
    }

    lines.push("", `## ${t.projects.portfolio.milestonesTitle}`);
    if (updates.length === 0) {
      lines.push(`- ${t.projects.portfolio.noMilestones}`);
    } else {
      [...updates]
        .sort((a, b) => a.update_date.localeCompare(b.update_date))
        .forEach((update) => {
          lines.push(`- **${update.update_date}**: ${update.content}`);
        });
    }

    return lines.join("\n");
  }

  async function copyMarkdown() {
    if (!preview) return;
    setCopying(true);
    try {
      const markdown = buildMarkdown(preview, previewUpdates);
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      toast.success(t.projects.portfolio.copiedToast);
    } catch (err) {
      toast.error(
        `${t.projects.portfolio.copyErrToast}: ${err instanceof Error ? err.message : ""}`
      );
    } finally {
      setCopying(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Star className="text-amber-400 shrink-0" size={17} />
          <p className="text-xs font-semibold text-slate-300">
            {t.projects.portfolio.intro}
          </p>
        </div>

        <Select
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
          className="!w-auto"
        >
          <option value="yes">{t.projects.portfolio.filterReady}</option>
          <option value="maybe">{t.projects.portfolio.filterDraft}</option>
          <option value="all">{t.projects.portfolio.filterAll}</option>
        </Select>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400 py-8 text-center">{t.projects.portfolio.loading}</p>
      ) : filtered.length === 0 ? (
        <EmptyState text={t.projects.portfolio.empty} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const safeLink = sanitizeUrl(p.link);
            return (
              <div
                key={p.id}
                role="button"
                tabIndex={0}
                onClick={() => openPreview(p)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openPreview(p);
                  }
                }}
                className="cursor-pointer rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
                aria-label={`${t.projects.portfolio.viewCaseStudy}: ${p.name}`}
              >
                <Card interactive className="min-w-0 max-w-full overflow-hidden flex flex-col justify-between border-t-2 border-blue-500 h-full transition hover:border-blue-400/70">
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1.5 min-w-0">
                      <p className="text-sm font-bold text-slate-100 truncate flex-1">{p.name}</p>
                      <Badge color={p.portfolio_status === "yes" ? "emerald" : "amber"}>
                        {p.portfolio_status === "yes" ? t.projects.portfolio.badgeReady : t.projects.portfolio.badgeDraft}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-400 font-medium truncate">{semesterLabel(p.semester_id)}</p>
                    {p.description && (
                      <p className="mt-2 text-xs text-slate-300 line-clamp-3 leading-relaxed break-words">
                        {p.description}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-1.5 min-w-0">
                      {p.related_course && <Badge color="zinc">{p.related_course}</Badge>}
                      {p.category && <Badge color="zinc">{p.category}</Badge>}
                    </div>
                  </div>

                  <div className="mt-4 border-t border-slate-800/80 pt-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="text-[11px] text-slate-400 truncate">
                      {t.projects.portfolio.statusPrefix} {t.projects.statuses[p.status] ?? p.status}
                    </span>
                    {safeLink ? (
                      <a
                        href={safeLink}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex shrink-0 items-center gap-1 font-semibold text-blue-400 hover:underline text-xs"
                      >
                        <LinkIcon size={12} /> {t.projects.portfolio.openLink}
                      </a>
                    ) : (
                      <span className="shrink-0 text-[11px] font-semibold text-blue-400">
                        {t.projects.portfolio.viewCaseStudy}
                      </span>
                    )}
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      )}

      <SlideOver
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.name ?? t.projects.portfolio.caseStudyTitle}
        footer={
          <Button
            onClick={copyMarkdown}
            disabled={!preview || copying}
            className="w-full"
          >
            {copying ? (
              <Loader2 size={14} className="animate-spin" />
            ) : copied ? (
              <Check size={14} />
            ) : (
              <LinkIcon size={14} />
            )}
            {t.projects.portfolio.copyMarkdownBtn}
          </Button>
        }
      >
        {preview && (
          <div className="space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge color={preview.portfolio_status === "yes" ? "emerald" : "amber"}>
                  {preview.portfolio_status === "yes"
                    ? t.projects.portfolio.badgeReady
                    : t.projects.portfolio.badgeDraft}
                </Badge>
                <Badge color="zinc">{t.projects.statuses[preview.status] ?? preview.status}</Badge>
                <Badge color="zinc">{semesterLabel(preview.semester_id)}</Badge>
              </div>

              <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                {t.projects.portfolio.caseStudyTitle}
              </p>

              {preview.description && (
                <p className="mt-2 text-xs leading-relaxed text-slate-300 whitespace-pre-wrap">
                  {preview.description}
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-1.5">
                {preview.related_course && (
                  <Badge color="zinc">{preview.related_course}</Badge>
                )}
                {preview.category && <Badge color="zinc">{preview.category}</Badge>}
              </div>

              {sanitizeUrl(preview.link) && (
                <a
                  href={sanitizeUrl(preview.link)!}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:underline"
                >
                  <LinkIcon size={12} /> {t.projects.fieldRepoUrl}
                </a>
              )}
            </div>

            <section>
              <h3 className="text-sm font-semibold text-slate-100">
                {t.projects.portfolio.milestonesTitle}
              </h3>

              {updatesLoading ? (
                <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                  <Loader2 size={13} className="animate-spin" /> {t.common.loading}
                </p>
              ) : previewUpdates.length === 0 ? (
                <p className="mt-2 rounded-lg border border-dashed border-slate-800 px-3 py-3 text-center text-xs text-slate-400">
                  {t.projects.portfolio.noMilestones}
                </p>
              ) : (
                <ol className="mt-2 relative space-y-2.5 border-l-2 border-slate-800 pl-4">
                  {previewUpdates.map((update) => (
                    <li key={update.id} className="relative">
                      <span className="absolute -left-[23px] top-3 h-2.5 w-2.5 rounded-full border-2 border-[#0F172A] bg-blue-500" />
                      <div className="rounded-lg border border-slate-800 bg-[#0B1120] px-3 py-2">
                        <p className="text-[11px] font-medium text-slate-400">
                          {formatUpdateDate(update.update_date)}
                        </p>
                        <p className="mt-0.5 break-words text-xs text-slate-200">
                          {update.content}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        )}
      </SlideOver>
    </div>
  );
}
