"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Semester } from "@/lib/types";
import {
  LEGACY_CURRENT_SEMESTER_KEY,
  currentSemesterStorageKey,
} from "@/lib/user-prefs";

interface SemesterCtx {
  semesters: Semester[];
  currentSemesterId: string | null;
  setCurrentSemesterId: (id: string | null) => void;
  currentSemester: Semester | null;
  refresh: () => Promise<void>;
  loading: boolean;
}

const Ctx = createContext<SemesterCtx | null>(null);

export function SemesterProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [currentSemesterId, setCurrentSemesterIdState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("semesters")
      .select("*")
      .order("academic_year", { ascending: true })
      .order("semester_number", { ascending: true });
    if (error) {
      console.error("Failed to load semester data:", error);
    }
    const list = (data as Semester[]) ?? [];
    setSemesters(list);

    // Drop the shared legacy key so one account can never leak its selected
    // semester id to the next account on a shared browser.
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(LEGACY_CURRENT_SEMESTER_KEY);
      } catch {
        // Ignore storage restriction errors.
      }
    }

    const scopedKey = user ? currentSemesterStorageKey(user.id) : null;

    setCurrentSemesterIdState((prev) => {
      if (prev && list.some((s) => s.id === prev)) return prev;
      let stored: string | null = null;
      if (scopedKey && typeof window !== "undefined") {
        try {
          stored = localStorage.getItem(scopedKey);
        } catch {
          stored = null;
        }
      }
      if (stored && list.some((s) => s.id === stored)) return stored;
      const current = list.find((s) => s.is_current);
      const next = current?.id ?? list[list.length - 1]?.id ?? null;
      if (next && scopedKey && typeof window !== "undefined") {
        try {
          localStorage.setItem(scopedKey, next);
        } catch {
          // Ignore storage restriction errors.
        }
      }
      return next;
    });
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      // Keep other tabs of the same account in sync with the active semester.
      if (!event.key || !event.key.startsWith("kh_current_semester_id_")) return;
      if (event.newValue && semesters.some((s) => s.id === event.newValue)) {
        setCurrentSemesterIdState(event.newValue);
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [semesters]);

  function setCurrentSemesterId(id: string | null) {
    setCurrentSemesterIdState(id);
    if (typeof window === "undefined") return;
    void (async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        const key = currentSemesterStorageKey(user.id);
        if (id) localStorage.setItem(key, id);
        else localStorage.removeItem(key);
      } catch {
        // Ignore storage restriction errors.
      }
    })();
  }

  const currentSemester = semesters.find((s) => s.id === currentSemesterId) ?? null;

  return (
    <Ctx.Provider value={{ semesters, currentSemesterId, setCurrentSemesterId, currentSemester, refresh, loading }}>
      {children}
    </Ctx.Provider>
  );
}

export function useSemesters() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSemesters must be used within SemesterProvider");
  return ctx;
}
