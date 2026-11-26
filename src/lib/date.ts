import {
  format,
  parseISO,
  startOfWeek as dfStartOfWeek,
  endOfWeek as dfEndOfWeek,
  startOfMonth as dfStartOfMonth,
  startOfDay as dfStartOfDay,
  isValid,
} from "date-fns";
import { enUS } from "date-fns/locale";

export const WIB_TIMEZONE = "Asia/Jakarta";

/**
 * Safely parse a Date or ISO date string into a Date object.
 * Date-only strings (YYYY-MM-DD) remain local calendar dates via parseISO.
 */
export function toDate(value: Date | string): Date {
  if (value instanceof Date) return value;
  const parsed = parseISO(value);
  if (isValid(parsed)) return parsed;
  return new Date(value);
}

/**
 * Parses a task deadline string safely for WIB comparison:
 * - Date-only "YYYY-MM-DD" resolves to end-of-day 23:59:59+07:00 (WIB) so same-day tasks are not prematurely overdue.
 * - Naive datetime strings without timezone offset resolve with +07:00 (WIB).
 * - Full ISO strings with Z or offset preserve their exact instant.
 */
export function parseDeadline(value: Date | string): Date {
  if (value instanceof Date) return value;
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T23:59:59+07:00`);
  }
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(trimmed)) {
    const normalized = trimmed.replace(" ", "T");
    return new Date(`${normalized}+07:00`);
  }
  return toDate(trimmed);
}

/**
 * Formats an ISO timestamptz string into "yyyy-MM-ddTHH:mm" in local/WIB time
 * for <input type="datetime-local"> without losing the +07:00 offset.
 */
export function toDateTimeLocalInput(value: string | null | undefined): string {
  if (!value) return "";
  const d = toDate(value);
  if (!isValid(d)) return "";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: WIB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return `${get("year")}-${get("month")}-${get("day")}T${hour}:${get("minute")}`;
}

/**
 * Returns "yyyy-MM-dd" in Asia/Jakarta (WIB) regardless of host server timezone.
 */
export function getWibDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Returns ISO weekday 1..7 (1 = Monday, 7 = Sunday) in Asia/Jakarta (WIB).
 */
export function getWibDayOfWeek(date: Date = new Date()): number {
  const key = getWibDateKey(date);
  const [y, m, d] = key.split("-").map(Number);
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return utcDay === 0 ? 7 : utcDay;
}

/**
 * Returns the Monday "yyyy-MM-dd" key of the current WIB week.
 */
export function getWibMondayKey(date: Date = new Date()): string {
  const key = getWibDateKey(date);
  const [y, m, d] = key.split("-").map(Number);
  const day = getWibDayOfWeek(date); // 1..7
  const monday = new Date(Date.UTC(y, m - 1, d - (day - 1)));
  return monday.toISOString().slice(0, 10);
}

/**
 * Returns the Sunday "yyyy-MM-dd" key of the current WIB week.
 */
export function getWibSundayKey(date: Date = new Date()): string {
  const mondayKey = getWibMondayKey(date);
  const [y, m, d] = mondayKey.split("-").map(Number);
  const sunday = new Date(Date.UTC(y, m - 1, d + 6));
  return sunday.toISOString().slice(0, 10);
}

/**
 * Returns "yyyy-MM-01" in Asia/Jakarta (WIB) regardless of browser/server timezone.
 */
export function getWibMonthStart(date: Date = new Date()): string {
  return `${getWibDateKey(date).slice(0, 7)}-01`;
}

/**
 * Validates that a "YYYY-MM-DD" string represents an actual calendar date.
 */
export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Returns the Date object representing Monday (00:00:00) of the week.
 */
export function getStartOfWeek(date: Date | string = new Date()): Date {
  return dfStartOfWeek(toDate(date), { weekStartsOn: 1 });
}

/**
 * Returns the Date object representing the end of the week (Sunday 23:59:59).
 */
export function getEndOfWeek(date: Date | string = new Date()): Date {
  return dfEndOfWeek(toDate(date), { weekStartsOn: 1 });
}

/**
 * Formats a Date or ISO string into a local 'yyyy-MM-dd' string.
 */
export function formatLocalDateKey(date: Date | string = new Date()): string {
  return format(toDate(date), "yyyy-MM-dd");
}

/**
 * Returns 'yyyy-MM-01' representing the start of the month for the given date.
 */
export function getMonthStart(date: Date | string = new Date()): string {
  return format(dfStartOfMonth(toDate(date)), "yyyy-MM-dd");
}

/**
 * Returns the 'yyyy-MM-dd' string for the Monday of the week for the given date.
 */
export function getMondayOfWeek(date: Date | string = new Date()): string {
  return formatLocalDateKey(getStartOfWeek(date));
}

/**
 * Formats a date or 'yyyy-MM' / 'yyyy-MM-dd' string into English human-readable string (e.g. "November 2026").
 */
export function formatMonthLabel(date: Date | string): string {
  const d = typeof date === "string" && date.length === 7 ? `${date}-01` : date;
  return format(toDate(d), "MMMM yyyy", { locale: enUS });
}

/**
 * Returns start of today (00:00:00).
 */
export function getStartOfToday(): Date {
  return dfStartOfDay(new Date());
}

/**
 * Checks if a task's due_date is in the past (before now) using WIB-safe deadline parsing.
 */
export function isPastDeadline(
  dueDate: string | null | undefined,
  referenceDate: Date = new Date()
): boolean {
  if (!dueDate) return false;
  const parsed = parseDeadline(dueDate);
  if (!isValid(parsed)) return false;
  return parsed.getTime() < referenceDate.getTime();
}
