/**
 * Pure helpers for the Live Focus Timer cockpit.
 * Dependency-free so the elapsed-time math can be unit-tested with `node --test`.
 */

/**
 * Elapsed whole seconds = accumulated seconds + time since the current run
 * started. When the timer is paused (`startedAtMs === null`), only the
 * accumulated total is returned.
 */
export function computeElapsedSeconds(
  startedAtMs: number | null,
  accumulatedSeconds: number,
  nowMs: number
): number {
  const accumulated =
    Number.isFinite(accumulatedSeconds) && accumulatedSeconds > 0
      ? Math.floor(accumulatedSeconds)
      : 0;

  if (startedAtMs === null || !Number.isFinite(startedAtMs)) {
    return accumulated;
  }

  const active = Math.floor((nowMs - startedAtMs) / 1000);
  return accumulated + Math.max(0, active);
}

/**
 * Minutes worth logging for a finished session. Sessions shorter than 30
 * seconds return `0` (so empty/near-empty sessions are never logged), otherwise
 * the nearest whole minute with a floor of 1.
 */
export function computeLoggableMinutes(elapsedSeconds: number): number {
  const seconds = Number.isFinite(elapsedSeconds) ? Math.max(0, elapsedSeconds) : 0;
  if (seconds < 30) return 0;
  return Math.max(1, Math.round(seconds / 60));
}

/**
 * Formats seconds into `MM:SS`, or `HH:MM:SS` when the total reaches an hour.
 */
export function formatTimerClock(totalSeconds: number): string {
  const seconds = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(secs)}`;
  }
  return `${pad(minutes)}:${pad(secs)}`;
}
