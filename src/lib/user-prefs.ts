/**
 * Pure helpers for multi-user profile/onboarding state.
 *
 * This module must stay free of `@/` imports and browser APIs so it can be
 * consumed directly by `node --test` (see tests/resolve-ts.mjs) as well as by
 * client code.
 */

export interface CampusPortalLink {
  id: string;
  label: string;
  url: string;
}

export interface UserPrefs {
  fullName: string;
  university: string;
  program: string;
  targetGraduationSks: number;
  portals: CampusPortalLink[];
  onboardingCompleted: boolean;
}

export const NEUTRAL_PREFS: UserPrefs = {
  fullName: "",
  university: "",
  program: "",
  targetGraduationSks: 144,
  portals: [],
  onboardingCompleted: false,
};

export const MIN_TARGET_GRADUATION_SKS = 20;
export const MAX_TARGET_GRADUATION_SKS = 300;
export const MAX_PORTALS = 20;
export const MAX_PORTAL_LABEL_LENGTH = 80;

export const USER_PREFS_STORAGE_PREFIX = "kh_user_prefs_";
export const CURRENT_SEMESTER_STORAGE_PREFIX = "kh_current_semester_id_";
export const LEGACY_CURRENT_SEMESTER_KEY = "current_semester_id";

export function userPrefsStorageKey(userId: string): string {
  return `${USER_PREFS_STORAGE_PREFIX}${userId}`;
}

export function currentSemesterStorageKey(userId: string): string {
  return `${CURRENT_SEMESTER_STORAGE_PREFIX}${userId}`;
}

// ---------------------------------------------------------------------------
// URL sanitization
// ---------------------------------------------------------------------------

/**
 * Only http: and https: URLs pass. Anything else (javascript:, data:, malformed
 * input) yields null.
 */
export function sanitizePortalUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return trimmed;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Portal normalization
// ---------------------------------------------------------------------------

/**
 * Normalizes an unknown value into a safe portal list: corrupt entries are
 * dropped, labels trimmed to 80 chars, URLs validated, duplicates (same URL,
 * case-insensitive) removed, and the list capped at 20 items.
 */
export function normalizePortals(input: unknown): CampusPortalLink[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const result: CampusPortalLink[] = [];
  for (const entry of input) {
    if (!entry || typeof entry !== "object") continue;
    const candidate = entry as Partial<CampusPortalLink>;
    if (typeof candidate.url !== "string") continue;
    const url = sanitizePortalUrl(candidate.url);
    if (!url) continue;
    const label =
      typeof candidate.label === "string" ? candidate.label.trim().slice(0, MAX_PORTAL_LABEL_LENGTH) : "";
    if (!label) continue;
    const key = url.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const id = typeof candidate.id === "string" && candidate.id ? candidate.id : `portal-${result.length}`;
    result.push({ id, label, url });
    if (result.length >= MAX_PORTALS) break;
  }
  return result;
}

// ---------------------------------------------------------------------------
// Target SKS clamping
// ---------------------------------------------------------------------------

/**
 * Coerces a value into a valid integer in 20..300; anything else falls back.
 */
export function clampTargetGraduationSks(value: unknown, fallback = 144): number {
  const num = typeof value === "number" ? value : Number(value);
  const candidate = Number.isFinite(num) ? Math.round(num) : Number.NaN;
  if (
    Number.isFinite(candidate) &&
    candidate >= MIN_TARGET_GRADUATION_SKS &&
    candidate <= MAX_TARGET_GRADUATION_SKS
  ) {
    return candidate;
  }
  const fb = Math.round(Number(fallback));
  if (Number.isFinite(fb) && fb >= MIN_TARGET_GRADUATION_SKS && fb <= MAX_TARGET_GRADUATION_SKS) {
    return fb;
  }
  return 144;
}

// ---------------------------------------------------------------------------
// Merge (DB vs local cache vs neutral defaults)
// ---------------------------------------------------------------------------

type Maybe<T> = T | null | undefined;

function isNonEmptyString(value: Maybe<string>): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Portal reconciliation flags supplied by the client.
 *
 * - `dbPortalsAuthoritative`: the `campus_portals` column exists on the remote
 *   `profiles` row (schema patch V7 applied), so the DB value — including an
 *   intentionally empty `[]` — is a trustworthy snapshot.
 * - `portalsSynced`: this device's local cache has already been reconciled with
 *   the DB at least once. A pre-migration cache (flag absent) must not be able
 *   to resurrect portals after another device cleared them, but it is still
 *   backfilled once when the DB has never held a non-empty list.
 */
export interface MergePortalsOptions {
  dbPortalsAuthoritative?: boolean;
  portalsSynced?: boolean;
}

/**
 * Deterministic merge: a non-empty DB value always wins (cross-device source of
 * truth); the per-user local cache fills fields the DB has not populated yet;
 * neutral defaults are the last resort. No campus-specific default is applied.
 */
export function mergeUserPrefs(
  db: Maybe<Partial<UserPrefs>>,
  cache: Maybe<Partial<UserPrefs>>,
  fallback: Maybe<Partial<UserPrefs>> = NEUTRAL_PREFS,
  portalsOptions: MergePortalsOptions = {}
): UserPrefs {
  const base: Partial<UserPrefs> = fallback ?? NEUTRAL_PREFS;
  const dbFullName = isNonEmptyString(db?.fullName) ? db!.fullName!.trim() : "";
  const dbUniversity = isNonEmptyString(db?.university) ? db!.university!.trim() : "";
  const dbProgram = isNonEmptyString(db?.program) ? db!.program!.trim() : "";
  const cacheFullName = isNonEmptyString(cache?.fullName) ? cache!.fullName!.trim() : "";
  const cacheUniversity = isNonEmptyString(cache?.university) ? cache!.university!.trim() : "";
  const cacheProgram = isNonEmptyString(cache?.program) ? cache!.program!.trim() : "";

  const dbPortals = Array.isArray(db?.portals) && db!.portals!.length > 0 ? normalizePortals(db!.portals) : [];
  const cachePortals =
    Array.isArray(cache?.portals) && cache!.portals!.length > 0 ? normalizePortals(cache!.portals) : [];

  const dbSks =
    typeof db?.targetGraduationSks === "number" && Number.isFinite(db.targetGraduationSks)
      ? db.targetGraduationSks
      : null;
  const cacheSks =
    typeof cache?.targetGraduationSks === "number" && Number.isFinite(cache.targetGraduationSks)
      ? cache.targetGraduationSks
      : null;

  const onboardingCompleted = db?.onboardingCompleted === true || cache?.onboardingCompleted === true;

  let portals: CampusPortalLink[];
  if (dbPortals.length > 0) {
    // Non-empty DB list always wins, flag or not.
    portals = dbPortals;
  } else if (portalsOptions.dbPortalsAuthoritative && portalsOptions.portalsSynced) {
    // The DB column exists and this cache has been synced before: an
    // intentional empty `[]` on the server wins over a stale local cache.
    portals = [];
  } else if (cachePortals.length > 0) {
    // Pre-migration local cache: kept so it can be backfilled to the DB once.
    portals = cachePortals;
  } else {
    portals = normalizePortals(base.portals);
  }

  return {
    fullName: dbFullName || cacheFullName || (base.fullName ?? "").trim(),
    university: dbUniversity || cacheUniversity || (base.university ?? "").trim(),
    program: dbProgram || cacheProgram || (base.program ?? "").trim(),
    targetGraduationSks: clampTargetGraduationSks(dbSks ?? cacheSks, base.targetGraduationSks ?? NEUTRAL_PREFS.targetGraduationSks),
    portals,
    onboardingCompleted,
  };
}

// ---------------------------------------------------------------------------
// Onboarding form validation
// ---------------------------------------------------------------------------

export type OnboardingErrorCode =
  | "fullNameRequired"
  | "targetSksInvalid"
  | "academicYearRequired"
  | "semesterNumberInvalid"
  | "dateInvalid"
  | "endDateBeforeStart";

export type OnboardingValidationResult =
  | { ok: true }
  | { ok: false; errors: OnboardingErrorCode[] };

export interface OnboardingInput {
  fullName: string;
  targetGraduationSks: number;
  academicYear: string;
  semesterNumber: number;
  startDate?: string;
  endDate?: string;
}

/**
 * Validates the first-semester onboarding form. Returns structured error codes
 * so the UI can render localized (id/en) messages.
 */
export function validateOnboardingInput(input: Partial<OnboardingInput>): OnboardingValidationResult {
  const errors: OnboardingErrorCode[] = [];

  if (!isNonEmptyString(input.fullName)) {
    errors.push("fullNameRequired");
  }

  const sks =
    typeof input.targetGraduationSks === "number" ? input.targetGraduationSks : Number(input.targetGraduationSks);
  if (!Number.isFinite(Number(sks)) || Math.round(Number(sks)) !== Number(sks)) {
    errors.push("targetSksInvalid");
  } else if (
    Math.round(Number(sks)) < MIN_TARGET_GRADUATION_SKS ||
    Math.round(Number(sks)) > MAX_TARGET_GRADUATION_SKS
  ) {
    errors.push("targetSksInvalid");
  }

  if (!isNonEmptyString(input.academicYear)) {
    errors.push("academicYearRequired");
  }

  const semNum = typeof input.semesterNumber === "number" ? input.semesterNumber : Number(input.semesterNumber);
  if (!Number.isFinite(Number(semNum)) || Math.round(Number(semNum)) !== Number(semNum)) {
    errors.push("semesterNumberInvalid");
  } else if (Math.round(Number(semNum)) < 1 || Math.round(Number(semNum)) > 14) {
    errors.push("semesterNumberInvalid");
  }

  const startDate = typeof input.startDate === "string" ? input.startDate.trim() : "";
  const endDate = typeof input.endDate === "string" ? input.endDate.trim() : "";
  if (startDate && endDate) {
    const startMs = Date.parse(startDate);
    const endMs = Date.parse(endDate);
    if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
      errors.push("dateInvalid");
    } else if (endMs < startMs) {
      errors.push("endDateBeforeStart");
    }
  }

  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}

// ---------------------------------------------------------------------------
// Supabase missing-column detection
// ---------------------------------------------------------------------------

/**
 * Detects errors raised when schema patch V7 has not been applied to the
 * remote DB yet: Postgres 42703, PostgREST PGRST204 (schema cache), or the
 * corresponding human-readable messages.
 */
export function isMissingColumnError(err: unknown): boolean {
  if (!err) return false;

  let code: string | undefined;
  let message = "";
  if (typeof err === "string") {
    message = err;
  } else if (typeof err === "object") {
    const candidate = err as { code?: unknown; message?: unknown };
    if (typeof candidate.code === "string" || typeof candidate.code === "number") {
      code = String(candidate.code);
    }
    if (typeof candidate.message === "string") {
      message = candidate.message;
    } else if (err instanceof Error) {
      message = err.message;
    } else {
      message = String(err);
    }
  } else {
    message = String(err);
  }

  if (code === "42703" || code === "PGRST204") return true;

  const normalized = message.toLowerCase();
  if (normalized.includes("column") && normalized.includes("does not exist")) return true;
  if (normalized.includes("schema cache")) return true;
  if (normalized.includes("could not find the") && normalized.includes("column")) return true;
  return false;
}
