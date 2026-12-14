import test from "node:test";
import assert from "node:assert/strict";

import {
  detectScheduleConflicts,
  groupCoursesByDay,
  parseTimeToMinutes,
} from "../src/lib/timetable.ts";
import type { Course } from "../src/lib/types.ts";

let seq = 0;

function makeCourse(overrides: Partial<Course>): Course {
  seq += 1;
  return {
    id: `course-${seq}`,
    user_id: "user-1",
    semester_id: "semester-1",
    name: `Course ${seq}`,
    code: null,
    credits: 3,
    lecturer: null,
    day_of_week: 1,
    start_time: "08:00:00",
    end_time: "09:40:00",
    room: null,
    color: "indigo",
    elearning_url: null,
    whatsapp_group_url: null,
    total_meetings: 14,
    absent_count: 0,
    target_grade: "A",
    weekly_study_target_hours: 2,
    created_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

test("parseTimeToMinutes accepts HH:mm and HH:mm:ss and rejects invalid input", () => {
  assert.equal(parseTimeToMinutes("08:00"), 480);
  assert.equal(parseTimeToMinutes("08:00:00"), 480);
  assert.equal(parseTimeToMinutes(" 23:59 "), 23 * 60 + 59);
  assert.equal(parseTimeToMinutes("00:00"), 0);

  assert.equal(parseTimeToMinutes(null), null);
  assert.equal(parseTimeToMinutes(undefined), null);
  assert.equal(parseTimeToMinutes(""), null);
  assert.equal(parseTimeToMinutes("24:00"), null);
  assert.equal(parseTimeToMinutes("08:60"), null);
  assert.equal(parseTimeToMinutes("8"), null);
  assert.equal(parseTimeToMinutes("abc"), null);
});

test("detectScheduleConflicts flags overlapping blocks on the same day only", () => {
  const a = makeCourse({ id: "a", day_of_week: 1, start_time: "08:00", end_time: "10:00" });
  const b = makeCourse({ id: "b", day_of_week: 1, start_time: "09:00", end_time: "11:00" });
  const c = makeCourse({ id: "c", day_of_week: 2, start_time: "08:00", end_time: "10:00" });
  const d = makeCourse({ id: "d", day_of_week: 1, start_time: "11:00", end_time: "12:00" });

  const conflicts = detectScheduleConflicts([a, b, c, d]);
  assert.deepEqual([...conflicts].sort(), ["a", "b"]);
});

test("detectScheduleConflicts ignores missing times and touching boundaries", () => {
  const noTime = makeCourse({ id: "x", day_of_week: 1, start_time: null, end_time: null });
  const bad = makeCourse({ id: "y", day_of_week: 1, start_time: "10:00", end_time: "09:00" });
  const a = makeCourse({ id: "a", day_of_week: 3, start_time: "08:00", end_time: "09:40" });
  const b = makeCourse({ id: "b", day_of_week: 3, start_time: "09:40", end_time: "11:20" });

  assert.equal(detectScheduleConflicts([noTime, bad, a, b]).size, 0);
});

test("groupCoursesByDay buckets 1..7 and sorts by start time then name", () => {
  const late = makeCourse({ id: "late", day_of_week: 2, start_time: "13:00", name: "Zeta" });
  const earlyB = makeCourse({ id: "earlyB", day_of_week: 2, start_time: "08:00", name: "Beta" });
  const earlyA = makeCourse({ id: "earlyA", day_of_week: 2, start_time: "08:00", name: "Alpha" });
  const sunday = makeCourse({ id: "sun", day_of_week: 7, start_time: "10:00" });
  const invalid = makeCourse({ id: "invalid", day_of_week: null });

  const grouped = groupCoursesByDay([late, earlyB, earlyA, sunday, invalid]);

  for (const day of [1, 2, 3, 4, 5, 6, 7]) {
    assert.ok(Array.isArray(grouped[day]), `day ${day} should exist`);
  }
  assert.deepEqual(
    grouped[2].map((c) => c.id),
    ["earlyA", "earlyB", "late"]
  );
  assert.deepEqual(
    grouped[7].map((c) => c.id),
    ["sun"]
  );
  assert.equal(grouped[1].length, 0);
  assert.equal(grouped[3].length, 0);
});
