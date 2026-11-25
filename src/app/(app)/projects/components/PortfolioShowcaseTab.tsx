"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/context/LanguageContext";
import { Badge, Card, EmptyState, Select } from "@/components/ui";
import type { Project, Semester } from "@/lib/types";
import { sanitizeUrl } from "@/lib/utils";
import { Link as LinkIcon, Star } from "lucide-react";

export default function PortfolioShowcaseTab() {
  const supabase = createClient();
  const { t } = useLanguage();
  const [items, setItems] = useState<Project[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [filter, setFilter] = useState<"yes" | "maybe" | "all">("yes");
  const [loading, setLoading] = useState(true);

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
              <Card key={p.id} className="min-w-0 max-w-full overflow-hidden flex flex-col justify-between border-t-2 border-blue-500">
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

                <div className="mt-4 border-t border-slate-800/80 pt-2.5 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-slate-400">
                    {t.projects.portfolio.statusPrefix} {t.projects.statuses[p.status] ?? p.status}
                  </span>
                  {safeLink && (
                    <a
                      href={safeLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-blue-400 hover:underline text-xs"
                    >
                      <LinkIcon size={12} /> {t.projects.portfolio.openLink}
                    </a>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
