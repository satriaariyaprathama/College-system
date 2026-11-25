"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/context/LanguageContext";
import { Badge, Button, Card, ConfirmModal, EmptyState, Field, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import type { LearningItem, LearningStatus } from "@/lib/types";
import { formatLocalDateKey, toDate } from "@/lib/date";
import { format } from "date-fns";
import { enUS, id as idLocale } from "date-fns/locale";
import { Plus, Pencil, Trash2 } from "lucide-react";

const STATUS_META: { id: LearningStatus; color: "zinc" | "indigo" | "amber" | "emerald" }[] = [
  { id: "planned", color: "zinc" },
  { id: "learning", color: "indigo" },
  { id: "paused", color: "amber" },
  { id: "completed", color: "emerald" },
];

function fmtLearningDate(d: string | null, lang: "id" | "en") {
  if (!d) return "—";
  try {
    return format(toDate(d), "MMM d, yyyy", { locale: lang === "id" ? idLocale : enUS });
  } catch {
    return d;
  }
}

const emptyForm = {
  id: "" as string | null,
  skill_topic: "",
  goal: "",
  reason: "",
  status: "planned" as LearningStatus,
  progress: "0",
  resources: "",
  notes: "",
  start_date: "",
  target_date: "",
};

export default function SelfLearningTab() {
  const supabase = createClient();
  const toast = useToast();
  const { lang, t } = useLanguage();
  const [items, setItems] = useState<LearningItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("learning_items")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to load learning items:", error);
    }
    setItems((data as LearningItem[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = statusFilter ? items.filter((i) => i.status === statusFilter) : items;

  function openCreate() {
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(i: LearningItem) {
    setForm({
      id: i.id,
      skill_topic: i.skill_topic,
      goal: i.goal ?? "",
      reason: i.reason ?? "",
      status: i.status,
      progress: i.progress.toString(),
      resources: i.resources ?? "",
      notes: i.notes ?? "",
      start_date: i.start_date ?? "",
      target_date: i.target_date ?? "",
    });
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      skill_topic: form.skill_topic.trim(),
      goal: form.goal ? form.goal.trim() : null,
      reason: form.reason ? form.reason.trim() : null,
      status: form.status,
      progress: Number(form.progress) || 0,
      resources: form.resources ? form.resources.trim() : null,
      notes: form.notes ? form.notes.trim() : null,
      start_date: form.start_date || null,
      target_date: form.target_date || null,
      completed_date: form.status === "completed" ? formatLocalDateKey(new Date()) : null,
    };

    if (form.id) {
      const { error } = await supabase.from("learning_items").update(payload).eq("id", form.id);
      if (error) {
        toast.error(`${t.projects.selfLearning.toastUpdateErr}: ${error.message}`);
        return;
      }
      toast.success(t.projects.selfLearning.toastUpdated);
    } else {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error(t.common.sessionExpired);
        return;
      }
      const { error } = await supabase.from("learning_items").insert({ ...payload, user_id: user.id });
      if (error) {
        toast.error(`${t.projects.selfLearning.toastAddErr}: ${error.message}`);
        return;
      }
      toast.success(t.projects.selfLearning.toastAdded);
    }
    setModalOpen(false);
    load();
  }

  async function remove(id: string) {
    const { error } = await supabase.from("learning_items").delete().eq("id", id);
    if (error) {
      toast.error(`${t.projects.selfLearning.toastDeleteErr}: ${error.message}`);
      return;
    }
    toast.success(t.projects.selfLearning.toastDeleted);
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="!w-auto">
          <option value="">{t.projects.selfLearning.allStatuses}</option>
          {STATUS_META.map((s) => (
            <option key={s.id} value={s.id}>
              {t.projects.selfLearning.statuses[s.id]}
            </option>
          ))}
        </Select>

        <Button onClick={openCreate} className="shrink-0">
          <Plus size={15} /> {t.projects.selfLearning.newBtn}
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400 py-8 text-center">{t.projects.selfLearning.loading}</p>
      ) : filtered.length === 0 ? (
        <EmptyState text={t.projects.selfLearning.empty} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <Card key={item.id} className="min-w-0 max-w-full overflow-hidden flex flex-col justify-between">
              <div className="min-w-0">
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <p className="text-sm font-semibold text-slate-100 truncate flex-1">{item.skill_topic}</p>
                  <Badge color={STATUS_META.find((s) => s.id === item.status)?.color}>
                    {t.projects.selfLearning.statuses[item.status]}
                  </Badge>
                </div>

                {item.goal && <p className="mt-1 text-xs text-slate-300 line-clamp-2">{item.goal}</p>}
                {item.reason && (
                  <p className="mt-1 text-xs italic text-slate-400">
                    {t.projects.selfLearning.whyPrefix} {item.reason}
                  </p>
                )}

                {/* Progress bar */}
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                    <span>{t.projects.selfLearning.progressLabel}</span>
                    <span className="font-semibold text-slate-200">{item.progress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full bg-blue-600 transition-all" style={{ width: `${item.progress}%` }} />
                  </div>
                </div>

                <div className="mt-3 space-y-1 text-[11px] text-slate-400">
                  {item.resources && (
                    <p className="truncate">
                      {t.projects.selfLearning.resourcesPrefix} {item.resources}
                    </p>
                  )}
                  <p className="truncate">
                    {t.projects.selfLearning.startedPrefix} {fmtLearningDate(item.start_date, lang)} • {t.projects.selfLearning.targetPrefix} {fmtLearningDate(item.target_date, lang)}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex justify-end gap-1 border-t border-slate-800/80 pt-2">
                <button
                  onClick={() => openEdit(item)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer"
                  title={t.common.edit}
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => setConfirmDeleteId(item.id)}
                  className="rounded p-1 text-slate-400 hover:bg-rose-950/40 hover:text-rose-400 transition cursor-pointer"
                  title={t.common.delete}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Self-Learning Form */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? t.projects.selfLearning.modalEditTitle : t.projects.selfLearning.modalCreateTitle}
      >
        <form onSubmit={save} className="max-h-[75vh] space-y-3.5 overflow-y-auto pr-1">
          <Field label={t.projects.selfLearning.fieldTopic}>
            <Input
              required
              value={form.skill_topic}
              onChange={(e) => setForm({ ...form, skill_topic: e.target.value })}
              placeholder={t.projects.selfLearning.topicPlaceholder}
            />
          </Field>
          <Field label={t.projects.selfLearning.fieldGoal}>
            <Input
              value={form.goal}
              onChange={(e) => setForm({ ...form, goal: e.target.value })}
              placeholder={t.projects.selfLearning.goalPlaceholder}
            />
          </Field>
          <Field label={t.projects.selfLearning.fieldReason}>
            <Input
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              placeholder={t.projects.selfLearning.reasonPlaceholder}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t.projects.selfLearning.fieldStatus}>
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as LearningStatus })}>
                {STATUS_META.map((s) => (
                  <option key={s.id} value={s.id}>
                    {t.projects.selfLearning.statuses[s.id]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t.projects.selfLearning.fieldProgress(form.progress)}>
              <Input
                type="number"
                min={0}
                max={100}
                value={form.progress}
                onChange={(e) => setForm({ ...form, progress: e.target.value })}
              />
            </Field>
          </div>
          <Field label={t.projects.selfLearning.fieldResources}>
            <Input
              value={form.resources}
              onChange={(e) => setForm({ ...form, resources: e.target.value })}
              placeholder={t.projects.selfLearning.resourcesPlaceholder}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t.projects.selfLearning.fieldStartDate}>
              <Input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              />
            </Field>
            <Field label={t.projects.selfLearning.fieldTargetDate}>
              <Input
                type="date"
                value={form.target_date}
                onChange={(e) => setForm({ ...form, target_date: e.target.value })}
              />
            </Field>
          </div>
          <Field label={t.projects.selfLearning.fieldNotes}>
            <Textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit">
              {t.projects.selfLearning.saveBtn}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title={t.projects.selfLearning.deleteTitle}
        description={t.projects.selfLearning.deleteDesc}
        confirmLabel={t.projects.selfLearning.deleteBtn}
        onConfirm={async () => {
          if (confirmDeleteId) await remove(confirmDeleteId);
        }}
      />
    </div>
  );
}
