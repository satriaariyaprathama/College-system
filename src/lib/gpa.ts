import type { Course } from "@/lib/types";

export const GRADE_POINTS: Record<string, number> = {
  "A": 4.00,
  "A-": 3.75,
  "AB": 3.50,
  "B+": 3.25,
  "B": 3.00,
  "BC": 2.50,
  "C": 2.00,
  "D": 1.00,
  "E": 0.00,
};

export const DEFAULT_SEMESTER_SKS: Record<number, number> = {
  1: 20,
  2: 20,
  3: 20,
  4: 20,
  5: 20,
  6: 20,
  7: 14,
  8: 10,
};

export interface WorkloadEvaluation {
  status: "unregistered" | "underload" | "optimal" | "heavy" | "overload";
  label: string;
  badgeColor: "zinc" | "amber" | "emerald" | "indigo" | "red";
  description: string;
}

/**
 * Calculates weighted Grade Point Average (GPA / IPS) for a list of courses.
 * GPA = sum(credits * GRADE_POINTS[target_grade ?? 'A']) / sum(credits)
 */
export function calculateCoursesGpa(courses: Course[]): {
  gpa: number;
  formatted: string;
  totalCredits: number;
} {
  if (!courses || courses.length === 0) {
    return { gpa: 0, formatted: "0.00", totalCredits: 0 };
  }

  let totalCredits = 0;
  let totalGradePoints = 0;

  for (const c of courses) {
    const credits = c.credits || 0;
    const grade = (c.target_grade || "A").trim().toUpperCase();
    const point = GRADE_POINTS[grade] ?? 4.00;
    totalCredits += credits;
    totalGradePoints += credits * point;
  }

  if (totalCredits === 0) {
    return { gpa: 0, formatted: "0.00", totalCredits: 0 };
  }

  const gpa = totalGradePoints / totalCredits;
  const rounded = Math.round(gpa * 100) / 100;
  return {
    gpa: rounded,
    formatted: gpa.toFixed(2),
    totalCredits,
  };
}

/**
 * Evaluates active credit workload and returns risk telemetry status.
 */
export function evaluateSksWorkload(
  activeSks: number,
  semesterNumber: number = 1
): WorkloadEvaluation {
  if (activeSks === 0) {
    return {
      status: "unregistered",
      label: "No Credits Enrolled",
      badgeColor: "zinc",
      description: "No courses registered in the active semester catalog yet.",
    };
  }

  if (activeSks < 15 && semesterNumber <= 6) {
    return {
      status: "underload",
      label: "Underload Pace",
      badgeColor: "amber",
      description: `${activeSks} SKS is below the standard 18–20 SKS pace for on-time graduation.`,
    };
  }

  if (activeSks <= 21) {
    return {
      status: "optimal",
      label: "Optimal Workload",
      badgeColor: "emerald",
      description: `${activeSks} SKS is within the ideal academic credit load range.`,
    };
  }

  if (activeSks <= 24) {
    return {
      status: "heavy",
      label: "Maximum Credit Load",
      badgeColor: "indigo",
      description: `${activeSks} SKS is a heavy workload. Strict deadline & attendance discipline required.`,
    };
  }

  return {
    status: "overload",
    label: "Credit Overload Risk",
    badgeColor: "red",
    description: `${activeSks} SKS exceeds standard university semester credit limits (24 SKS max).`,
  };
}

/**
 * Calculates cumulative SKS earned/planned from semester 1 up to activeSemesterNumber.
 */
export function calculateCumulativeSks(
  activeSemesterNumber: number = 1,
  currentSemesterActiveSks: number = 0,
  customSksMap?: Record<number, number>
): number {
  let total = 0;
  const maxSmt = Math.min(8, Math.max(1, activeSemesterNumber));
  for (let s = 1; s <= maxSmt; s++) {
    if (s === activeSemesterNumber && currentSemesterActiveSks > 0) {
      total += currentSemesterActiveSks;
    } else {
      total += customSksMap?.[s] ?? DEFAULT_SEMESTER_SKS[s] ?? 20;
    }
  }
  return total;
}

/**
 * Calculates projected cumulative GPA (IPK) across semesters up to activeSemesterNumber.
 */
export function calculateProjectedCumulativeGpa(
  targetIpkMap?: Record<number, string>,
  activeSemesterNumber: number = 1,
  currentSemesterGpa?: number
): { ipk: number; formatted: string } {
  const maxSmt = Math.min(8, Math.max(1, activeSemesterNumber));
  let totalPoints = 0;
  let count = 0;
  for (let s = 1; s <= maxSmt; s++) {
    if (s === activeSemesterNumber && currentSemesterGpa !== undefined && currentSemesterGpa > 0) {
      totalPoints += currentSemesterGpa;
      count++;
    } else if (targetIpkMap?.[s]) {
      const val = parseFloat(targetIpkMap[s]);
      if (!isNaN(val) && val > 0) {
        totalPoints += val;
        count++;
      }
    } else {
      totalPoints += 3.85;
      count++;
    }
  }
  const ipk = count > 0 ? totalPoints / count : 0;
  return {
    ipk: Math.round(ipk * 100) / 100,
    formatted: ipk.toFixed(2),
  };
}

/**
 * Reads user roadmap SKS and target IPK configuration from localStorage.
 */
export function getRoadmapConfig(userId?: string): {
  sks: Record<number, number>;
  ipk: Record<number, string>;
} {
  if (typeof window === "undefined" || !userId) {
    return { sks: DEFAULT_SEMESTER_SKS, ipk: {} };
  }
  try {
    const saved = localStorage.getItem(`kh_roadmap_sks_${userId}`);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === "object") {
        return {
          sks: { ...DEFAULT_SEMESTER_SKS, ...(parsed.sks ?? {}) },
          ipk: parsed.ipk ?? {},
        };
      }
    }
  } catch (err) {
    console.error("Failed to read roadmap config:", err);
  }
  return { sks: DEFAULT_SEMESTER_SKS, ipk: {} };
}

/**
 * Persists user roadmap SKS and target IPK configuration to localStorage.
 */
export function saveRoadmapConfig(
  userId: string,
  config: { sks: Record<number, number>; ipk?: Record<number, string> }
): void {
  if (typeof window === "undefined" || !userId) return;
  try {
    localStorage.setItem(`kh_roadmap_sks_${userId}`, JSON.stringify(config));
  } catch (err) {
    console.error("Failed to save roadmap config:", err);
  }
}
