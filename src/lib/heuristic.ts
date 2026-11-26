import { isValid } from "date-fns";
import { parseDeadline } from "@/lib/date";
import type { Task, Course, LectureNote, DpaGuidance } from "@/lib/types";
import type { Lang } from "@/lib/i18n";

export interface HeuristicEvidence {
  category: "overdue" | "elearning" | "attendance" | "pacing";
  severity: "danger" | "warning" | "positive";
  title: string;
  description: string;
}

export interface HeuristicReport {
  score: number; // 0 - 100
  status: "optimal" | "attention" | "critical";
  evidence: HeuristicEvidence[];
  prescription: string; // Actionable prescriptive recommendation
  metrics: {
    activeTasks: number;
    overdueTasks: number;
    attendanceAlerts: number;
    pendingUploads: number;
    totalActiveSks: number;
  };
}

export type AttendanceTier = "safe" | "warning" | "limit" | "cekal";

export interface AttendanceStatusInfo {
  tier: AttendanceTier;
  label: string;
  totalMeetings: number;
  maxAllowedAbsent: number;
  absentCount: number;
  remainingQuota: number;
  attendancePercent: number;
  quotaUsedPercent: number;
}

/**
 * Evaluates UAD 75% attendance rule (14 meetings default -> max 3 absences permitted, >= 4 = Cekal UAS).
 */
export function evaluateUadAttendance(
  absentCountRaw: number | null | undefined,
  totalMeetingsRaw: number | null | undefined,
  lang: Lang = "id"
): AttendanceStatusInfo {
  const isId = lang === "id";
  const totalMeetings = Math.max(1, Number(totalMeetingsRaw) || 14);
  const absentCount = Math.max(0, Number(absentCountRaw) || 0);
  const maxAllowedAbsent = Math.floor(totalMeetings * 0.25);
  const remainingQuota = maxAllowedAbsent - absentCount;
  const attendancePercent = Math.max(
    0,
    Math.min(100, Math.round(((totalMeetings - absentCount) / totalMeetings) * 100))
  );
  const quotaUsedPercent =
    maxAllowedAbsent > 0
      ? Math.min(100, Math.round((absentCount / maxAllowedAbsent) * 100))
      : absentCount > 0
      ? 100
      : 0;

  let tier: AttendanceTier = "safe";
  let label = isId ? "Aman" : "Safe";

  if (remainingQuota < 0) {
    tier = "cekal";
    label = isId
      ? "Cekal UAS (Kehadiran < 75%)"
      : "Exam Barred (Attendance < 75%)";
  } else if (remainingQuota === 0) {
    tier = "limit";
    label = isId ? "Batas Akhir (0 sisa)" : "Final Limit (0 left)";
  } else if (remainingQuota === 1) {
    tier = "warning";
    label = isId ? "Waspada (1 sisa)" : "Warning (1 left)";
  }

  return {
    tier,
    label,
    totalMeetings,
    maxAllowedAbsent,
    absentCount,
    remainingQuota,
    attendancePercent,
    quotaUsedPercent,
  };
}

interface ComputeHeuristicParams {
  tasks: Task[];
  courses: Course[];
  notes?: Pick<LectureNote, "course_id" | "course">[];
  dpaGuidances?: DpaGuidance[];
  targetDate?: Date;
  lang?: Lang;
}

const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

/**
 * Evaluates academic health status based on real-time evidence telemetry at targetDate.
 */
export function computeAcademicHeuristic({
  tasks,
  courses,
  notes = [],
  dpaGuidances = [],
  targetDate = new Date(),
  lang = "id",
}: ComputeHeuristicParams): HeuristicReport {
  const isId = lang === "id";
  let score = 100;
  const evidence: HeuristicEvidence[] = [];

  const totalActiveSks = courses.reduce((acc, c) => acc + (c.credits || 0), 0);
  const targetMs = targetDate.getTime();

  // 1 & 2. Mutually Exclusive Task Overdue & <=48h E-Learning Deadline Radar (eliminates -0 double penalty)
  const overdueTasks: Task[] = [];
  const activeTasks = tasks.filter((t) => t.status !== "done");
  let pendingUploads = 0;

  activeTasks.forEach((t) => {
    if (!t.due_date) return;
    const due = parseDeadline(t.due_date);
    if (!isValid(due)) return;

    const diffMs = due.getTime() - targetMs;

    if (diffMs < 0) {
      overdueTasks.push(t);
      const course = courses.find((c) => c.id === t.course_id || c.name === t.course);
      const creditsWeight = course ? Math.max(1, course.credits / 3) : 1;
      const priorityWeight = t.priority === "high" ? 10 : t.priority === "medium" ? 6 : 3;
      const penalty = Math.round(priorityWeight * creditsWeight);

      score -= penalty;

      evidence.push({
        category: "overdue",
        severity: "danger",
        title: isId ? `Tugas Terlambat: ${t.title}` : `Overdue Assignment: ${t.title}`,
        description: isId
          ? `Tugas prioritas ${t.priority.toUpperCase()} (${course?.name ?? t.course ?? "Umum"}) telah melewati tenggat waktu (Penalti: -${penalty} poin).`
          : `${t.priority.toUpperCase()} priority assignment (${course?.name ?? t.course ?? "General"}) is past due date (Penalty: -${penalty} pts).`,
      });
      return;
    }

    if (diffMs <= FORTY_EIGHT_HOURS_MS) {
      const isSubmitted = t.submission_state === "submitted";
      const isReady = t.submission_state === "ready_to_upload";

      if (!isSubmitted) {
        pendingUploads++;
        const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
        const isElearning = t.source === "elearning";
        const penalty = isElearning ? (isReady ? 3 : 7) : 4;
        score -= penalty;

        evidence.push({
          category: "elearning",
          severity: isElearning && !isReady ? "danger" : "warning",
          title: isId
            ? `Tenggat dalam ${diffHours} jam: ${t.title}`
            : `Upcoming Deadline in ${diffHours}h: ${t.title}`,
          description: isElearning
            ? isId
              ? `Tugas LMS belum berstatus "Sudah Terunggah (Moodle)". Segera unggah sebelum portal E-Learning terkunci!`
              : `LMS assignment not yet marked "Submitted". Submit prior to LMS portal lock!`
            : isId
            ? `Tugas "${t.title}" jatuh tempo dalam ${diffHours} jam.`
            : `Assignment "${t.title}" is due in ${diffHours} hours.`,
        });
      }
    }
  });

  // 3. Attendance Safety 75% Radar (UAD Standard)
  let attendanceAlerts = 0;
  courses.forEach((c) => {
    const att = evaluateUadAttendance(c.absent_count, c.total_meetings, lang);

    if (att.tier === "cekal") {
      attendanceAlerts++;
      score -= 25;
      evidence.push({
        category: "attendance",
        severity: "danger",
        title: isId
          ? `Cekal UAS (Kehadiran < 75%): ${c.name}`
          : `Exam Barred (Attendance < 75%): ${c.name}`,
        description: isId
          ? `Absen ${att.absentCount}/${att.maxAllowedAbsent} melebihi batas kuota (${att.attendancePercent}% hadir, di bawah syarat minimal 75%).`
          : `Absences ${att.absentCount}/${att.maxAllowedAbsent} exceed permitted quota (${att.attendancePercent}% present, below 75% minimum threshold).`,
      });
    } else if (att.tier === "limit") {
      attendanceAlerts++;
      score -= 14;
      evidence.push({
        category: "attendance",
        severity: "danger",
        title: isId ? `Batas Akhir 75%: ${c.name}` : `75% Final Limit: ${c.name}`,
        description: isId
          ? `Kuota absen habis (${att.absentCount}/${att.maxAllowedAbsent}). Tidak boleh absen lagi hingga UAS!`
          : `Absence quota exhausted (${att.absentCount}/${att.maxAllowedAbsent}). Zero absences remaining until final exams!`,
      });
    } else if (att.tier === "warning") {
      attendanceAlerts++;
      score -= 8;
      evidence.push({
        category: "attendance",
        severity: "warning",
        title: isId ? `Waspada Presensi: ${c.name}` : `Attendance Warning: ${c.name}`,
        description: isId
          ? `Sisa 1 kuota absen sebelum menyentuh batas 75% (${att.absentCount}/${att.maxAllowedAbsent} terpakai).`
          : `Only 1 absence remaining before hitting the 75% threshold (${att.absentCount}/${att.maxAllowedAbsent} used).`,
      });
    }
  });

  // 4. Knowledge / Pacing Coverage
  if (courses.length > 0) {
    const coursesWithNotes = new Set(
      notes.map((n) => n.course_id || n.course).filter(Boolean)
    );
    const coverageRatio = coursesWithNotes.size / courses.length;

    if (coverageRatio < 0.3) {
      score -= 5;
      evidence.push({
        category: "pacing",
        severity: "warning",
        title: isId ? "Cakupan Catatan Kuliah Rendah" : "Low Lecture Note Coverage",
        description: isId
          ? `Baru ${coursesWithNotes.size} dari ${courses.length} mata kuliah aktif yang memiliki ringkasan catatan kuliah.`
          : `Only ${coursesWithNotes.size} of ${courses.length} enrolled courses have documented study summaries.`,
      });
    } else if (coverageRatio >= 0.7) {
      evidence.push({
        category: "pacing",
        severity: "positive",
        title: isId ? "Retensi Materi Terjaga Baik" : "Solid Knowledge Retention",
        description: isId
          ? `${coursesWithNotes.size}/${courses.length} mata kuliah sudah terdokumentasi dengan catatan kuliah terstruktur.`
          : `${coursesWithNotes.size}/${courses.length} courses documented with structured lecture notes.`,
      });
    }
  }

  // 5. Academic Advisor (DPA) Milestone
  const completedDpa = dpaGuidances.filter((d) => d.is_completed).length;
  if (dpaGuidances.length > 0 && completedDpa === 0) {
    evidence.push({
      category: "pacing",
      severity: "warning",
      title: isId
        ? "Bimbingan DPA (Dosen Pembimbing) Tertunda"
        : "Academic Advisor (DPA) Milestone Pending",
      description: isId
        ? "Belum ada sesi konsultasi perwalian yang selesai pada semester ini (Target: 3 sesi)."
        : "No completed advisory sessions recorded for this semester (Target: 3 sessions).",
    });
  }

  // 6. Credit Workload Assessment
  if (totalActiveSks > 21 && (activeTasks.length > 0 || overdueTasks.length > 0)) {
    evidence.push({
      category: "pacing",
      severity: overdueTasks.length > 0 ? "danger" : "warning",
      title: isId ? "Peringatan Beban SKS Padat" : "High Credit Workload Alert",
      description: isId
        ? `Beban aktif ${totalActiveSks} SKS dengan ${activeTasks.length} tugas aktif membutuhkan disiplin jadwal dan tenggat yang ketat.`
        : `Active load of ${totalActiveSks} SKS with ${activeTasks.length} active assignment(s) requires strict schedule and deadline discipline.`,
    });
  }

  // 7. Positive feedback if all clear
  if (overdueTasks.length === 0 && attendanceAlerts === 0 && pendingUploads === 0) {
    evidence.push({
      category: "pacing",
      severity: "positive",
      title: isId ? "Kendali Akademik Optimal" : "Optimal Flight Control",
      description: isId
        ? "Nol tugas terlambat, presensi aman di atas ambang batas 75%, dan alur unggahan LMS berjalan lancar."
        : "Zero overdue assignments, attendance safely above 75% threshold, and LMS submission pipeline on track.",
    });
  }

  // Clamp score
  const finalScore = Math.max(0, Math.min(100, score));

  // Determine status
  const status: "optimal" | "attention" | "critical" =
    finalScore >= 80 ? "optimal" : finalScore >= 55 ? "attention" : "critical";

  // Formulate Prescription
  let prescription = isId
    ? "Seluruh parameter telemetri akademik berada di zona optimal. Pertahankan ritme belajar Anda!"
    : "All academic telemetry parameters are within optimal flight zone. Maintain current momentum!";
  if (overdueTasks.length > 0 && attendanceAlerts > 0) {
    prescription = isId
      ? `Tindakan segera: Selesaikan ${overdueTasks.length} tugas yang melewati tenggat dan jaga kehadiran penuh pada mata kuliah bertanda peringatan.`
      : `Urgent action required: Clear ${overdueTasks.length} overdue task(s) immediately and ensure perfect attendance in flagged courses.`;
  } else if (pendingUploads > 0) {
    prescription = isId
      ? `Prioritas unggahan: Tuntaskan dan kirim ${pendingUploads} tugas yang jatuh tempo dalam 48 jam ke portal E-Learning.`
      : `Priority upload: Complete and submit ${pendingUploads} assignment(s) due within 48 hours to the LMS portal.`;
  } else if (overdueTasks.length > 0) {
    prescription = isId
      ? `Selesaikan tunggakan ${overdueTasks.length} tugas yang melewati tenggat untuk memulihkan skor kesehatan akademik.`
      : `Clear the backlog of ${overdueTasks.length} overdue assignment(s) to recover academic health telemetry score.`;
  } else if (attendanceAlerts > 0) {
    prescription = isId
      ? "Wajib hadir minggu ini: Terdapat mata kuliah yang mendekati atau melampaui batas ketidakhadiran 75%."
      : "Strict attendance required this week: Course(s) approaching or breaching the 75% attendance threshold.";
  } else if (finalScore < 80) {
    prescription = isId
      ? "Lengkapi dokumentasi catatan kuliah dan tuntaskan sesi bimbingan DPA yang masih tertunda."
      : "Enhance lecture note documentation and complete pending academic advisor milestones.";
  }

  return {
    score: finalScore,
    status,
    evidence,
    prescription,
    metrics: {
      activeTasks: activeTasks.length,
      overdueTasks: overdueTasks.length,
      attendanceAlerts,
      pendingUploads,
      totalActiveSks,
    },
  };
}
