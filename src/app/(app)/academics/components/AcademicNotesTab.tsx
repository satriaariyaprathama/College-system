"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import {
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
import type { LectureNote, Course, CourseStudySession } from "@/lib/types";
import { Plus, Pencil, Trash2, Search, BookOpen, ExternalLink, AlertTriangle, CheckCircle2 } from "lucide-react";
import { sanitizeUrl } from "@/lib/utils";

const emptyForm = {
  id: "" as string | null,
  course: "",
  course_id: "" as string | null,
  meeting_number: "",
  note_date: "",
  topic: "",
  key_concepts: "",
  notes: "",
  unclear_points: "",
  conclusion: "",
  link: "",
};

function resolveNoteCourse(note: LectureNote, courses: Course[]): Course | undefined {
  if (note.course_id) {
    const found = courses.find((c) => c.id === note.course_id);
    if (found) return found;
  }
  if (note.course && note.course.trim()) {
    const clean = note.course.trim().toLowerCase();
    return courses.find((c) => c.name.trim().toLowerCase() === clean);
  }
  return undefined;
}

export default function AcademicNotesTab({ courses }: { courses: Course[] }) {
  const supabase = createClient();
  const toast = useToast();
  const { currentSemesterId } = useSemesters();
  const [items, setItems] = useState<LectureNote[]>([]);
  const [resolvedNoteIds, setResolvedNoteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<string>("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("lecture_notes")
      .select("*")
      .order("note_date", { ascending: false, nullsFirst: false });

    if (currentSemesterId) {
      query = query.eq("semester_id", currentSemesterId);
    }

    const [{ data, error }, { data: resolvedRows }] = await Promise.all([
      query,
      supabase
        .from("course_study_sessions")
        .select("lecture_note_id")
        .eq("is_unclear_resolved", true)
        .not("lecture_note_id", "is", null),
    ]);

    if (error) {
      toast.error(`Gagal memuat catatan kuliah: ${error.message}`);
      setItems([]);
    } else {
      setItems((data as LectureNote[]) ?? []);
    }

    const resolvedSet = new Set<string>();
    for (const r of (resolvedRows as Pick<CourseStudySession, "lecture_note_id">[]) ?? []) {
      if (r.lecture_note_id) resolvedSet.add(r.lecture_note_id);
    }
    setResolvedNoteIds(resolvedSet);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSemesterId]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = q.toLowerCase();
    return items.filter((n) => {
      const courseObj = resolveNoteCourse(n, courses);
      if (selectedCourseFilter) {
        const matchId = n.course_id === selectedCourseFilter || courseObj?.id === selectedCourseFilter;
        const matchName = n.course === selectedCourseFilter || courseObj?.name === selectedCourseFilter;
        if (!matchId && !matchName) return false;
      }
      const courseName = courseObj?.name ?? n.course;
      return (
        courseName.toLowerCase().includes(term) ||
        (n.topic ?? "").toLowerCase().includes(term) ||
        (n.notes ?? "").toLowerCase().includes(term) ||
        (n.key_concepts ?? "").toLowerCase().includes(term)
      );
    });
  }, [items, q, selectedCourseFilter, courses]);

  function openCreate() {
    const defaultCourse = courses[0];
    setForm({
      ...emptyForm,
      course: defaultCourse?.name ?? "",
      course_id: defaultCourse?.id ?? null,
      note_date: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  }

  function openEdit(n: LectureNote) {
    const matched = resolveNoteCourse(n, courses);
    setForm({
      id: n.id,
      course: matched ? matched.name : n.course,
      course_id: matched ? matched.id : (n.course_id ?? null),
      meeting_number: n.meeting_number?.toString() ?? "",
      note_date: n.note_date ?? "",
      topic: n.topic ?? "",
      key_concepts: n.key_concepts ?? "",
      notes: n.notes ?? "",
      unclear_points: n.unclear_points ?? "",
      conclusion: n.conclusion ?? "",
      link: n.link ?? "",
    });
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const matchedCourse = courses.find((c) => c.id === form.course_id);
    if (!matchedCourse && courses.length > 0) {
      toast.error("Pilih mata kuliah yang valid dari katalog.");
      return;
    }

    const payload = {
      course: matchedCourse ? matchedCourse.name : form.course.trim(),
      course_id: form.course_id || null,
      meeting_number: form.meeting_number ? Number(form.meeting_number) : null,
      note_date: form.note_date || null,
      topic: form.topic ? form.topic.trim() : null,
      key_concepts: form.key_concepts ? form.key_concepts.trim() : null,
      notes: form.notes ? form.notes.trim() : null,
      unclear_points: form.unclear_points ? form.unclear_points.trim() : null,
      conclusion: form.conclusion ? form.conclusion.trim() : null,
      link: form.link ? form.link.trim() : null,
      semester_id: currentSemesterId,
    };

    if (form.id) {
      const { error } = await supabase.from("lecture_notes").update(payload).eq("id", form.id);
      if (error) {
        toast.error(`Gagal memperbarui catatan: ${error.message}`);
        return;
      }
      toast.success("Catatan kuliah diperbarui.");
    } else {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Sesi login berakhir. Silakan masuk kembali.");
        return;
      }
      const { error } = await supabase.from("lecture_notes").insert({ ...payload, user_id: user.id });
      if (error) {
        toast.error(`Gagal menyimpan catatan: ${error.message}`);
        return;
      }
      toast.success("Catatan kuliah berhasil disimpan.");
    }
    setModalOpen(false);
    load();
  }

  async function remove(id: string) {
    const { error } = await supabase.from("lecture_notes").delete().eq("id", id);
    if (error) {
      toast.error(`Gagal menghapus catatan: ${error.message}`);
      return;
    }
    toast.success("Catatan kuliah dihapus.");
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="flex flex-col sm:flex-row flex-1 items-stretch sm:items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari konsep, topik, atau materi kuliah..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full rounded-lg border border-slate-700/90 bg-[#0B1120] pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {courses.length > 0 && (
            <select
              value={selectedCourseFilter}
              onChange={(e) => setSelectedCourseFilter(e.target.value)}
              className="w-full sm:w-auto rounded-lg border border-slate-700/90 bg-[#0B1120] px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.code ? `(${c.code})` : ""}
                </option>
              ))}
            </select>
          )}
        </div>

        <Button onClick={openCreate} className="w-full sm:w-auto shrink-0 whitespace-nowrap">
          <Plus size={15} /> Catatan Baru
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400 py-6 text-center">Memuat catatan kuliah...</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={22} />}
          text="Belum ada ringkasan kuliah semester ini. Catat konsep kunci dan poin 'belum paham' selepas kelas agar mudah diselesaikan di Study Flight Deck."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((n) => {
            const courseObj = resolveNoteCourse(n, courses);
            const safeLink = sanitizeUrl(n.link);
            const isDoubtResolved = resolvedNoteIds.has(n.id);

            return (
              <Card key={n.id} className="min-w-0 max-w-full overflow-hidden flex flex-col justify-between">
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-2.5 mb-2.5">
                    <div className="min-w-0 flex-1 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1.5 rounded bg-blue-950/70 border border-blue-500/30 px-2 py-0.5 text-[11px] font-semibold text-blue-300 truncate max-w-full">
                        <BookOpen size={12} className="shrink-0" />
                        <span className="truncate">{courseObj?.name ?? n.course}</span>
                      </span>
                      {n.meeting_number && (
                        <span className="text-xs font-medium text-slate-400 font-mono tabular-nums shrink-0">
                          Pertemuan {n.meeting_number}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEdit(n)}
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer"
                        title="Edit Catatan"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(n.id)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-950/40 hover:text-rose-400 transition cursor-pointer"
                        title="Hapus Catatan"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {n.topic && (
                    <h4 className="text-sm font-semibold text-slate-100 mb-1.5 break-words">
                      {n.topic}
                    </h4>
                  )}

                  {n.key_concepts && (
                    <div className="mb-2 rounded-md bg-slate-900/80 p-2 text-xs text-slate-300 border border-slate-800">
                      <p className="font-semibold text-blue-400 text-[11px] mb-0.5">Konsep Kunci:</p>
                      <p className="line-clamp-3 whitespace-pre-wrap">{n.key_concepts}</p>
                    </div>
                  )}

                  {n.notes && (
                    <p className="text-xs text-slate-400 line-clamp-4 whitespace-pre-wrap mb-2">
                      {n.notes}
                    </p>
                  )}

                  {n.unclear_points && (
                    <div
                      className={`mt-2 rounded-md p-2 text-xs border ${
                        isDoubtResolved
                          ? "bg-emerald-950/30 border-emerald-500/30 text-emerald-200"
                          : "bg-amber-950/30 border-amber-500/30 text-amber-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="font-semibold text-[11px] flex items-center gap-1">
                          {isDoubtResolved ? (
                            <>
                              <CheckCircle2 size={12} className="text-emerald-400" /> Poin Belum Paham (Tuntas)
                            </>
                          ) : (
                            "Poin Belum Paham:"
                          )}
                        </span>
                        {!isDoubtResolved && (
                          <Link href="/learning" className="text-[10px] font-semibold text-amber-300 hover:underline">
                            Selesaikan di Study Deck →
                          </Link>
                        )}
                      </div>
                      <span className="line-clamp-2">{n.unclear_points}</span>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
                  <span className="font-mono tabular-nums">{n.note_date ?? "Tanpa tanggal"}</span>
                  {safeLink && (
                    <a
                      href={safeLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-blue-400 hover:underline"
                    >
                      <ExternalLink size={12} /> Materi / Slide
                    </a>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Form Lecture Note */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Edit Catatan Kuliah" : "Catatan Kuliah Baru"}
      >
        <form onSubmit={save} className="max-h-[75vh] space-y-3.5 overflow-y-auto pr-1">
          {courses.length === 0 && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-950/30 p-3 text-xs text-amber-200 flex items-start gap-2">
              <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
              <span>Silakan daftarkan mata kuliah pada tab Tactical Course Deck terlebih dahulu sebelum membuat catatan.</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Mata Kuliah">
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
                required
                disabled={courses.length === 0}
              >
                <option value="">Pilih Mata Kuliah...</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code ? `[${c.code}] ` : ""}{c.name} ({c.credits} SKS)
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Pertemuan Ke-">
              <Input
                type="number"
                min="1"
                max="20"
                value={form.meeting_number}
                onChange={(e) => setForm({ ...form, meeting_number: e.target.value })}
                placeholder="1..14"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Tanggal Kuliah">
              <Input
                type="date"
                value={form.note_date}
                onChange={(e) => setForm({ ...form, note_date: e.target.value })}
              />
            </Field>
            <Field label="Topik / Materi">
              <Input
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                placeholder="Topik pertemuan hari ini"
              />
            </Field>
          </div>

          <Field label="Konsep Kunci / Intisari">
            <Textarea
              rows={3}
              value={form.key_concepts}
              onChange={(e) => setForm({ ...form, key_concepts: e.target.value })}
              placeholder="Poin inti atau definisi penting..."
            />
          </Field>

          <Field label="Ringkasan Terstruktur">
            <Textarea
              rows={4}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Penjelasan detail atau contoh kode..."
            />
          </Field>

          <Field label="Materi Belum Paham (Actionable Doubts)">
            <Input
              value={form.unclear_points}
              onChange={(e) => setForm({ ...form, unclear_points: e.target.value })}
              placeholder="Akan otomatis masuk ke antrean Study Flight Deck..."
            />
          </Field>

          <Field label="Kesimpulan">
            <Input
              value={form.conclusion}
              onChange={(e) => setForm({ ...form, conclusion: e.target.value })}
              placeholder="Kesimpulan utama sesi ini"
            />
          </Field>

          <Field label="Link Materi / Slide / LMS">
            <Input
              value={form.link}
              onChange={(e) => setForm({ ...form, link: e.target.value })}
              placeholder="https://..."
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={courses.length === 0}>
              Simpan Catatan
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title="Hapus Catatan Kuliah"
        description="Catatan kuliah yang dihapus tidak dapat dikembalikan."
        confirmLabel="Ya, Hapus Catatan"
        onConfirm={async () => {
          if (confirmDeleteId) await remove(confirmDeleteId);
        }}
      />
    </div>
  );
}
