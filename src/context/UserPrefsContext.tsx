"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createClient } from "@/lib/supabase/client";
import {
  mergeUserPrefs,
  normalizePortals,
  isMissingColumnError,
  userPrefsStorageKey,
  sanitizePortalUrl,
  type CampusPortalLink,
  type UserPrefs,
} from "@/lib/user-prefs";

export type { CampusPortalLink, UserPrefs };

interface StoredLocalPrefs {
  fullName?: string;
  university?: string;
  program?: string;
  targetGraduationSks?: number;
  portals?: CampusPortalLink[];
  portalsSynced?: boolean;
  onboardingCompleted?: boolean;
}

const DEFAULT_PREFS: UserPrefs = {
  fullName: "",
  university: "",
  program: "",
  targetGraduationSks: 144,
  portals: [],
  onboardingCompleted: false,
};

interface UserPrefsContextValue {
  userEmail: string;
  prefs: UserPrefs;
  loaded: boolean;
  refreshPrefs: () => Promise<void>;
  saveProfilePrefs: (next: {
    fullName: string;
    university: string;
    program: string;
    targetGraduationSks: number;
  }) => Promise<{ ok: boolean; error?: string }>;
  savePortals: (portals: CampusPortalLink[]) => void;
}

const UserPrefsContext = createContext<UserPrefsContextValue>({
  userEmail: "",
  prefs: DEFAULT_PREFS,
  loaded: false,
  refreshPrefs: async () => {},
  saveProfilePrefs: async () => ({ ok: false }),
  savePortals: () => {},
});

function readLocalPrefs(userId: string): StoredLocalPrefs {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(userPrefsStorageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalPrefs(userId: string, data: StoredLocalPrefs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(userPrefsStorageKey(userId), JSON.stringify(data));
  } catch {
    // Ignore storage quota / restriction errors
  }
}

export function UserPrefsProvider({ children }: { children: ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string>("");
  const [prefs, setPrefs] = useState<UserPrefs>(DEFAULT_PREFS);
  const [loaded, setLoaded] = useState(false);

  const refreshPrefs = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setUserId(null);
      setUserEmail("");
      setPrefs(DEFAULT_PREFS);
      setLoaded(true);
      return;
    }

    setUserId(user.id);
    setUserEmail(user.email ?? "");
    const local = readLocalPrefs(user.id);

    // Try the full multi-user schema (patch V7); degrade gracefully when the
    // remote DB has not been patched yet (missing columns / stale schema cache).
    type ProfileRow = {
      full_name?: string | null;
      university?: string | null;
      program?: string | null;
      target_graduation_sks?: number | null;
      campus_portals?: unknown;
      onboarding_completed?: boolean | null;
    };

    const fullRes = await supabase
      .from("profiles")
      .select("full_name, university, program, target_graduation_sks, campus_portals, onboarding_completed")
      .eq("id", user.id)
      .maybeSingle();

    let profile: ProfileRow | null = null;
    let dbPortalsAuthoritative = false;

    if (fullRes.error && isMissingColumnError(fullRes.error)) {
      const { data: minimal } = await supabase
        .from("profiles")
        .select("full_name, university")
        .eq("id", user.id)
        .maybeSingle();
      profile = (minimal as ProfileRow | null) ?? null;
    } else if (fullRes.error) {
      profile = null;
    } else {
      profile = (fullRes.data as ProfileRow | null) ?? null;
      // The full query succeeded, so the campus_portals column exists and the
      // server value — even an intentional `[]` — is authoritative.
      dbPortalsAuthoritative = true;
    }

    const dbPortals = profile ? normalizePortals(profile.campus_portals) : [];
    const cachePortals = normalizePortals((local as { portals?: unknown }).portals);
    const cacheSynced = (local as { portalsSynced?: unknown }).portalsSynced === true;

    const merged = mergeUserPrefs(
      profile
        ? {
            fullName: profile.full_name ?? "",
            university: profile.university ?? "",
            program: profile.program ?? "",
            targetGraduationSks: profile.target_graduation_sks ?? undefined,
            portals: dbPortals,
            onboardingCompleted: profile.onboarding_completed ?? undefined,
          }
        : null,
      local as Partial<UserPrefs>,
      undefined,
      { dbPortalsAuthoritative, portalsSynced: cacheSynced }
    );

    // Reconcile the portals sync marker once the DB column is available:
    // - non-empty DB list or empty cache -> this device is fully synced;
    // - legacy pre-migration cache (has portals, never synced, DB still empty)
    //   is backfilled to the DB exactly once, then marked as synced so it can
    //   never resurrect deleted portals afterwards.
    let portalsSynced = cacheSynced;
    if (dbPortalsAuthoritative) {
      if (dbPortals.length > 0 || cachePortals.length === 0) {
        portalsSynced = true;
      } else if (!portalsSynced) {
        const { error } = await supabase
          .from("profiles")
          .upsert({ id: user.id, campus_portals: merged.portals }, { onConflict: "id" });
        if (!error) {
          portalsSynced = true;
        }
      }
    }

    // Cache the merged snapshot so the next device/session starts warm, and the
    // onboarding flag survives even before the remote schema patch is applied.
    writeLocalPrefs(user.id, { ...merged, portalsSynced });

    setPrefs(merged);
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    refreshPrefs();
  }, [refreshPrefs]);

  const saveProfilePrefs = useCallback(
    async (next: {
      fullName: string;
      university: string;
      program: string;
      targetGraduationSks: number;
    }): Promise<{ ok: boolean; error?: string }> => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return { ok: false, error: "Not authenticated" };
      }

      const cleanName = next.fullName.trim();
      const cleanUniversity = next.university.trim();
      const cleanProgram = next.program.trim();
      const clampedSks = Math.max(20, Math.min(300, Math.round(Number(next.targetGraduationSks) || 144)));

      const fullPayload = {
        id: user.id,
        full_name: cleanName || null,
        university: cleanUniversity || null,
        program: cleanProgram || null,
        target_graduation_sks: clampedSks,
      };

      let error: unknown = null;
      const fullRes = await supabase.from("profiles").upsert(fullPayload, { onConflict: "id" });
      if (fullRes.error && isMissingColumnError(fullRes.error)) {
        const fallbackRes = await supabase
          .from("profiles")
          .upsert(
            {
              id: user.id,
              full_name: cleanName || null,
              university: cleanUniversity || null,
            },
            { onConflict: "id" }
          );
        error = fallbackRes.error;
      } else {
        error = fullRes.error;
      }

      if (error) {
        return { ok: false, error: (error as { message?: string }).message ?? "Failed to save profile" };
      }

      const existing = readLocalPrefs(user.id);
      const merged = mergeUserPrefs(
        {
          fullName: cleanName,
          university: cleanUniversity,
          program: cleanProgram,
          targetGraduationSks: clampedSks,
        },
        existing as Partial<UserPrefs>
      );
      writeLocalPrefs(user.id, merged);

      setPrefs((prev) => ({
        ...prev,
        fullName: cleanName,
        university: cleanUniversity,
        program: cleanProgram,
        targetGraduationSks: clampedSks,
      }));
      return { ok: true };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const savePortals = useCallback(
    (portals: CampusPortalLink[]) => {
      const sanitized = normalizePortals(portals);

      if (userId) {
        const existing = readLocalPrefs(userId);
        writeLocalPrefs(userId, { ...existing, portals: sanitized });
      }
      // Optimistic local update first — portals keep working even when the
      // remote campus_portals column is missing.
      setPrefs((prev) => ({ ...prev, portals: sanitized }));

      // Best-effort cross-device sync to public.profiles.
      void (async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;

        const payload = { id: user.id, campus_portals: sanitized };
        const res = await supabase.from("profiles").upsert(payload, { onConflict: "id" });
        if (res.error && isMissingColumnError(res.error)) {
          // Patch not applied yet: keep the cache un-synced so a later backfill
          // can still reach the DB once the column exists.
          if (userId) {
            writeLocalPrefs(userId, { ...readLocalPrefs(userId), portalsSynced: false });
          }
          return;
        }
        if (!res.error && userId) {
          // Sync confirmed: mark the cache so future empty-DB snapshots (e.g.
          // portals deleted on another device) are treated as authoritative.
          writeLocalPrefs(userId, { ...readLocalPrefs(userId), portalsSynced: true });
        }
        // Other errors are left unhandled intentionally: local state already reflects the change.
      })();
    },
    [supabase, userId]
  );

  const value = useMemo<UserPrefsContextValue>(
    () => ({
      userEmail,
      prefs,
      loaded,
      refreshPrefs,
      saveProfilePrefs,
      savePortals,
    }),
    [userEmail, prefs, loaded, refreshPrefs, saveProfilePrefs, savePortals]
  );

  return (
    <UserPrefsContext.Provider value={value}>
      {children}
    </UserPrefsContext.Provider>
  );
}

export function useUserPrefs(): UserPrefsContextValue {
  return useContext(UserPrefsContext);
}

// Backwards-compatible alias: the shared sanitizer now lives in the pure module.
export { sanitizePortalUrl as sanitizeUrl };
