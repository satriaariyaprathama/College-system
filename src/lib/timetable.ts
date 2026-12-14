import type { Course } from "./types";

/**
 * Pure timetable helpers for the weekly schedule matrix.
 * Kept free of "@/" path aliases and browser/Supabase imports so the conflict
 * detection and day grouping logic can be unit-tested with `node --test`.
 */

/**
 * Parses a `"HH:mm"` or `"HH:mm:ss"` clock string into minutes since midnight.
 * Returns `null` for empty, malformed, or out-of-range values.
 */
export function parseTimeToMinutes(timeStr: string | null | undefined): number | null {
  if (!timeStr) return null;
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(timeStr.trim());
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  return hours * 60 + minutes;
}

interface TimedBlock {
  id: string;
  day: number;
  start: number;
  end: number;
}

function toTimedBlock(course: Course): TimedBlock | null {
  if (course.day_of_week === null || course.day_of_week === undefined) return null;
  const start = parseTimeToMinutes(course.start_time);
  const end = parseTimeToMinutes(course.end_time);
  if (start === null || end === null || start >= end) return null;
  return { id: course.id, day: course.day_of_week, start, end };
}

/**
 * Returns the ids of every course that overlaps another course on the same day.
 * Two blocks conflict when `startA < endB && startB < endA`.
 */
export function detectScheduleConflicts(courses: Course[]): Set<string> {
  const conflicts = new Set<string>();
  const blocks = courses
    .map(toTimedBlock)
    .filter((block): block is TimedBlock => block !== null);

  for (let i = 0; i < blocks.length; i += 1) {
    for (let j = i + 1; j < blocks.length; j += 1) {
      const a = blocks[i];
      const b = blocks[j];
      if (a.day !== b.day) continue;
      if (a.start < b.end && b.start < a.end) {
        conflicts.add(a.id);
        conflicts.add(b.id);
      }
    }
  }

  return conflicts;
}

const DAY_KEYS = [1, 2, 3, 4, 5, 6, 7] as const;

/**
 * Groups courses into day buckets `1..7` (Monday..Sunday), each sorted by
 * start time then name. Days without courses yield an empty array.
 */
export function groupCoursesByDay(courses: Course[]): Record<number, Course[]> {
  const grouped: Record<number, Course[]> = {};
  for (const day of DAY_KEYS) {
    grouped[day] = [];
  }

  for (const course of courses) {
    const day = course.day_of_week;
    if (day === null || day === undefined || day < 1 || day > 7) continue;
    grouped[day].push(course);
  }

  for (const day of DAY_KEYS) {
    grouped[day].sort((a, b) => {
      const startA = parseTimeToMinutes(a.start_time) ?? Number.MAX_SAFE_INTEGER;
      const startB = parseTimeToMinutes(b.start_time) ?? Number.MAX_SAFE_INTEGER;
      if (startA !== startB) return startA - startB;
      return a.name.localeCompare(b.name);
    });
  }

  return grouped;
}
