import type { Course } from "@/lib/types";
import type { Lang } from "@/lib/i18n";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Official UAD Grading Scale (A=4.00, A-=3.67, B+=3.33, B=3.00, B-=2.67, C+=2.33, C=2.00, D=1.00, E=0.00).
 */
export const GRADE_POINTS: Record<string, number> = {
  "A": 4.00,
  "A-": 3.67,
  "B+": 3.33,
  "B": 3.00,
  "B-": 2.67,
  "C+": 2.33,
  "C": 2.00,
  "D": 1.00,
  "E": 0.00,
};

const LEGACY_GRADE_POINTS: Record<string, number> = {
  "AB": 3.50,
  "BC": 2.50,
};

/**
 * Resolves a grade letter to integer hundredths (e.g. 3.67 -> 367) to eliminate IEEE-754 drift.
 */
export function getGradePointHundredths(grade: string | null | undefined): number {
  const clean = (grade || "A").trim().toUpperCase();
  const point = GRADE_POINTS[clean] ?? LEGACY_GRADE_POINTS[clean] ?? 4.0;
  return Math.round(point * 100);
}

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
 * Calculates weighted Grade Point Average (GPA / IPS) for a list of courses using exact integer hundredths.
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
  let totalGradePointHundredths = 0;

  for (const c of courses) {
    const credits = Math.max(0, Math.round(c.credits || 0));
    const pointHundredths = getGradePointHundredths(c.target_grade);
    totalCredits += credits;
    totalGradePointHundredths += credits * pointHundredths;
  }

  if (totalCredits === 0) {
    return { gpa: 0, formatted: "0.00", totalCredits: 0 };
  }

  const gpaHundredths = Math.round(totalGradePointHundredths / totalCredits);
  const gpa = gpaHundredths / 100;
  return {
    gpa,
    formatted: gpa.toFixed(2),
    totalCredits,
  };
}

/**
 * Evaluates active credit workload and returns risk telemetry status.
 */
export function evaluateSksWorkload(
  activeSks: number,
  semesterNumber: number = 1,
  lang: Lang = "id"
): WorkloadEvaluation {
  const isId = lang === "id";

  if (activeSks === 0) {
    return {
      status: "unregistered",
      label: isId ? "Belum Ada SKS Terdaftar" : "No Credits Enrolled",
      badgeColor: "zinc",
      description: isId
        ? "Belum ada mata kuliah terdaftar di katalog semester aktif."
        : "No courses registered in the active semester catalog yet.",
    };
  }

  if (activeSks < 15 && semesterNumber <= 6) {
    return {
      status: "underload",
      label: isId ? "Beban Studi Ringan" : "Underload Pace",
      badgeColor: "amber",
      description: isId
        ? `${activeSks} SKS berada di bawah laju standar 18–20 SKS untuk kelulusan tepat waktu.`
        : `${activeSks} SKS is below the standard 18–20 SKS pace for on-time graduation.`,
    };
  }

  if (activeSks <= 21) {
    return {
      status: "optimal",
      label: isId ? "Beban Studi Ideal" : "Optimal Workload",
      badgeColor: "emerald",
      description: isId
        ? `${activeSks} SKS berada dalam rentang beban studi ideal.`
        : `${activeSks} SKS falls within the ideal semester credit load.`,
    };
  }

  if (activeSks <= 24) {
    return {
      status: "heavy",
      label: isId ? "Beban Studi Padat" : "Maximum Credit Load",
      badgeColor: "indigo",
      description: isId
        ? `${activeSks} SKS merupakan beban padat. Disiplin presensi dan tenggat sangat krusial.`
        : `${activeSks} SKS is a heavy load. Attendance and deadline discipline are critical.`,
    };
  }

  return {
    status: "overload",
    label: isId ? "Risiko Kelebihan SKS" : "Credit Overload Risk",
    badgeColor: "red",
    description: isId
      ? `${activeSks} SKS melampaui batas maksimal beban SKS reguler (24 SKS).`
      : `${activeSks} SKS exceeds the regular maximum semester credit limit (24 SKS).`,
  };
}

/**
 * Calculates cumulative SKS earned/planned from semester 1 up to activeSemesterNumber.
 * Does not fabricate planned SKS for the active semester when 0 courses are enrolled if onlyActualForActive is true.
 */
export function calculateCumulativeSks(
  activeSemesterNumber: number = 1,
  currentSemesterActiveSks: number = 0,
  customSksMap?: Record<number, number>,
  onlyActualForActive: boolean = false
): number {
  let total = 0;
  const maxSmt = Math.min(8, Math.max(1, activeSemesterNumber));
  for (let s = 1; s <= maxSmt; s++) {
    if (s === activeSemesterNumber) {
      if (currentSemesterActiveSks > 0) {
        total += currentSemesterActiveSks;
      } else if (!onlyActualForActive) {
        total += customSksMap?.[s] ?? DEFAULT_SEMESTER_SKS[s] ?? 20;
      }
    } else {
      total += customSksMap?.[s] ?? DEFAULT_SEMESTER_SKS[s] ?? 20;
    }
  }
  return total;
}

/**
 * Single Source of Truth (SSOT) for a semester's Target GPA (IPK / IPS).
 * Priority:
 * 1. User's explicit roadmap/simulator target (`roadmapIpk[semesterNumber]`) if valid > 0
 * 2. Weighted average of enrolled courses' target_grade (`coursesGpa`) if > 0
 * 3. Default fallback "3.85"
 */
export function resolveSemesterTargetGpa(
  semesterNumber: number,
  roadmapIpk?: Record<number, string>,
  coursesGpa?: number
): { gpa: number; formatted: string; source: "roadmap" | "courses" | "default" } {
  const rawRoadmap = roadmapIpk?.[semesterNumber]?.trim();
  if (rawRoadmap) {
    const parsed = Number(rawRoadmap.replace(",", "."));
    if (Number.isFinite(parsed) && parsed > 0) {
      const clampedHundredths = Math.min(400, Math.round(parsed * 100));
      const gpa = clampedHundredths / 100;
      return { gpa, formatted: gpa.toFixed(2), source: "roadmap" };
    }
  }
  if (coursesGpa !== undefined && coursesGpa > 0) {
    const clampedHundredths = Math.min(400, Math.round(coursesGpa * 100));
    const gpa = clampedHundredths / 100;
    return { gpa, formatted: gpa.toFixed(2), source: "courses" };
  }
  return { gpa: 3.85, formatted: "3.85", source: "default" };
}

/**
 * Calculates SKS-weighted projected cumulative GPA (IPK) across semesters up to activeSemesterNumber
 * using integer hundredths arithmetic to prevent floating-point drift.
 * Uses `resolveSemesterTargetGpa` as SSOT so user roadmap targets are never overwritten by course averages.
 */
export function calculateProjectedCumulativeGpa(
  targetIpkMap?: Record<number, string>,
  activeSemesterNumber: number = 1,
  currentSemesterGpa?: number,
  sksMap?: Record<number, number>,
  currentSemesterActiveSks?: number
): { ipk: number; formatted: string } {
  const maxSmt = Math.min(8, Math.max(1, activeSemesterNumber));
  let totalWeightedHundredths = 0;
  let totalCredits = 0;

  for (let s = 1; s <= maxSmt; s++) {
    const smtSks =
      s === activeSemesterNumber && currentSemesterActiveSks && currentSemesterActiveSks > 0
        ? currentSemesterActiveSks
        : (sksMap?.[s] ?? DEFAULT_SEMESTER_SKS[s] ?? 20);

    const resolved = resolveSemesterTargetGpa(
      s,
      targetIpkMap,
      s === activeSemesterNumber ? currentSemesterGpa : undefined
    );
    const semGpaHundredths = Math.round(resolved.gpa * 100);

    totalWeightedHundredths += semGpaHundredths * smtSks;
    totalCredits += smtSks;
  }

  if (totalCredits === 0) {
    return { ipk: 0, formatted: "0.00" };
  }

  const ipkHundredths = Math.round(totalWeightedHundredths / totalCredits);
  const ipk = ipkHundredths / 100;
  return {
    ipk,
    formatted: ipk.toFixed(2),
  };
}

export interface RoadmapConfig {
  sks: Record<number, number>;
  ipk: Record<number, string>;
}

/**
 * Reads user roadmap SKS and target IPK configuration from localStorage.
 */
export function getRoadmapConfig(userId?: string): RoadmapConfig {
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

/**
 * Safely parses raw user_metadata.graduation_roadmap object into a typed RoadmapConfig.
 */
export function parseRoadmapMetadata(data: unknown): RoadmapConfig | null {
  if (!data || typeof data !== "object") return null;
  const raw = data as {
    sks?: Record<string | number, unknown>;
    ipk?: Record<string | number, unknown>;
  };

  const sks: Record<number, number> = { ...DEFAULT_SEMESTER_SKS };
  let hasValidData = false;

  if (raw.sks && typeof raw.sks === "object") {
    for (const [k, v] of Object.entries(raw.sks)) {
      const numKey = Number(k);
      const val = Number(v);
      if (!isNaN(numKey) && numKey >= 1 && numKey <= 8 && !isNaN(val) && val >= 0) {
        sks[numKey] = val;
        hasValidData = true;
      }
    }
  }

  const ipk: Record<number, string> = {};
  if (raw.ipk && typeof raw.ipk === "object") {
    for (const [k, v] of Object.entries(raw.ipk)) {
      const numKey = Number(k);
      if (!isNaN(numKey) && numKey >= 1 && numKey <= 8 && (typeof v === "string" || typeof v === "number")) {
        const strVal = String(v).trim();
        if (strVal) {
          ipk[numKey] = strVal;
          hasValidData = true;
        }
      }
    }
  }

  if (!hasValidData) return null;
  return { sks, ipk };
}

/**
 * Reads user roadmap configuration from localStorage cache, then syncs with Supabase user_metadata.
 * If cloud configuration exists, updates local cache and returns the synchronized config.
 */
export async function fetchSyncedRoadmapConfig(
  supabase: SupabaseClient,
  userId?: string,
  initialMetadata?: unknown
): Promise<RoadmapConfig> {
  const localConfig = getRoadmapConfig(userId);
  if (!userId) return localConfig;

  try {
    let cloudData = initialMetadata;
    if (cloudData === undefined) {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();
      if (!error && user) {
        cloudData = user.user_metadata?.graduation_roadmap;
      }
    }

    const parsedCloud = parseRoadmapMetadata(cloudData);

    if (parsedCloud) {
      const syncedConfig: RoadmapConfig = {
        sks: { ...DEFAULT_SEMESTER_SKS, ...localConfig.sks, ...parsedCloud.sks },
        ipk: { ...localConfig.ipk, ...parsedCloud.ipk },
      };
      saveRoadmapConfig(userId, syncedConfig);
      return syncedConfig;
    } else if (
      // If cloud has no roadmap yet, but local has customized IPK or non-default SKS, backfill to cloud
      Object.keys(localConfig.ipk).length > 0 ||
      Object.entries(localConfig.sks).some(([k, v]) => DEFAULT_SEMESTER_SKS[Number(k)] !== v)
    ) {
      persistRoadmapConfig(supabase, userId, localConfig).catch((err) => {
        console.warn("Backfill roadmap config to Supabase failed:", err);
      });
    }
  } catch (err) {
    console.error("Failed to fetch synced roadmap config:", err);
  }

  return localConfig;
}

/**
 * Persists user roadmap SKS and target IPK configuration to both localStorage (instant cache)
 * and Supabase auth user_metadata (cross-device sync).
 */
export async function persistRoadmapConfig(
  supabase: SupabaseClient,
  userId: string,
  config: { sks: Record<number, number>; ipk?: Record<number, string> }
): Promise<{ ok: boolean; error?: string }> {
  // 1. Instant local cache persistence
  saveRoadmapConfig(userId, config);

  // 2. Cloud sync via Supabase user_metadata
  try {
    const { error } = await supabase.auth.updateUser({
      data: {
        graduation_roadmap: {
          sks: config.sks,
          ipk: config.ipk ?? {},
        },
      },
    });

    if (error) {
      console.error("Failed to persist roadmap config to Supabase:", error);
      return { ok: false, error: error.message };
    }

    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("Failed to persist roadmap config to Supabase:", err);
    return { ok: false, error: msg };
  }
}
