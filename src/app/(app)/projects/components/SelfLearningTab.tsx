"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Badge, Button, Card, ConfirmModal, EmptyState, Field, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import type { LearningItem, LearningStatus } from "@/lib/types";
import { formatLocalDateKey, toDate } from "@/lib/date";
import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import { Plus, Pencil, Trash2 } from "lucide-react";

const STATUSES: { id: LearningStatus; label: string; color: "zinc" | "indigo" | "amber" | "emerald" }[] = [
  { id: "planned", label: "Planned", color: "zinc" },
  { id: "learning", label: "Learning", color: "indigo" },
  { id: "paused", label: "Paused", color: "amber" },
  { id: "completed", label: "Completed", color: "emerald" },
];

function fmtLearningDate(d: string | null) {
  if (!d) return "—";
  try {
    return format(toDate(d), "MMM d, yyyy", { locale: enUS });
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
        toast.error(`Gagal memperbarui item belajar: ${error.message}`);
        return;
      }
      toast.success("Item skill diperbarui.");
    } else {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Sesi berakhir. Silakan masuk kembali.");
        return;
      }
      const { error } = await supabase.from("learning_items").insert({ ...payload, user_id: user.id });
      if (error) {
        toast.error(`Gagal membuat item belajar: ${error.message}`);
        return;
      }
      toast.success("Item skill ditambahkan.");
    }
    setModalOpen(false);
    load();
  }

  async function remove(id: string) {
    const { error } = await supabase.from("learning_items").delete().eq("id", id);
    if (error) {
      toast.error(`Gagal menghapus item: ${error.message}`);
      return;
    }
    toast.success("Item skill dihapus.");
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="!w-auto">
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </Select>

        <Button onClick={openCreate} className="shrink-0">
          <Plus size={15} /> New Learning Item
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400 py-8 text-center">Loading self-learning items...</p>
      ) : filtered.length === 0 ? (
        <EmptyState text="No self-learning items found. Define technical skills to master beyond the core curriculum." />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <Card key={item.id} className="min-w-0 max-w-full overflow-hidden flex flex-col justify-between">
              <div className="min-w-0">
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <p className="text-sm font-semibold text-slate-100 truncate flex-1">{item.skill_topic}</p>
                  <Badge color={STATUSES.find((s) => s.id === item.status)?.color}>{item.status}</Badge>
                </div>

                {item.goal && <p className="mt-1 text-xs text-slate-300 line-clamp-2">{item.goal}</p>}
                {item.reason && <p className="mt-1 text-xs italic text-slate-400">Why: {item.reason}</p>}

                {/* Progress bar */}
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                    <span>Progress</span>
                    <span className="font-semibold text-slate-200">{item.progress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full bg-blue-600 transition-all" style={{ width: `${item.progress}%` }} />
                  </div>
                </div>

                <div className="mt-3 space-y-1 text-[11px] text-slate-400">
                  {item.resources && <p className="truncate">Resources: {item.resources}</p>}
                  <p className="truncate">Started: {fmtLearningDate(item.start_date)} • Target: {fmtLearningDate(item.target_date)}</p>
                </div>
              </div>

              <div className="mt-3 flex justify-end gap-1 border-t border-slate-800/80 pt-2">
                <button
                  onClick={() => openEdit(item)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer"
                  title="Edit"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => setConfirmDeleteId(item.id)}
                  className="rounded p-1 text-slate-400 hover:bg-rose-950/40 hover:text-rose-400 transition cursor-pointer"
                  title="Delete"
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
        title={form.id ? "Edit Self-Learning Item" : "New Self-Learning Item"}
      >
        <form onSubmit={save} className="max-h-[75vh] space-y-3.5 overflow-y-auto pr-1">
          <Field label="Skill / Technical Topic">
            <Input
              required
              value={form.skill_topic}
              onChange={(e) => setForm({ ...form, skill_topic: e.target.value })}
              placeholder="e.g. Next.js App Router, Docker, Go"
            />
          </Field>
          <Field label="Concrete Objective / Milestone">
            <Input
              value={form.goal}
              onChange={(e) => setForm({ ...form, goal: e.target.value })}
              placeholder="e.g. Ship 1 production-ready REST API"
            />
          </Field>
          <Field label="Strategic Motivation / Why">
            <Input
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              placeholder="e.g. Required for high-impact internship"
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as LearningStatus })}>
                {STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={`Progress (${form.progress}%)`}>
              <Input
                type="number"
                min={0}
                max={100}
                value={form.progress}
                onChange={(e) => setForm({ ...form, progress: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Learning Resources / Documentation">
            <Input
              value={form.resources}
              onChange={(e) => setForm({ ...form, resources: e.target.value })}
              placeholder="e.g. Official Docs, Course, Technical Book"
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Start Date">
              <Input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              />
            </Field>
            <Field label="Target Completion Date">
              <Input
                type="date"
                value={form.target_date}
                onChange={(e) => setForm({ ...form, target_date: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Additional Notes & Insights">
            <Textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              Save Learning Item
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title="Hapus Item Self-Learning"
        description="Item skill ini akan dihapus dari daftar target pembelajaran Anda."
        confirmLabel="Ya, Hapus Item"
        onConfirm={async () => {
          if (confirmDeleteId) await remove(confirmDeleteId);
        }}
      />
    </div>
  );
}
