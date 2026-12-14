import test from "node:test";
import assert from "node:assert/strict";

import {
  SIM_GRADE_OPTIONS,
  SIM_SEMESTER_NUMBERS,
  applyCourseGradeOverrides,
  buildSemesterTrajectory,
  clampSemesterSks,
  normalizeTargetGpaInput,
  projectTotalSks,
  simulateCourseGradesGpa,
} from "../src/lib/simulator.ts";
import { DEFAULT_SEMESTER_SKS } from "../src/lib/gpa.ts";
import type { Course } from "../src/lib/types.ts";

function makeCourse(partial: Partial<Course> & Pick<Course, "id">): Course {
  return {
    id: partial.id,
    user_id: "user-1",
    semester_id: "sem-1",
    name: partial.name ?? "Course",
    code: partial.code ?? null,
    credits: partial.credits ?? 3,
    lecturer: null,
    day_of_week: null,
    start_time: null,
    end_time: null,
    room: null,
    color: "blue",
    elearning_url: null,
    whatsapp_group_url: null,
    total_meetings: 0,
    absent_count: 0,
    target_grade: partial.target_grade ?? null,
    created_at: "2026-01-01T00:00:00.000Z",
  };
}

test("semester SKS clamp keeps the roadmap inside 1..24", () => {
  assert.equal(clampSemesterSks(0), 1);
  assert.equal(clampSemesterSks(20), 20);
  assert.equal(clampSemesterSks(99), 24);
  assert.equal(clampSemesterSks(Number.NaN), 20);
  assert.equal(clampSemesterSks(18.4), 18);
});

test("target GPA input normalizes comma decimals and rejects invalid values", () => {
  assert.equal(normalizeTargetGpaInput("3,5"), "3.50");
  assert.equal(normalizeTargetGpaInput("3.856"), "3.86");
  assert.equal(normalizeTargetGpaInput("9.9"), "4.00");
  assert.equal(normalizeTargetGpaInput("0"), "");
  assert.equal(normalizeTargetGpaInput("abc"), "");
});

test("grade overrides are ephemeral and never mutate the catalog", () => {
  const courses = [
    makeCourse({ id: "c1", target_grade: "B" }),
    makeCourse({ id: "c2", target_grade: "A" }),
  ];
  const result = applyCourseGradeOverrides(courses, { c1: "A", c2: "E" });

  assert.equal(result[0].target_grade, "A");
  assert.equal(result[1].target_grade, "E");
  assert.equal(courses[0].target_grade, "B");
  assert.equal(courses[1].target_grade, "A");
  assert.equal(SIM_GRADE_OPTIONS[0], "A");
});

test("what-if GPA is credit-weighted with UAD grade points", () => {
  const courses = [
    makeCourse({ id: "c1", credits: 3 }),
    makeCourse({ id: "c2", credits: 1 }),
  ];
  const result = simulateCourseGradesGpa(courses, { c1: "A", c2: "B" });

  assert.equal(result.totalCredits, 4);
  assert.equal(result.gradedCourses, 2);
  assert.equal(result.gpa, 3.75);
  assert.equal(result.formatted, "3.75");
});

test("what-if GPA falls back to zero when no courses are enrolled", () => {
  const result = simulateCourseGradesGpa([], {});
  assert.equal(result.gpa, 0);
  assert.equal(result.formatted, "0.00");
  assert.equal(result.totalCredits, 0);
});

test("trajectory spans 8 semesters and honors roadmap targets", () => {
  const trajectory = buildSemesterTrajectory({
    sksMap: { 1: 20, 2: 22 },
    targetIpkMap: { 2: "3.90" },
    activeSemesterNumber: 3,
    activeCoursesGpa: 3.5,
    activeSks: 18,
  });

  assert.equal(trajectory.length, SIM_SEMESTER_NUMBERS.length);
  assert.deepEqual(
    trajectory.map((point) => point.semester),
    [1, 2, 3, 4, 5, 6, 7, 8]
  );

  assert.equal(trajectory[1].sks, 22);
  assert.equal(trajectory[1].ipsFormatted, "3.90");
  assert.equal(trajectory[2].sks, 18);
  assert.equal(trajectory[2].ipsFormatted, "3.50");
  assert.equal(trajectory[6].sks, DEFAULT_SEMESTER_SKS[7]);

  // Cumulative IPK must stay inside the valid 0.00..4.00 range and grow monotonically in SKS.
  for (let i = 1; i < trajectory.length; i += 1) {
    assert.ok(trajectory[i].cumulativeSks >= trajectory[i - 1].cumulativeSks);
    assert.ok(trajectory[i].cumulativeIpk >= 0 && trajectory[i].cumulativeIpk <= 4);
  }
});

test("projected total SKS matches the default 8-semester roadmap", () => {
  const total = projectTotalSks(DEFAULT_SEMESTER_SKS);
  assert.equal(total, 20 * 6 + 14 + 10);
  assert.equal(projectTotalSks({ ...DEFAULT_SEMESTER_SKS, 8: 12 }), total + 2);
});
