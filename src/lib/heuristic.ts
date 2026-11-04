import { differenceInHours, isBefore, parseISO } from "date-fns";
import type { Task, Course, LectureNote, DpaGuidance } from "@/lib/types";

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

interface ComputeHeuristicParams {
  tasks: Task[];
  courses: Course[];
  notes?: LectureNote[];
  dpaGuidances?: DpaGuidance[];
  targetDate?: Date;
}

/**
 * Evaluates academic health status based on real-time evidence telemetry at targetDate.
 */
export function computeAcademicHeuristic({
  tasks,
  courses,
  notes = [],
  dpaGuidances = [],
  targetDate = new Date(),
}: ComputeHeuristicParams): HeuristicReport {
  let score = 100;
  const evidence: HeuristicEvidence[] = [];

  const totalActiveSks = courses.reduce((acc, c) => acc + (c.credits || 0), 0);

  // 1. Task Overdue Analysis
  const overdueTasks: Task[] = [];
  const activeTasks = tasks.filter((t) => t.status !== "done");

  activeTasks.forEach((t) => {
    if (!t.due_date) return;
    const due = parseISO(t.due_date);
    if (isBefore(due, targetDate)) {
      overdueTasks.push(t);
      const course = courses.find((c) => c.id === t.course_id || c.name === t.course);
      const creditsWeight = course ? Math.max(1, course.credits / 3) : 1;
      const priorityWeight = t.priority === "high" ? 10 : t.priority === "medium" ? 6 : 3;
      const penalty = Math.round(priorityWeight * creditsWeight);

      score -= penalty;

      evidence.push({
        category: "overdue",
        severity: "danger",
        title: `Overdue Assignment: ${t.title}`,
        description: `${t.priority.toUpperCase()} priority assignment (${course?.name ?? t.course ?? "General"}) is past due date (Penalty: -${penalty} pts).`,
      });
    }
  });

  // 2. E-Learning Deadline & Submission Radar (<= 48 Hours)
  let pendingUploads = 0;
  activeTasks.forEach((t) => {
    if (!t.due_date) return;
    const due = parseISO(t.due_date);
    const diffHours = differenceInHours(due, targetDate);

    // If due within next 48 hours and not yet overdue
    if (diffHours >= 0 && diffHours <= 48) {
      const isSubmitted = t.submission_state === "submitted";
      const isReady = t.submission_state === "ready_to_upload";

      if (!isSubmitted) {
        pendingUploads++;
        const isElearning = t.source === "elearning";
        const penalty = isElearning ? (isReady ? 3 : 7) : 4;
        score -= penalty;

        evidence.push({
          category: "elearning",
          severity: isElearning && !isReady ? "danger" : "warning",
          title: `Upcoming Deadline in ${diffHours}h: ${t.title}`,
          description: isElearning
            ? `LMS assignment not yet marked "submitted" (Current: ${t.submission_state}). Submit prior to LMS portal lock!`
            : `Assignment "${t.title}" is due in ${diffHours} hours.`,
        });
      }
    }
  });

  // 3. Attendance Safety 75% Radar
  let attendanceAlerts = 0;
  courses.forEach((c) => {
    const total = c.total_meetings || 14;
    const maxAllowed = Math.floor(total * 0.25); // Typically 3 for 14 sessions
    const remaining = maxAllowed - c.absent_count;

    if (remaining < 0) {
      attendanceAlerts++;
      score -= 25;
      evidence.push({
        category: "attendance",
        severity: "danger",
        title: `Critical Attendance Alert: ${c.name}`,
        description: `Absence count at ${c.absent_count}/${maxAllowed} permitted sessions. Attendance below 75% threshold — exam disqualification risk!`,
      });
    } else if (remaining === 0) {
      attendanceAlerts++;
      score -= 14;
      evidence.push({
        category: "attendance",
        severity: "danger",
        title: `75% Attendance Threshold Reached: ${c.name}`,
        description: `Full absence quota consumed (${c.absent_count}/${maxAllowed} absences). Zero remaining allowance permitted!`,
      });
    } else if (remaining === 1) {
      attendanceAlerts++;
      score -= 8;
      evidence.push({
        category: "attendance",
        severity: "warning",
        title: `Attendance Warning: ${c.name}`,
        description: `Only 1 absence remaining before breaching 75% threshold (${c.absent_count}/${maxAllowed} used).`,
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
        title: "Low Lecture Note Coverage",
        description: `Only ${coursesWithNotes.size} of ${courses.length} enrolled courses have documented study summaries.`,
      });
    } else if (coverageRatio >= 0.7) {
      evidence.push({
        category: "pacing",
        severity: "positive",
        title: "Solid Knowledge Retention",
        description: `${coursesWithNotes.size}/${courses.length} courses documented with structured lecture notes.`,
      });
    }
  }

  // 5. Academic Advisor (DPA) Milestone
  const completedDpa = dpaGuidances.filter((d) => d.is_completed).length;
  if (dpaGuidances.length > 0 && completedDpa === 0) {
    evidence.push({
      category: "pacing",
      severity: "warning",
      title: "Academic Advisor (DPA) Milestone Pending",
      description: "No completed advisory sessions recorded for this semester (Target: 3 sessions).",
    });
  }

  // 6. Credit Workload Assessment
  if (totalActiveSks > 21 && (activeTasks.length > 0 || overdueTasks.length > 0)) {
    evidence.push({
      category: "pacing",
      severity: overdueTasks.length > 0 ? "danger" : "warning",
      title: "High Credit Workload Alert",
      description: `Active load of ${totalActiveSks} SKS with ${activeTasks.length} active assignment(s) requires strict schedule and deadline discipline.`,
    });
  }

  // 7. Positive feedback if all clear
  if (overdueTasks.length === 0 && attendanceAlerts === 0 && pendingUploads === 0) {
    evidence.push({
      category: "pacing",
      severity: "positive",
      title: "Optimal Flight Control",
      description: "Zero overdue assignments, attendance safely above 75% threshold, and LMS submission pipeline on track.",
    });
  }

  // Clamp score
  const finalScore = Math.max(0, Math.min(100, score));

  // Determine status
  const status: "optimal" | "attention" | "critical" =
    finalScore >= 80 ? "optimal" : finalScore >= 55 ? "attention" : "critical";

  // Formulate Prescription
  let prescription = "All academic telemetry parameters are within optimal flight zone. Maintain current momentum!";
  if (overdueTasks.length > 0 && attendanceAlerts > 0) {
    prescription = `Urgent action required: Clear ${overdueTasks.length} overdue task(s) immediately and ensure perfect attendance in flagged courses.`;
  } else if (pendingUploads > 0) {
    prescription = `Priority upload: Complete and submit ${pendingUploads} assignment(s) due within 48 hours to the LMS portal.`;
  } else if (overdueTasks.length > 0) {
    prescription = `Clear the backlog of ${overdueTasks.length} overdue assignment(s) to recover academic health telemetry score.`;
  } else if (attendanceAlerts > 0) {
    prescription = "Strict attendance required this week: Course(s) approaching or breaching the 75% attendance threshold.";
  } else if (finalScore < 80) {
    prescription = "Enhance lecture note documentation and complete pending academic advisor milestones.";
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
