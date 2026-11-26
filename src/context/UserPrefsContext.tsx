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
import { sanitizeUrl } from "@/lib/utils";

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
}

interface StoredLocalPrefs {
  program?: string;
  targetGraduationSks?: number;
  portals?: CampusPortalLink[];
}

const DEFAULT_PREFS: UserPrefs = {
  fullName: "",
  university: "",
  program: "",
  targetGraduationSks: 144,
  portals: [],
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

function storageKey(userId: string) {
  return `kh_user_prefs_${userId}`;
}

function readLocalPrefs(userId: string): StoredLocalPrefs {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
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
    window.localStorage.setItem(storageKey(userId), JSON.stringify(data));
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

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, university")
      .eq("id", user.id)
      .maybeSingle();

    const rawUniversity = (profile?.university ?? "").trim();
    const rawName =
      (profile?.full_name ?? (user.user_metadata?.full_name as string | undefined) ?? "").trim();

    const validPortals: CampusPortalLink[] = Array.isArray(local.portals)
      ? local.portals.filter(
          (p): p is CampusPortalLink =>
            Boolean(p && typeof p.label === "string" && typeof p.url === "string" && sanitizeUrl(p.url))
        )
      : [];

    const targetSks =
      typeof local.targetGraduationSks === "number" &&
      Number.isFinite(local.targetGraduationSks) &&
      local.targetGraduationSks >= 20 &&
      local.targetGraduationSks <= 300
        ? Math.round(local.targetGraduationSks)
        : 144;

    setPrefs({
      fullName: rawName,
      university: rawUniversity,
      program: (local.program ?? "").trim(),
      targetGraduationSks: targetSks,
      portals: validPortals,
    });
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
      const clampedSks = Math.max(
        20,
        Math.min(300, Math.round(Number(next.targetGraduationSks) || 144))
      );

      const { error } = await supabase.from("profiles").upsert(
        {
          id: user.id,
          full_name: cleanName || null,
          university: cleanUniversity || null,
        },
        { onConflict: "id" }
      );

      if (error) {
        return { ok: false, error: error.message };
      }

      const existing = readLocalPrefs(user.id);
      writeLocalPrefs(user.id, {
        ...existing,
        program: cleanProgram,
        targetGraduationSks: clampedSks,
      });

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
      const sanitized = portals
        .map((p) => ({
          id: p.id,
          label: p.label.trim(),
          url: sanitizeUrl(p.url) || "",
        }))
        .filter((p) => p.label.length > 0 && p.url.length > 0);

      if (userId) {
        const existing = readLocalPrefs(userId);
        writeLocalPrefs(userId, {
          ...existing,
          portals: sanitized,
        });
      }
      setPrefs((prev) => ({ ...prev, portals: sanitized }));
    },
    [userId]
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
