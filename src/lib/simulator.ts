import type { Course } from "./types";
import {
  DEFAULT_SEMESTER_SKS,
  calculateCoursesGpa,
  calculateCumulativeSks,
  calculateProjectedCumulativeGpa,
  resolveSemesterTargetGpa,
} from "./gpa";

/**
 * Pure what-if math for the 8-Semester Roadmap Simulator.
 * No DOM / Supabase access so it can be verified with `node --test`.
 */

export const SIM_GRADE_OPTIONS = ["A", "A-", "B+", "B", "B-", "C+", "C", "D", "E"] as const;

export const SIM_SEMESTER_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export function clampSemesterSks(value: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 20;
  return Math.max(1, Math.min(24, Math.round(parsed)));
}

/**
 * Normalizes a user-typed GPA to 0.00–4.00 two-decimal string, or "" when invalid.
 */
export function normalizeTargetGpaInput(value: string | number): string {
  const parsed = Number(String(value).trim().replace(",", "."));
  if (!Number.isFinite(parsed) || parsed <= 0) return "";
  return (Math.min(400, Math.round(parsed * 100)) / 100).toFixed(2);
}

/**
 * Applies ephemeral (in-memory) letter-grade overrides for the what-if grade simulator.
 */
export function applyCourseGradeOverrides(
  courses: Course[],
  overrides: Record<string, string>
): Course[] {
  return courses.map((course) => {
    const override = overrides[course.id];
    return override ? { ...course, target_grade: override } : course;
  });
}

export interface WhatIfGpaResult {
  gpa: number;
  formatted: string;
  totalCredits: number;
  gradedCourses: number;
}

/**
 * Weighted IPS from the course catalog after applying what-if letter grades.
 */
export function simulateCourseGradesGpa(
  courses: Course[],
  overrides: Record<string, string>
): WhatIfGpaResult {
  const simulated = applyCourseGradeOverrides(courses, overrides);
  const result = calculateCoursesGpa(simulated);
  return {
    ...result,
    gradedCourses: simulated.filter((course) => (course.credits || 0) > 0).length,
  };
}

export interface TrajectoryPoint {
  semester: number;
  sks: number;
  ips: number;
  ipsFormatted: string;
  cumulativeIpk: number;
  cumulativeIpkFormatted: string;
  cumulativeSks: number;
}

export interface TrajectoryInput {
  sksMap: Record<number, number>;
  targetIpkMap: Record<number, string>;
  activeSemesterNumber: number;
  activeCoursesGpa?: number;
  activeSks?: number;
}

/**
 * Builds the 1..8 semester IPS / cumulative IPK / cumulative SKS trajectory used by
 * the live SVG chart. Future semesters inherit roadmap targets or the resolved
 * fallback target so the curve is always continuous.
 */
export function buildSemesterTrajectory(input: TrajectoryInput): TrajectoryPoint[] {
  return SIM_SEMESTER_NUMBERS.map((semester) => {
    const isActive = semester === input.activeSemesterNumber;
    const activeGpa =
      isActive && input.activeCoursesGpa && input.activeCoursesGpa > 0
        ? input.activeCoursesGpa
        : undefined;
    const resolved = resolveSemesterTargetGpa(
      semester,
      input.targetIpkMap,
      activeGpa
    );
    const smtSks =
      isActive && input.activeSks && input.activeSks > 0
        ? input.activeSks
        : (input.sksMap[semester] ?? DEFAULT_SEMESTER_SKS[semester] ?? 20);
    const cumulative = calculateProjectedCumulativeGpa(
      input.targetIpkMap,
      semester,
      activeGpa,
      input.sksMap,
      isActive ? input.activeSks : undefined
    );
    const cumulativeSks = calculateCumulativeSks(
      semester,
      semester >= input.activeSemesterNumber ? (input.activeSks ?? 0) : 0,
      input.sksMap,
      false
    );

    return {
      semester,
      sks: smtSks,
      ips: resolved.gpa,
      ipsFormatted: resolved.formatted,
      cumulativeIpk: cumulative.ipk,
      cumulativeIpkFormatted: cumulative.formatted,
      cumulativeSks,
    };
  });
}

/**
 * Total planned SKS across 8 semesters from the roadmap targets.
 */
export function projectTotalSks(sksMap: Record<number, number>): number {
  return SIM_SEMESTER_NUMBERS.reduce(
    (total, semester) =>
      total + (sksMap[semester] ?? DEFAULT_SEMESTER_SKS[semester] ?? 20),
    0
  );
}
