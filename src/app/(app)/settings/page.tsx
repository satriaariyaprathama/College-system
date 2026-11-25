"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
  useToast,
} from "@/components/ui";
import { Plus, Pencil, Trash2, Star } from "lucide-react";

const emptyForm = {
  id: "" as string | null,
  academic_year: "",
  semester_number: "1",
  label: "",
  is_current: false,
  start_date: "",
  end_date: "",
};

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createClient();
  const toast = useToast();
  const { semesters, refresh, setCurrentSemesterId } = useSemesters();
  const { t } = useLanguage();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [email, setEmail] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openCreate() {
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(s: (typeof semesters)[number]) {
    setForm({
      id: s.id,
      academic_year: s.academic_year,
      semester_number: s.semester_number.toString(),
      label: s.label ?? "",
      is_current: s.is_current,
      start_date: s.start_date ?? "",
      end_date: s.end_date ?? "",
    });
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      academic_year: form.academic_year.trim(),
      semester_number: Number(form.semester_number),
      label: form.label.trim() || null,
      is_current: form.is_current,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
    };

    if (form.is_current) {
      const { error: resetCurrentError } = await supabase
        .from("semesters")
        .update({ is_current: false })
        .neq("id", form.id || "00000000-0000-0000-0000-000000000000");
      if (resetCurrentError) {
        toast.error(`Gagal mereset status semester aktif: ${resetCurrentError.message}`);
        return;
      }
    }

    if (form.id) {
      const { error } = await supabase.from("semesters").update(payload).eq("id", form.id);
      if (error) {
        toast.error(`Gagal memperbarui semester: ${error.message}`);
        return;
      }
      toast.success("Data semester diperbarui.");
    } else {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Sesi berakhir. Silakan masuk kembali.");
        return;
      }
      const { error } = await supabase.from("semesters").insert({ ...payload, user_id: user.id });
      if (error) {
        toast.error(`Gagal menambah semester: ${error.message}`);
        return;
      }
      toast.success("Semester baru ditambahkan.");
    }
    setModalOpen(false);
    refresh();
  }

  async function remove(id: string) {
    const { error } = await supabase.from("semesters").delete().eq("id", id);
    if (error) {
      toast.error(`Gagal menghapus semester: ${error.message}`);
      return;
    }
    toast.success("Semester dihapus.");
    refresh();
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.settingsPage.title}
        description={t.settingsPage.desc}
      />

      <Card className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">User Account</p>
        <p className="mt-1 text-sm font-medium text-slate-100">{email || "Authenticated Student"}</p>
        <Button variant="secondary" className="mt-3" onClick={handleLogout}>
          Logout
        </Button>
      </Card>

      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-slate-100">Semester Catalog</h2>
          <p className="text-xs text-slate-400">Konfigurasi semester akademik dan rentang tanggal perkuliahan.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={15} /> Add Semester
        </Button>
      </div>

      <div className="space-y-2">
        {semesters.map((s) => (
          <Card key={s.id} className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              {s.is_current && <Star size={15} className="text-amber-400 fill-amber-400 shrink-0" />}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-100 truncate">
                  {s.label || `${s.academic_year} · Semester ${s.semester_number}`}
                </p>
                <p className="text-xs text-slate-400 font-mono tabular-nums truncate">
                  {s.start_date ?? "TBD"} — {s.end_date ?? "TBD"}
                </p>
              </div>
              {s.is_current && <Badge color="blue">Active</Badge>}
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-slate-800/80 pt-2 sm:border-0 sm:pt-0 shrink-0">
              <button
                onClick={() => {
                  setCurrentSemesterId(s.id);
                  toast.info(`Beralih ke ${s.label || `Semester ${s.semester_number}`}.`);
                }}
                className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition cursor-pointer px-2 py-1"
              >
                Set Active
              </button>
              <button
                onClick={() => openEdit(s)}
                className="p-1 text-slate-400 hover:text-slate-200 transition cursor-pointer"
                title="Edit Semester"
              >
                <Pencil size={15} />
              </button>
              <button
                onClick={() => setConfirmDeleteId(s.id)}
                className="p-1 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                title="Delete Semester"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </Card>
        ))}
        {semesters.length === 0 && (
          <EmptyState text='Belum ada semester tercatat. Tambahkan semester awal Anda, mis. "2026/2027 — Semester 1".' />
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={form.id ? "Edit Semester" : "New Semester"}>
        <form onSubmit={save} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Academic Year">
              <Input
                value={form.academic_year}
                onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
                placeholder="2026/2027"
                required
              />
            </Field>
            <Field label="Semester Number">
              <Input
                type="number"
                min={1}
                max={14}
                value={form.semester_number}
                onChange={(e) => setForm({ ...form, semester_number: e.target.value })}
                required
              />
            </Field>
          </div>
          <Field label="Semester Label (Optional)">
            <Input
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              placeholder="e.g. Semester 1 - Ganjil"
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Start Date">
              <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </Field>
            <Field label="End Date">
              <Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.is_current}
              onChange={(e) => setForm({ ...form, is_current: e.target.checked })}
              className="rounded border-slate-700 bg-[#0B1120] text-blue-600 focus:ring-blue-500"
            />
            Set as currently active semester
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Semester</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title="Hapus Semester"
        description="Hapus semester ini? Data terkait (tugas, catatan, mata kuliah) akan dilepaskan tautannya dari semester ini."
        confirmLabel="Ya, Hapus Semester"
        onConfirm={async () => {
          if (confirmDeleteId) await remove(confirmDeleteId);
        }}
      />
    </div>
  );
}
