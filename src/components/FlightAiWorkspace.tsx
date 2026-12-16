"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Cpu,
  ExternalLink,
  History,
  KeyRound,
  Loader2,
  MessageSquarePlus,
  Pencil,
  RefreshCw,
  Send,
  Target,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { useLanguage } from "@/context/LanguageContext";
import { useUserPrefs } from "@/context/UserPrefsContext";
import { AcademicAiLogo } from "@/components/AcademicAiLogo";
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import { getWibDateKey, getWibMondayKey, parseDeadline } from "@/lib/date";
import {
  AI_SESSIONS_STORAGE_PREFIX,
  LEGACY_AI_CHAT_STORAGE_PREFIX,
  aiSessionsStorageKey,
  createAiSession,
  deleteAiSessionById,
  legacyAiChatStorageKey,
  migrateLegacyChatEntries,
  normalizeAiSessionStore,
  renameAiSessionById,
  startOrReuseEmptySession,
  upsertSessionEntries,
  type AiSessionStore,
} from "@/lib/ai-sessions";
import {
  AI_PROVIDER_LIST,
  AiServiceError,
  DEFAULT_PROVIDER_MODELS,
  PROVIDER_FALLBACK_MODELS,
  fetchAvailableModels,
  getAiConfig,
  runFlightCopilotTurn,
  saveAiConfig,
  type AcademicEventDraftType,
  type AiProvider,
  type CopilotAcademicEventDraftCard,
  type CopilotActionCard,
  type CopilotContext,
  type CopilotMonthlyPlanDraftCard,
  type CopilotNoteClarifyCard,
  type CopilotScheduleBriefCard,
  type CopilotSemesterCompassDraftCard,
  type CopilotStudySprintCard,
  type CopilotTaskDraftCard,
  type CopilotWeeklyPlanDraftCard,
  type DiscoveredAiModel,
} from "@/lib/aiService";
import type { Course, Priority, TaskSource } from "@/lib/types";

export const AI_CHAT_STORAGE_PREFIX = LEGACY_AI_CHAT_STORAGE_PREFIX;
export { AI_SESSIONS_STORAGE_PREFIX };

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
  cards?: CopilotActionCard[];
  followUps?: string[];
  provider?: string;
  model?: string;
}

const nowId = () => `${Date.now()}-${Math.round(Math.random() * 1e6)}`;

function readStoredSessionStore(
  userId: string,
  fallbackTitle: string
): AiSessionStore<ChatEntry> {
  if (!userId || typeof window === "undefined") {
    const fresh = createAiSession<ChatEntry>(fallbackTitle);
    return { activeSessionId: fresh.id, sessions: [fresh] };
  }
  try {
    const rawSessions = window.localStorage.getItem(aiSessionsStorageKey(userId));
    if (rawSessions) {
      return normalizeAiSessionStore<ChatEntry>(JSON.parse(rawSessions), fallbackTitle);
    }
    const rawLegacy = window.localStorage.getItem(legacyAiChatStorageKey(userId));
    if (rawLegacy) {
      const migrated = migrateLegacyChatEntries<ChatEntry>(
        JSON.parse(rawLegacy),
        fallbackTitle
      );
      window.localStorage.setItem(
        aiSessionsStorageKey(userId),
        JSON.stringify(migrated)
      );
      return migrated;
    }
  } catch {
    // Ignore storage parse/access errors
  }
  const fresh = createAiSession<ChatEntry>(fallbackTitle);
  return { activeSessionId: fresh.id, sessions: [fresh] };
}

function writeStoredSessionStore(userId: string, store: AiSessionStore<ChatEntry>) {
  if (!userId || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      aiSessionsStorageKey(userId),
      JSON.stringify(store)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export interface FlightAiWorkspaceProps {
  variant: "drawer" | "page";
  active?: boolean;
  onClose?: () => void;
  initialPrompt?: string;
  autoRunPrompt?: boolean;
}

export function FlightAiWorkspace({
  variant,
  active = true,
  onClose,
  initialPrompt,
  autoRunPrompt = false,
}: FlightAiWorkspaceProps) {
  const supabase = createClient();
  const router = useRouter();
  const toast = useToast();
  const { currentSemesterId, currentSemester } = useSemesters();
  const { lang, t } = useLanguage();
  const { prefs } = useUserPrefs();
  const copy = t.ai.copilot;

  const [userId, setUserId] = useState<string>("");
  const userIdRef = useRef<string>("");
  const hydratedUserRef = useRef<string | null>(null);
  const localMutatedRef = useRef<boolean>(false);
  const [hasKey, setHasKey] = useState<boolean>(true);
  const [activeProvider, setActiveProvider] = useState<AiProvider>("gemini");
  const [activeModel, setActiveModel] = useState<string>(DEFAULT_PROVIDER_MODELS.gemini);
  const [configuredProviders, setConfiguredProviders] = useState<Record<AiProvider, boolean>>({
    gemini: false,
    openrouter: false,
    groq: false,
  });
  const [modelPickerOpen, setModelPickerOpen] = useState<boolean>(false);
  const [pickerProvider, setPickerProvider] = useState<AiProvider>("gemini");
  const [detectedModels, setDetectedModels] = useState<Partial<Record<AiProvider, DiscoveredAiModel[]>>>({});
  const [detectingModels, setDetectingModels] = useState<boolean>(false);
  const [customModelDraft, setCustomModelDraft] = useState<string>("");
  const [headerSessionsOpen, setHeaderSessionsOpen] = useState<boolean>(false);
  const [launchpadOpen, setLaunchpadOpen] = useState<boolean>(false);
  const [storeLoaded, setStoreLoaded] = useState<boolean>(false);
  const [sessionStore, setSessionStore] = useState<AiSessionStore<ChatEntry>>(() => {
    const init = createAiSession<ChatEntry>(
      t.ai.copilot.newSessionTitle,
      "ses-initial",
      "1970-01-01T00:00:00.000Z"
    );
    return { activeSessionId: init.id, sessions: [init] };
  });
  const sessionStoreRef = useRef<AiSessionStore<ChatEntry>>(sessionStore);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState<string>("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [contextLoading, setContextLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noKey, setNoKey] = useState(false);
  const [contextStats, setContextStats] = useState<{
    courses: number;
    tasks: number;
    minutes: number;
  } | null>(null);
  const contextRef = useRef<CopilotContext | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const composerFormRef = useRef<HTMLFormElement | null>(null);
  const modelPickerRef = useRef<HTMLDivElement | null>(null);
  const headerSessionsRef = useRef<HTMLDivElement | null>(null);
  const launchpadRef = useRef<HTMLDivElement | null>(null);
  const consumedPromptRef = useRef<string>("");

  const activeSession =
    sessionStore.sessions.find((s) => s.id === sessionStore.activeSessionId) ??
    sessionStore.sessions[0];
  const entries = activeSession?.entries ?? [];

  const focusComposer = useCallback(() => {
    window.requestAnimationFrame(() => {
      composerFormRef.current?.querySelector("textarea")?.focus();
    });
  }, []);

  const updateStore = useCallback(
    (
      updater:
        | AiSessionStore<ChatEntry>
        | ((prev: AiSessionStore<ChatEntry>) => AiSessionStore<ChatEntry>)
    ) => {
      localMutatedRef.current = true;
      const next =
        typeof updater === "function" ? updater(sessionStoreRef.current) : updater;
      sessionStoreRef.current = next;
      setSessionStore(next);
      if (userIdRef.current) writeStoredSessionStore(userIdRef.current, next);
      return next;
    },
    []
  );

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries.length, sessionStore.activeSessionId, thinking]);

  useEffect(() => {
    if (!modelPickerOpen && !headerSessionsOpen && !launchpadOpen) return;
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node | null;
      if (modelPickerOpen && modelPickerRef.current && target && !modelPickerRef.current.contains(target)) {
        setModelPickerOpen(false);
      }
      if (headerSessionsOpen && headerSessionsRef.current && target && !headerSessionsRef.current.contains(target)) {
        setHeaderSessionsOpen(false);
      }
      if (launchpadOpen && launchpadRef.current && target && !launchpadRef.current.contains(target)) {
        setLaunchpadOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setModelPickerOpen(false);
        setHeaderSessionsOpen(false);
        setLaunchpadOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modelPickerOpen, headerSessionsOpen, launchpadOpen]);

  const syncAiPreferences = useCallback((uid?: string) => {
    const cfg = getAiConfig(uid);
    const keyMap: Record<AiProvider, boolean> = {
      gemini: Boolean(cfg.apiKeys?.gemini?.trim()),
      openrouter: Boolean(cfg.apiKeys?.openrouter?.trim()),
      groq: Boolean(cfg.apiKeys?.groq?.trim()),
    };
    const model = cfg.models?.[cfg.provider]?.trim() || DEFAULT_PROVIDER_MODELS[cfg.provider];
    setConfiguredProviders(keyMap);
    setActiveProvider(cfg.provider);
    setPickerProvider(cfg.provider);
    setActiveModel(model);
    setHasKey(keyMap[cfg.provider]);
  }, []);

  const selectAiModel = useCallback(
    (provider: AiProvider, modelOverride?: string) => {
      const uid = userIdRef.current || undefined;
      const latestCfg = getAiConfig(uid);
      const nextModel =
        modelOverride?.trim() ||
        latestCfg.models?.[provider]?.trim() ||
        DEFAULT_PROVIDER_MODELS[provider];

      saveAiConfig(
        {
          ...latestCfg,
          provider,
          models: {
            ...latestCfg.models,
            [provider]: nextModel,
          },
        },
        uid
      );

      const providerConfigured = Boolean(latestCfg.apiKeys?.[provider]?.trim());
      setConfiguredProviders({
        gemini: Boolean(latestCfg.apiKeys?.gemini?.trim()),
        openrouter: Boolean(latestCfg.apiKeys?.openrouter?.trim()),
        groq: Boolean(latestCfg.apiKeys?.groq?.trim()),
      });
      setActiveProvider(provider);
      setPickerProvider(provider);
      setActiveModel(nextModel);
      setHasKey(providerConfigured);
      if (providerConfigured) {
        setNoKey(false);
        setError(null);
      }
      setModelPickerOpen(false);
      setCustomModelDraft("");
      const label = AI_PROVIDER_LIST.find((p) => p.id === provider)?.label ?? provider;
      toast.success(copy.modelSwitchedToast(label, nextModel));
    },
    [copy, toast]
  );

  const handleDetectModels = useCallback(
    async (provider: AiProvider) => {
      const uid = userIdRef.current || undefined;
      const apiKey = getAiConfig(uid).apiKeys?.[provider] ?? "";
      setDetectingModels(true);
      try {
        const list = await fetchAvailableModels(provider, apiKey);
        setDetectedModels((prev) => ({ ...prev, [provider]: list }));
      } catch (err) {
        toast.error(
          `${copy.detectModelsErr}: ${err instanceof Error ? err.message : t.ai.genericError}`
        );
      } finally {
        setDetectingModels(false);
      }
    },
    [copy.detectModelsErr, t.ai.genericError, toast]
  );

  const buildContext = useCallback(async () => {
    setContextLoading(true);
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      setUserId(user.id);
      userIdRef.current = user.id;
      syncAiPreferences(user.id);

      if (hydratedUserRef.current !== user.id) {
        hydratedUserRef.current = user.id;
        const loadedStore = readStoredSessionStore(user.id, copy.newSessionTitle);
        if (localMutatedRef.current) {
          const inMemory = sessionStoreRef.current;
          const meaningfulLocal = inMemory.sessions.filter(
            (s) => s.entries.length > 0 || s.customTitle || s.id !== "ses-initial"
          );
          if (meaningfulLocal.length > 0) {
            const loadedIds = new Set(meaningfulLocal.map((s) => s.id));
            const mergedSessions = [
              ...meaningfulLocal,
              ...loadedStore.sessions.filter((s) => !loadedIds.has(s.id)),
            ].slice(0, 20);
            const merged: AiSessionStore<ChatEntry> = {
              activeSessionId: inMemory.activeSessionId,
              sessions: mergedSessions,
            };
            sessionStoreRef.current = merged;
            setSessionStore(merged);
            writeStoredSessionStore(user.id, merged);
          } else {
            sessionStoreRef.current = loadedStore;
            setSessionStore(loadedStore);
          }
        } else {
          sessionStoreRef.current = loadedStore;
          setSessionStore(loadedStore);
        }
      }
    }
    setStoreLoaded(true);

    const todayWib = getWibDateKey();
    const mondayWib = getWibMondayKey();
    const monthStartWib = `${todayWib.slice(0, 7)}-01`;

    let courseQuery = supabase
      .from("courses")
      .select("*")
      .order("name", { ascending: true });
    let taskQuery = supabase
      .from("tasks")
      .select("title, course, due_date, priority, status")
      .neq("status", "done")
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(12);
    let noteQuery = supabase
      .from("lecture_notes")
      .select("course, topic, unclear_points, note_date")
      .not("unclear_points", "is", null)
      .order("note_date", { ascending: false, nullsFirst: false })
      .limit(8);
    const sessionQuery = supabase
      .from("course_study_sessions")
      .select("course_id, duration_minutes, study_date")
      .gte("study_date", mondayWib);
    let projectQuery = supabase
      .from("projects")
      .select("name, status, target_date")
      .in("status", ["idea", "planned", "in_progress"])
      .order("target_date", { ascending: true, nullsFirst: false })
      .limit(8);
    let eventQuery = supabase
      .from("academic_events")
      .select("name, type, start_date, end_date")
      .gte("start_date", todayWib)
      .order("start_date", { ascending: true })
      .limit(8);
    const weeklyPlanQuery = supabase
      .from("weekly_reviews")
      .select("week_start, next_priorities, learning_what")
      .eq("week_start", mondayWib)
      .maybeSingle();
    const monthlyPlanQuery = supabase
      .from("monthly_plans")
      .select("month_start, focus, priorities")
      .eq("month_start", monthStartWib)
      .maybeSingle();

    if (currentSemesterId) {
      courseQuery = courseQuery.eq("semester_id", currentSemesterId);
      taskQuery = taskQuery.eq("semester_id", currentSemesterId);
      noteQuery = noteQuery.eq("semester_id", currentSemesterId);
      projectQuery = projectQuery.eq("semester_id", currentSemesterId);
      eventQuery = eventQuery.eq("semester_id", currentSemesterId);
    }

    const compassQuery = currentSemesterId
      ? supabase
          .from("semester_plans")
          .select("focus, academic_goals, learning_goals, project_goals, priorities")
          .eq("semester_id", currentSemesterId)
          .maybeSingle()
      : Promise.resolve({ data: null });

    const [
      { data: courseRows },
      { data: taskRows },
      { data: noteRows },
      { data: sessionRows },
      { data: projectRows },
      { data: eventRows },
      { data: weeklyPlanRow },
      { data: monthlyPlanRow },
      { data: compassRow },
    ] = await Promise.all([
      courseQuery,
      taskQuery,
      noteQuery,
      sessionQuery,
      projectQuery,
      eventQuery,
      weeklyPlanQuery,
      monthlyPlanQuery,
      compassQuery,
    ]);

    const courseList = ((courseRows as Course[]) ?? []).filter(Boolean);
    setCourses(courseList);

    const activeCourseIds = new Set(courseList.map((course) => course.id));
    const scopedSessionRows = (
      (sessionRows ?? []) as Array<{ course_id: string | null; duration_minutes: number }>
    ).filter((row) => !currentSemesterId || (row.course_id ? activeCourseIds.has(row.course_id) : false));

    const loggedMinutes = scopedSessionRows.reduce(
      (total, row) => total + (row.duration_minutes || 0),
      0
    );
    const targetMinutes = courseList.reduce(
      (total, course) => total + (course.weekly_study_target_hours ?? 2) * 60,
      0
    );

    const context: CopilotContext = {
      semesterLabel: currentSemester
        ? currentSemester.label ||
          `${currentSemester.academic_year} · Smt ${currentSemester.semester_number}`
        : null,
      program: prefs.program || null,
      university: prefs.university || null,
      todayWib,
      currentMondayWib: mondayWib,
      currentMonthStartWib: monthStartWib,
      courses: courseList.map((course) => ({
        id: course.id,
        name: course.name,
        code: course.code,
        dayOfWeek: course.day_of_week,
        startTime: course.start_time,
        endTime: course.end_time,
        room: course.room,
        absentCount: course.absent_count ?? 0,
        totalMeetings: course.total_meetings ?? 0,
      })),
      openTasks: (
        (taskRows ?? []) as Array<{
          title: string;
          course: string | null;
          due_date: string | null;
          priority: Priority;
        }>
      )
        .filter((task) => task.title)
        .map((task) => ({
          title: task.title,
          courseName: task.course ?? null,
          dueDate: task.due_date,
          priority: task.priority ?? "medium",
        })),
      unclearPoints: (
        (noteRows ?? []) as Array<{
          course: string;
          topic: string | null;
          unclear_points: string | null;
        }>
      )
        .filter((note) => (note.unclear_points ?? "").trim().length > 0)
        .slice(0, 6)
        .map((note) => ({
          courseName: note.course,
          topic: note.topic,
          text: (note.unclear_points ?? "").slice(0, 400),
        })),
      studyQuota: {
        loggedHours: Math.round((loggedMinutes / 60) * 10) / 10,
        targetHours: Math.round((targetMinutes / 60) * 10) / 10,
      },
      projects: (
        (projectRows ?? []) as Array<{
          name: string;
          status: string;
          target_date: string | null;
        }>
      ).map((project) => ({
        name: project.name,
        status: project.status,
        targetDate: project.target_date,
      })),
      upcomingEvents: (
        (eventRows ?? []) as Array<{
          name: string;
          type: string;
          start_date: string;
          end_date: string | null;
        }>
      ).map((ev) => ({
        name: ev.name,
        type: ev.type,
        startDate: ev.start_date,
        endDate: ev.end_date,
      })),
      weeklyPlan: weeklyPlanRow
        ? {
            weekStart: (weeklyPlanRow as { week_start: string }).week_start,
            priorities: (weeklyPlanRow as { next_priorities: string | null }).next_priorities,
            learningWhat: (weeklyPlanRow as { learning_what: string | null }).learning_what,
          }
        : null,
      monthlyPlan: monthlyPlanRow
        ? {
            monthStart: (monthlyPlanRow as { month_start: string }).month_start,
            focus: (monthlyPlanRow as { focus: string | null }).focus,
            priorities: (monthlyPlanRow as { priorities: string | null }).priorities,
          }
        : null,
      semesterCompass: compassRow
        ? {
            focus: (compassRow as { focus: string | null }).focus,
            academicGoals: (compassRow as { academic_goals: string | null }).academic_goals,
            learningGoals: (compassRow as { learning_goals: string | null }).learning_goals,
            projectGoals: (compassRow as { project_goals: string | null }).project_goals,
            priorities: (compassRow as { priorities: string | null }).priorities,
          }
        : null,
    };

    contextRef.current = context;
    setContextStats({
      courses: courseList.length,
      tasks: context.openTasks.length,
      minutes: loggedMinutes,
    });
    setContextLoading(false);
    return context;
  }, [
    supabase,
    currentSemesterId,
    currentSemester,
    prefs.program,
    prefs.university,
    copy.newSessionTitle,
    syncAiPreferences,
  ]);

  useEffect(() => {
    if (active) {
      buildContext();
    } else if (variant === "drawer" && !thinking) {
      // Allow the drawer to re-sync sessions written on /ai when re-opened later.
      hydratedUserRef.current = null;
      localMutatedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, currentSemesterId]);

  const startNewSession = useCallback(() => {
    if (thinking) return;
    setError(null);
    setNoKey(false);
    setEditingSessionId(null);
    const { store: next, reused } = startOrReuseEmptySession(
      sessionStoreRef.current,
      copy.newSessionTitle
    );
    updateStore(next);
    focusComposer();
    if (reused) {
      toast.success(copy.sessionAlreadyEmptyToast);
    }
  }, [
    thinking,
    copy.newSessionTitle,
    copy.sessionAlreadyEmptyToast,
    updateStore,
    focusComposer,
    toast,
  ]);

  const selectSession = useCallback(
    (sessionId: string) => {
      if (thinking) return;
      setError(null);
      setNoKey(false);
      setEditingSessionId(null);
      updateStore((prev) =>
        prev.sessions.some((s) => s.id === sessionId)
          ? { ...prev, activeSessionId: sessionId }
          : prev
      );
    },
    [thinking, updateStore]
  );

  const beginRename = useCallback((sessionId: string, currentTitle: string) => {
    if (thinking) return;
    setEditingSessionId(sessionId);
    setEditingTitle(currentTitle);
  }, [thinking]);

  const cancelRename = useCallback(() => {
    setEditingSessionId(null);
    setEditingTitle("");
  }, []);

  const commitRename = useCallback(() => {
    if (!editingSessionId) return;
    const targetId = editingSessionId;
    const prevTitle = sessionStoreRef.current.sessions.find((s) => s.id === targetId)?.title;
    const next = renameAiSessionById(sessionStoreRef.current, targetId, editingTitle);
    setEditingSessionId(null);
    setEditingTitle("");
    if (next !== sessionStoreRef.current) {
      updateStore(next);
      const updatedTitle = next.sessions.find((s) => s.id === targetId)?.title;
      if (updatedTitle && updatedTitle !== prevTitle) {
        toast.success(copy.sessionRenamedToast);
      }
    }
  }, [editingSessionId, editingTitle, updateStore, toast, copy.sessionRenamedToast]);

  const deleteSession = useCallback(
    (sessionId: string) => {
      if (thinking) return;
      setError(null);
      setNoKey(false);
      if (editingSessionId === sessionId) {
        setEditingSessionId(null);
        setEditingTitle("");
      }
      updateStore((prev) =>
        deleteAiSessionById(prev, sessionId, copy.newSessionTitle)
      );
      toast.success(copy.sessionDeletedToast);
    },
    [thinking, editingSessionId, copy.newSessionTitle, copy.sessionDeletedToast, updateStore, toast]
  );

  const send = useCallback(
    async (rawText: string, forceNewSession = false) => {
      const text = rawText.trim();
      if (!text || thinking) return;

      setError(null);
      setNoKey(false);
      setInput("");

      let targetStore = sessionStoreRef.current;
      let targetSession =
        targetStore.sessions.find((s) => s.id === targetStore.activeSessionId) ??
        targetStore.sessions[0];

      if (forceNewSession && targetSession && targetSession.entries.length > 0) {
        const fresh = createAiSession<ChatEntry>(copy.newSessionTitle);
        targetStore = {
          activeSessionId: fresh.id,
          sessions: [fresh, ...targetStore.sessions].slice(0, 20),
        };
        targetSession = fresh;
      }

      const targetSessionId = targetSession?.id ?? `ses-${Date.now()}`;
      const baseEntries = targetSession?.entries ?? [];
      const userEntry: ChatEntry = { id: nowId(), role: "user", text };
      const history = [...baseEntries, userEntry];

      const storeWithUser = updateStore((prev) =>
        upsertSessionEntries(
          prev,
          targetSessionId,
          history,
          copy.newSessionTitle
        )
      );
      void storeWithUser;
      setThinking(true);

      try {
        const context = contextRef.current ?? (await buildContext());
        if (!context) throw new Error(t.ai.genericError);

        const result = await runFlightCopilotTurn({
          messages: history.map((entry) => ({ role: entry.role, text: entry.text })),
          context,
          lang,
          userId: userId || userIdRef.current || undefined,
        });

        const nextEntries: ChatEntry[] = [
          ...history,
          {
            id: nowId(),
            role: "assistant",
            text: result.reply,
            cards: result.cards,
            followUps: result.followUps,
            provider: result.provider,
            model: result.model,
          },
        ];
        updateStore((prev) =>
          upsertSessionEntries(
            prev,
            targetSessionId,
            nextEntries,
            copy.newSessionTitle
          )
        );
      } catch (err) {
        if (err instanceof AiServiceError && err.code === "NO_API_KEY") {
          setNoKey(true);
          setError(t.ai.noKeyHint);
        } else {
          setError(err instanceof Error ? err.message : t.ai.genericError);
        }
      } finally {
        setThinking(false);
      }
    },
    [thinking, buildContext, updateStore, t.ai.genericError, t.ai.noKeyHint, copy.newSessionTitle, lang, userId]
  );

  // Pick up deep-linked `?prompt=...` after stored sessions finish loading.
  useEffect(() => {
    const clean = (initialPrompt ?? "").trim();
    if (!active || !storeLoaded || !clean || consumedPromptRef.current === clean) return;
    consumedPromptRef.current = clean;
    if (autoRunPrompt) {
      void send(clean, true);
    } else {
      setInput(clean);
    }
  }, [active, storeLoaded, initialPrompt, autoRunPrompt, send]);

  function clearHistory() {
    if (!activeSession || thinking) return;
    updateStore((prev) =>
      upsertSessionEntries(prev, activeSession.id, [], copy.newSessionTitle)
    );
  }

  async function saveTaskDraft(card: CopilotTaskDraftCard, edited: CopilotTaskDraftCard) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error(t.common.sessionExpired);
      return false;
    }

    const courseName =
      edited.courseName ??
      courses.find((course) => course.id === edited.courseId)?.name ??
      null;

    const { error: insertError } = await supabase.from("tasks").insert({
      user_id: user.id,
      semester_id: currentSemesterId,
      title: edited.title.trim() || card.title,
      source: edited.source,
      course: courseName,
      course_id: edited.courseId,
      submission_state: "not_started",
      due_date: edited.dueDate ? parseDeadline(edited.dueDate).toISOString() : null,
      status: "planned",
      priority: edited.priority,
      description: edited.description.trim() || null,
    });

    if (insertError) {
      toast.error(`${copy.taskSaveErr}: ${insertError.message}`);
      return false;
    }
    toast.success(copy.taskSavedToast);
    return true;
  }

  async function logSprint(card: CopilotStudySprintCard) {
    if (!card.courseId) {
      onClose?.();
      router.push("/learning");
      return false;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error(t.common.sessionExpired);
      return false;
    }

    const { error: insertError } = await supabase.from("course_study_sessions").insert({
      user_id: user.id,
      course_id: card.courseId,
      lecture_note_id: null,
      study_date: getWibDateKey(),
      duration_minutes: card.durationMinutes,
      topic_covered: card.topic,
      notes: card.reason || null,
      is_unclear_resolved: false,
      source: "manual",
    });

    if (insertError) {
      toast.error(`${copy.sprintSaveErr}: ${insertError.message}`);
      return false;
    }
    toast.success(copy.sprintSavedToast);
    return true;
  }

  async function saveWeeklyPlanDraft(edited: CopilotWeeklyPlanDraftCard) {
    if (!currentSemesterId) {
      toast.error(t.common.selectActiveSemesterFirst);
      return false;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error(t.common.sessionExpired);
      return false;
    }

    const weekStart = edited.weekStart.trim() || getWibMondayKey();
    const { data: existing } = await supabase
      .from("weekly_reviews")
      .select(
        "academic_done, academic_pending, academic_unclear, learning_progress, project_progress, project_blocked, next_improve"
      )
      .eq("user_id", user.id)
      .eq("week_start", weekStart)
      .maybeSingle();

    const payload = {
      user_id: user.id,
      semester_id: currentSemesterId,
      week_start: weekStart,
      next_priorities: edited.nextPriorities.trim() || null,
      task_open: edited.taskOpen.trim() || null,
      task_next_deadline: edited.taskNextDeadline.trim() || null,
      learning_what: edited.learningWhat.trim() || null,
      academic_done: existing?.academic_done ?? null,
      academic_pending: existing?.academic_pending ?? null,
      academic_unclear: existing?.academic_unclear ?? null,
      learning_progress: existing?.learning_progress ?? null,
      project_progress: existing?.project_progress ?? null,
      project_blocked: existing?.project_blocked ?? null,
      next_improve: existing?.next_improve ?? null,
    };

    const { error: upsertError } = await supabase
      .from("weekly_reviews")
      .upsert(payload, { onConflict: "user_id,week_start" });

    if (upsertError) {
      toast.error(`${copy.weeklyPlanSaveErr}: ${upsertError.message}`);
      return false;
    }
    toast.success(copy.weeklyPlanSavedToast);
    void buildContext();
    return true;
  }

  async function saveMonthlyPlanDraft(edited: CopilotMonthlyPlanDraftCard) {
    if (!currentSemesterId) {
      toast.error(t.common.selectActiveSemesterFirst);
      return false;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error(t.common.sessionExpired);
      return false;
    }

    const fallbackMonthStart = `${getWibDateKey().slice(0, 7)}-01`;
    const monthStart = edited.monthStart.trim() || fallbackMonthStart;
    const { error: upsertError } = await supabase.from("monthly_plans").upsert(
      {
        user_id: user.id,
        semester_id: currentSemesterId,
        month_start: monthStart,
        focus: edited.focus.trim() || null,
        academic_goals: edited.academicGoals.trim() || null,
        project_goals: edited.projectGoals.trim() || null,
        priorities: edited.priorities.trim() || null,
        notes: edited.notes.trim() || null,
      },
      { onConflict: "user_id,month_start" }
    );

    if (upsertError) {
      toast.error(`${copy.monthlyPlanSaveErr}: ${upsertError.message}`);
      return false;
    }
    toast.success(copy.monthlyPlanSavedToast);
    void buildContext();
    return true;
  }

  async function saveSemesterCompassDraft(edited: CopilotSemesterCompassDraftCard) {
    if (!currentSemesterId) {
      toast.error(t.common.selectActiveSemesterFirst);
      return false;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error(t.common.sessionExpired);
      return false;
    }

    const { data: existing } = await supabase
      .from("semester_plans")
      .select("notes")
      .eq("user_id", user.id)
      .eq("semester_id", currentSemesterId)
      .maybeSingle();

    const { error: upsertError } = await supabase.from("semester_plans").upsert(
      {
        user_id: user.id,
        semester_id: currentSemesterId,
        focus: edited.focus.trim() || null,
        academic_goals: edited.academicGoals.trim() || null,
        learning_goals: edited.learningGoals.trim() || null,
        project_goals: edited.projectGoals.trim() || null,
        priorities: edited.priorities.trim() || null,
        notes: existing?.notes ?? null,
      },
      { onConflict: "user_id,semester_id" }
    );

    if (upsertError) {
      toast.error(`${copy.compassSaveErr}: ${upsertError.message}`);
      return false;
    }
    toast.success(copy.compassSavedToast);
    void buildContext();
    return true;
  }

  async function saveAcademicEventDraft(edited: CopilotAcademicEventDraftCard) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error(t.common.sessionExpired);
      return false;
    }

    const { error: insertError } = await supabase.from("academic_events").insert({
      user_id: user.id,
      semester_id: currentSemesterId,
      name: edited.name.trim(),
      type: edited.eventType,
      start_date: edited.startDate,
      end_date: edited.endDate.trim() || null,
      notes: edited.notes.trim() || null,
      source_link: null,
    });

    if (insertError) {
      toast.error(`${copy.eventSaveErr}: ${insertError.message}`);
      return false;
    }
    toast.success(copy.eventSavedToast);
    void buildContext();
    return true;
  }

  const starterChips = [
    { label: copy.starterWeeklyPlanChip, prompt: copy.starterWeeklyPlanChip },
    { label: copy.starterScheduleChip, prompt: copy.starterScheduleChip },
    { label: copy.starterTaskChip, prompt: copy.starterTaskChip },
    { label: copy.starterPrioritiesChip, prompt: copy.starterPrioritiesChip },
    { label: copy.starterClarifyChip, prompt: copy.starterClarifyChip },
    ...(variant === "page"
      ? [
          { label: copy.starterMonthlyPlanChip, prompt: copy.starterMonthlyPlanChip },
          { label: copy.starterReviewChip, prompt: copy.starterReviewChip },
          { label: copy.starterStudyPlanChip, prompt: copy.starterStudyPlanChip },
        ]
      : []),
  ];

  const telemetryBar = (
    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-medium text-slate-300">
      <span className="kh-beacon h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(56,189,248,0.9)]" />
      {contextStats ? (
        <>
          <span className="rounded-full border border-slate-800 bg-slate-900/80 px-2 py-0.5 font-mono tabular-nums">
            {copy.contextCourses(contextStats.courses)}
          </span>
          <span className="rounded-full border border-slate-800 bg-slate-900/80 px-2 py-0.5 font-mono tabular-nums">
            {copy.contextTasks(contextStats.tasks)}
          </span>
          <span className="rounded-full border border-slate-800 bg-slate-900/80 px-2 py-0.5 font-mono tabular-nums">
            {copy.contextFocusMinutes(contextStats.minutes)}
          </span>
        </>
      ) : (
        <span className="truncate">{copy.contextLoading}</span>
      )}
      <button
        type="button"
        onClick={() => buildContext()}
        aria-label={copy.refreshContextBtn}
        title={copy.refreshContextBtn}
        className="ml-auto shrink-0 rounded-md border border-slate-800 p-1 text-slate-400 transition hover:border-blue-500/40 hover:text-blue-300 cursor-pointer"
      >
        <RefreshCw size={12} className={contextLoading ? "animate-spin" : ""} />
      </button>
    </div>
  );

  const chatFeed = (
    <div
      ref={scrollRef}
      className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3.5 py-3 [scrollbar-width:thin]"
    >
      {entries.length === 0 && !thinking && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-slate-800 bg-[#0F172A] p-4">
            <p className="text-sm font-bold text-slate-100">{copy.emptyStateTitle}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{copy.emptyStateDesc}</p>
            {contextLoading && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-blue-300">
                <Loader2 size={12} className="animate-spin" /> {copy.contextLoading}
              </p>
            )}
          </div>
          <div
            className={
              variant === "drawer"
                ? "grid grid-cols-1 gap-1.5"
                : "grid grid-cols-1 gap-2 sm:grid-cols-2"
            }
          >
            {starterChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => send(chip.prompt)}
                className="flex min-h-10 items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0F172A] px-3 py-2 text-left text-xs font-medium text-slate-200 transition active:scale-[0.985] hover:border-blue-500/50 hover:text-white cursor-pointer"
              >
                <span className="min-w-0 truncate">{chip.label}</span>
                <ArrowRight size={13} className="shrink-0 text-slate-400" />
              </button>
            ))}
          </div>
        </div>
      )}

      {entries.map((entry, entryIdx) =>
        entry.role === "user" ? (
          <div key={entry.id} className="kh-fade-up flex justify-end">
            <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-blue-600 px-3 py-2 text-xs leading-relaxed text-white">
              {entry.text}
            </div>
          </div>
        ) : (
          <div
            key={entry.id}
            className="kh-fade-up space-y-2"
            style={{ animationDelay: `${Math.min(entryIdx * 30, 120)}ms` }}
          >
            <div className="max-w-[92%] rounded-2xl rounded-bl-sm border border-slate-800 bg-[#0F172A] px-3 py-2 text-xs leading-relaxed text-slate-200 whitespace-pre-line">
              {entry.text}
            </div>

            {entry.cards?.map((card, index) => (
              <CopilotCardView
                key={`${entry.id}-${index}`}
                card={card}
                courses={courses}
                onSaveTask={saveTaskDraft}
                onLogSprint={logSprint}
                onSaveWeeklyPlan={saveWeeklyPlanDraft}
                onSaveMonthlyPlan={saveMonthlyPlanDraft}
                onSaveCompass={saveSemesterCompassDraft}
                onSaveEvent={saveAcademicEventDraft}
                onNavigate={onClose}
              />
            ))}

            {entry.followUps && entry.followUps.length > 0 && (
              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {copy.followUpsLabel}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {entry.followUps.map((followUp) => (
                    <button
                      key={followUp}
                      type="button"
                      onClick={() => send(followUp)}
                      className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 transition active:scale-[0.97] hover:border-blue-500/50 hover:text-white cursor-pointer"
                    >
                      {followUp}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {entry.provider && entry.model && (
              <p className="text-[10px] font-mono text-slate-400">
                {copy.poweredByShort(entry.provider, entry.model)}
              </p>
            )}
          </div>
        )
      )}

      {thinking && (
        <div className="kh-fade-up inline-flex items-center gap-2.5 rounded-2xl border border-slate-800 bg-[#0F172A] px-3 py-2.5 text-xs text-slate-300">
          <span className="flex items-end gap-0.5" aria-hidden="true">
            <span className="kh-radar-bar h-3 w-0.5 rounded-full bg-blue-400" />
            <span
              className="kh-radar-bar h-3 w-0.5 rounded-full bg-cyan-300"
              style={{ animationDelay: "150ms" }}
            />
            <span
              className="kh-radar-bar h-3 w-0.5 rounded-full bg-blue-400"
              style={{ animationDelay: "300ms" }}
            />
          </span>
          {copy.thinkingText}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 p-3 text-xs text-rose-200">
          <p className="break-words">{error}</p>
          {noKey && (
            <Link
              href="/settings"
              onClick={() => onClose?.()}
              className="mt-1 inline-flex items-center gap-1 font-semibold text-blue-300 hover:underline"
            >
              {t.ai.goToSettings} <ArrowRight size={12} />
            </Link>
          )}
        </div>
      )}
    </div>
  );

  const pickerPresetIds = PROVIDER_FALLBACK_MODELS[pickerProvider] ?? [];
  const pickerDiscovered = detectedModels[pickerProvider] ?? [];
  const pickerOptions: Array<{ id: string; label: string }> = [
    ...pickerPresetIds.map((id) => ({ id, label: id })),
    ...pickerDiscovered
      .filter((m) => !pickerPresetIds.includes(m.id))
      .map((m) => ({ id: m.id, label: m.label })),
  ];
  if (
    pickerProvider === activeProvider &&
    activeModel &&
    !pickerOptions.some((o) => o.id === activeModel)
  ) {
    pickerOptions.unshift({ id: activeModel, label: activeModel });
  }
  const activeProviderLabel =
    AI_PROVIDER_LIST.find((p) => p.id === activeProvider)?.label ?? activeProvider;

  const composer = (
    <div
      className={`relative shrink-0 border-t border-slate-800 px-3 py-2.5 ${
        variant === "drawer" ? "pb-[max(0.625rem,env(safe-area-inset-bottom))]" : ""
      }`}
    >
      <form
        ref={composerFormRef}
        onSubmit={(event) => {
          event.preventDefault();
          send(input);
        }}
        className="flex items-end gap-1.5"
      >
        <Textarea
          rows={2}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send(input);
            }
          }}
          placeholder={copy.inputPlaceholder}
          className="!min-h-11 !resize-none !text-xs"
        />
        <Button
          type="submit"
          disabled={thinking || !input.trim()}
          className="!min-h-11 !min-w-11 !px-3"
          aria-label={copy.sendBtn}
        >
          {thinking ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
        </Button>
      </form>

      <div ref={modelPickerRef} className="relative mt-1.5 flex items-center justify-between gap-2">
        <span className="text-[9px] text-slate-400">{copy.shortcutHint}</span>

        <button
          type="button"
          onClick={() => {
            setPickerProvider(activeProvider);
            setModelPickerOpen((prev) => !prev);
          }}
          aria-label={copy.modelPickerAria}
          aria-expanded={modelPickerOpen}
          className="inline-flex max-w-[75%] items-center gap-1.5 rounded-lg border border-slate-800 bg-[#070B14] px-2 py-1 text-[10px] font-medium text-slate-200 transition hover:border-blue-500/45 hover:text-white cursor-pointer"
        >
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
              hasKey
                ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]"
                : "bg-amber-400"
            }`}
          />
          <Cpu size={11} className="shrink-0 text-cyan-400" />
          <span className="truncate font-mono">
            {activeProviderLabel} · {activeModel}
          </span>
          <ChevronUp
            size={11}
            className={`shrink-0 text-slate-400 transition-transform ${
              modelPickerOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {modelPickerOpen && (
          <div className="absolute bottom-full right-0 z-30 mb-2 w-72 sm:w-80 rounded-xl border border-slate-700/90 bg-[#0F172A] p-2.5 shadow-2xl">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                {copy.providerLabel}
              </span>
              <button
                type="button"
                onClick={() => handleDetectModels(pickerProvider)}
                disabled={detectingModels}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#0B1120] px-2 py-0.5 text-[10px] font-medium text-cyan-300 hover:border-cyan-400/50 hover:text-white disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw size={10} className={detectingModels ? "animate-spin" : ""} />
                {copy.detectModelsBtn}
              </button>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-1">
              {AI_PROVIDER_LIST.map((prov) => {
                const selectedTab = prov.id === pickerProvider;
                const keyReady = configuredProviders[prov.id];
                return (
                  <button
                    key={prov.id}
                    type="button"
                    onClick={() => setPickerProvider(prov.id)}
                    className={`flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold transition cursor-pointer ${
                      selectedTab
                        ? "border-blue-500/60 bg-blue-950/50 text-white"
                        : "border-slate-800 bg-[#0B1120] text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        keyReady ? "bg-emerald-400" : "bg-amber-400/70"
                      }`}
                    />
                    <span className="truncate">
                      {prov.id === "gemini"
                        ? "Gemini"
                        : prov.id === "openrouter"
                        ? "OpenRouter"
                        : "Groq"}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex items-center justify-between px-0.5 text-[10px]">
              <span className="font-semibold text-slate-400">{copy.modelListLabel}</span>
              {configuredProviders[pickerProvider] ? (
                <span className="text-emerald-400 font-medium">{copy.keyReadyBadge}</span>
              ) : (
                <Link
                  href="/settings"
                  onClick={() => {
                    setModelPickerOpen(false);
                    onClose?.();
                  }}
                  className="font-semibold text-amber-300 hover:underline"
                >
                  {copy.keyMissingBadge} · {t.ai.goToSettings} →
                </Link>
              )}
            </div>

            <div className="mt-1.5 max-h-40 space-y-1 overflow-y-auto pr-0.5 [scrollbar-width:thin]">
              {pickerOptions.map((opt) => {
                const isActiveChoice =
                  pickerProvider === activeProvider && opt.id === activeModel;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => selectAiModel(pickerProvider, opt.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition cursor-pointer ${
                      isActiveChoice
                        ? "border-blue-500/50 bg-blue-950/45 text-white font-semibold"
                        : "border-slate-800/80 bg-[#0B1120] text-slate-300 hover:border-slate-700 hover:text-white"
                    }`}
                  >
                    <span className="min-w-0 truncate font-mono">{opt.label}</span>
                    {isActiveChoice && <Check size={12} className="shrink-0 text-cyan-400" />}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (customModelDraft.trim()) {
                  selectAiModel(pickerProvider, customModelDraft.trim());
                }
              }}
              className="mt-2 flex items-center gap-1 border-t border-slate-800 pt-2"
            >
              <input
                type="text"
                value={customModelDraft}
                onChange={(event) => setCustomModelDraft(event.target.value)}
                placeholder={copy.customModelPlaceholder}
                className="min-w-0 flex-1 rounded-md border border-slate-800 bg-[#070B14] px-2 py-1 font-mono text-[10px] text-slate-200 outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={!customModelDraft.trim()}
                aria-label={copy.saveRenameAria}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-blue-500/40 bg-blue-950/40 text-blue-300 hover:text-white disabled:opacity-40 cursor-pointer"
              >
                <Check size={11} />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );

  if (variant === "drawer") {
    return (
      <div className="flex h-full min-h-0 flex-col">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 px-3.5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-950/50">
              <AcademicAiLogo size={34} interactive={false} thinking={thinking} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{copy.drawerTitle}</p>
              <p className="truncate text-[10px] text-slate-400">{copy.drawerSubtitle}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={startNewSession}
              aria-label={copy.newSessionBtn}
              title={copy.newSessionBtn}
              className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-slate-300 hover:border-blue-500/40 hover:text-white cursor-pointer"
            >
              <MessageSquarePlus size={15} />
            </button>
            <Link
              href="/ai"
              onClick={() => onClose?.()}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-blue-500/30 bg-blue-950/40 px-2 py-1 text-[11px] font-semibold text-blue-200 transition hover:bg-blue-900/50 hover:text-white"
              title={copy.openFullPageBtn}
            >
              <span className="hidden sm:inline">{copy.openFullPageBtn}</span>
              <ExternalLink size={12} />
            </Link>
            {entries.length > 0 && (
              <button
                type="button"
                onClick={clearHistory}
                aria-label={copy.clearChatBtn}
                title={copy.clearChatBtn}
                className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
              >
                <Trash2 size={15} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.closeDrawerAria}
              className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Live Telemetry & Active Session Bar */}
        <div className="shrink-0 space-y-2 border-b border-slate-800/80 bg-[#070B14]/60 px-3.5 py-2">
          {telemetryBar}
          <div className="flex items-center gap-1.5">
            <History size={12} className="shrink-0 text-slate-400" />
            {editingSessionId === sessionStore.activeSessionId ? (
              <SessionRenameInline
                value={editingTitle}
                onChange={setEditingTitle}
                onSave={commitRename}
                onCancel={cancelRename}
                placeholder={copy.renamePlaceholder}
                saveAria={copy.saveRenameAria}
                cancelAria={copy.cancelRenameAria}
              />
            ) : (
              <>
                <select
                  value={sessionStore.activeSessionId}
                  onChange={(e) => selectSession(e.target.value)}
                  aria-label={copy.sessionsTitle}
                  className="min-w-0 flex-1 truncate rounded-md border border-slate-800 bg-[#0B1120] px-2 py-1 text-[11px] text-slate-200 outline-none focus:border-blue-500 cursor-pointer"
                >
                  {sessionStore.sessions.map((ses) => (
                    <option key={ses.id} value={ses.id}>
                      {ses.title} ({ses.entries.length})
                    </option>
                  ))}
                </select>
                {activeSession && (
                  <>
                    <button
                      type="button"
                      onClick={() => beginRename(activeSession.id, activeSession.title)}
                      aria-label={copy.renameSessionAria}
                      title={copy.renameSessionAria}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-800 text-slate-400 hover:border-blue-500/40 hover:text-blue-200 cursor-pointer"
                    >
                      <Pencil size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSession(activeSession.id)}
                      aria-label={copy.deleteSessionAria}
                      title={copy.deleteSessionAria}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-800 text-slate-400 hover:border-rose-500/40 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 size={11} />
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {chatFeed}
        {composer}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-4rem)] lg:overflow-hidden">
      <div className="shrink-0 space-y-3">
        <PageHeader
          title={copy.hubTitle}
          description={copy.hubSubtitle}
          action={
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                onClick={startNewSession}
                className="!text-xs !py-1.5"
              >
                <MessageSquarePlus size={13} className="text-cyan-400" />{" "}
                {copy.newSessionBtn}
              </Button>
              {entries.length > 0 && (
                <Button variant="secondary" onClick={clearHistory} className="!text-xs !py-1.5">
                  <Trash2 size={13} /> {copy.clearChatBtn}
                </Button>
              )}
            </div>
          }
        />

        {!hasKey && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-amber-500/35 bg-amber-950/25 px-3.5 py-2.5 text-xs text-amber-100">
            <div className="flex items-center gap-2 min-w-0">
              <KeyRound size={15} className="shrink-0 text-amber-400" />
              <span className="min-w-0">{copy.byokMissingBanner}</span>
            </div>
            <Link
              href="/settings"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-900/40 px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-800/50"
            >
              {t.ai.goToSettings} <ArrowRight size={12} />
            </Link>
          </div>
        )}
      </div>

      {/* Mobile sessions switcher, telemetry, & quick-prompt strip */}
      <div className="lg:hidden shrink-0 space-y-2">
        <div className="space-y-2 rounded-xl border border-slate-800 bg-[#0B1120] p-2">
          <div className="flex items-center gap-1.5">
            <History size={14} className="shrink-0 text-cyan-400" />
            <select
              value={sessionStore.activeSessionId}
              onChange={(e) => selectSession(e.target.value)}
              aria-label={copy.sessionsTitle}
              className="min-w-0 flex-1 truncate rounded-lg border border-slate-800 bg-[#070B14] px-2.5 py-1.5 text-xs font-medium text-slate-200 outline-none focus:border-blue-500 cursor-pointer"
            >
              {sessionStore.sessions.map((ses) => (
                <option key={ses.id} value={ses.id}>
                  {ses.title} · {copy.sessionMsgCount(ses.entries.length)}
                </option>
              ))}
            </select>
            {activeSession && (
              <button
                type="button"
                onClick={() => beginRename(activeSession.id, activeSession.title)}
                aria-label={copy.renameSessionAria}
                title={copy.renameSessionAria}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-800 text-slate-300 hover:border-blue-500/40 hover:text-white cursor-pointer"
              >
                <Pencil size={13} />
              </button>
            )}
            <button
              type="button"
              onClick={startNewSession}
              aria-label={copy.newSessionBtn}
              title={copy.newSessionBtn}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-blue-500/35 bg-blue-950/40 px-2.5 text-[11px] font-semibold text-blue-200 active:scale-[0.97] cursor-pointer"
            >
              <MessageSquarePlus size={13} />
            </button>
            {activeSession && (
              <button
                type="button"
                onClick={() => deleteSession(activeSession.id)}
                aria-label={copy.deleteSessionAria}
                title={copy.deleteSessionAria}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:border-rose-500/40 hover:text-rose-300 cursor-pointer"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
          {activeSession && editingSessionId === activeSession.id && (
            <SessionRenameInline
              value={editingTitle}
              onChange={setEditingTitle}
              onSave={commitRename}
              onCancel={cancelRename}
              placeholder={copy.renamePlaceholder}
              saveAria={copy.saveRenameAria}
              cancelAria={copy.cancelRenameAria}
            />
          )}
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0B1120] px-3 py-2">
          {telemetryBar}
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar snap-x">
          {starterChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => send(chip.prompt)}
              className="shrink-0 snap-start inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-slate-200 transition active:scale-[0.97] hover:border-blue-500/50 cursor-pointer"
            >
              <Zap size={12} className="text-blue-400 shrink-0" />
              <span>{chip.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Balanced two-column cockpit: left rail and right chat match height 1:1 on desktop */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:flex-1 lg:min-h-0 items-stretch">
        {/* Desktop left rail: Compact Telemetry + Generous Conversation History + Collapsible Launchpad */}
        <div className="hidden lg:flex lg:col-span-4 lg:flex-col lg:gap-2.5 lg:min-h-0 lg:h-full">
          <Card className="!p-3 shrink-0 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <AcademicAiLogo size={24} interactive={false} thinking={contextLoading} />
                <h2 className="truncate text-[11px] font-bold uppercase tracking-wider text-slate-200">
                  {copy.telemetryTitle}
                </h2>
              </div>
              <span className="truncate text-[10px] text-slate-400">
                {currentSemester
                  ? currentSemester.label ||
                    `${currentSemester.academic_year} · ${t.common.semesterLabel} ${currentSemester.semester_number}`
                  : t.common.allSemesters}
              </span>
            </div>
            {telemetryBar}
          </Card>

          <Card className="!p-3 flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex shrink-0 items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
              <div className="flex items-center gap-1.5 min-w-0">
                <History size={14} className="shrink-0 text-cyan-400" />
                <h2 className="truncate text-xs font-bold uppercase tracking-wider text-slate-200">
                  {copy.sessionsTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={startNewSession}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-blue-500/35 bg-blue-950/40 px-2 py-1 text-[11px] font-semibold text-blue-200 transition hover:bg-blue-900/50 hover:text-white cursor-pointer"
              >
                <MessageSquarePlus size={12} /> {copy.newSessionBtn}
              </button>
            </div>
            <div className="mt-2 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-0.5 [scrollbar-width:thin]">
              {sessionStore.sessions.map((ses) => {
                const isSelected = ses.id === sessionStore.activeSessionId;
                const isEditing = editingSessionId === ses.id;
                return (
                  <div
                    key={ses.id}
                    className={`group flex items-center gap-1.5 rounded-xl border px-2.5 py-2 transition ${
                      isSelected
                        ? "border-blue-500/45 bg-blue-950/35 text-white"
                        : "border-slate-800/80 bg-[#0B1120] text-slate-300 hover:border-slate-700 hover:text-white"
                    }`}
                  >
                    {isEditing ? (
                      <SessionRenameInline
                        value={editingTitle}
                        onChange={setEditingTitle}
                        onSave={commitRename}
                        onCancel={cancelRename}
                        placeholder={copy.renamePlaceholder}
                        saveAria={copy.saveRenameAria}
                        cancelAria={copy.cancelRenameAria}
                      />
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => selectSession(ses.id)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <p className="truncate text-xs font-medium">{ses.title}</p>
                          <p className="mt-0.5 text-[10px] font-mono text-slate-400">
                            {copy.sessionMsgCount(ses.entries.length)}
                          </p>
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => beginRename(ses.id, ses.title)}
                            aria-label={copy.renameSessionAria}
                            title={copy.renameSessionAria}
                            className="rounded-md p-1 text-slate-400 opacity-75 transition hover:bg-blue-950/50 hover:text-blue-200 group-hover:opacity-100 cursor-pointer"
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSession(ses.id)}
                            aria-label={copy.deleteSessionAria}
                            title={copy.deleteSessionAria}
                            className="rounded-md p-1 text-slate-400 opacity-75 transition hover:bg-rose-950/40 hover:text-rose-300 group-hover:opacity-100 cursor-pointer"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          <div ref={launchpadRef} className="relative shrink-0">
            {launchpadOpen && (
              <div className="absolute bottom-full left-0 right-0 z-30 mb-2 rounded-xl border border-slate-700/90 bg-[#0F172A] p-3 shadow-2xl">
                <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-200">
                    <Zap size={13} className="text-blue-400 shrink-0" />
                    {copy.launchpadTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLaunchpadOpen(false)}
                    aria-label={t.common.close}
                    className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
                <div className="space-y-1.5">
                  {starterChips.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        setLaunchpadOpen(false);
                        void send(chip.prompt);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-2.5 py-2 text-left text-xs font-medium text-slate-200 transition active:scale-[0.985] hover:border-blue-500/50 hover:text-white cursor-pointer"
                    >
                      <span className="min-w-0 truncate">{chip.label}</span>
                      <ArrowRight size={12} className="shrink-0 text-slate-400" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <Card className="!p-2.5">
              <button
                type="button"
                onClick={() => setLaunchpadOpen((prev) => !prev)}
                aria-expanded={launchpadOpen}
                className="flex w-full items-center justify-between gap-2 px-1 py-0.5 text-left cursor-pointer"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Zap size={13} className="text-blue-400 shrink-0" />
                  <span className="truncate text-[11px] font-bold uppercase tracking-wider text-slate-200">
                    {copy.launchpadTitle}
                  </span>
                </span>
                <ChevronUp
                  size={14}
                  className={`shrink-0 text-slate-400 transition-transform ${
                    launchpadOpen ? "rotate-180 text-cyan-300" : ""
                  }`}
                />
              </button>
            </Card>
          </div>
        </div>

        {/* Main interactive chat workspace — fills exact height of left rail */}
        <div className="lg:col-span-8 relative flex h-[calc(100dvh-21.5rem)] min-h-[380px] sm:h-[64dvh] lg:h-full flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120] shadow-xl">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0F172A]/60 px-4 py-2.5">
            <div ref={headerSessionsRef} className="relative flex min-w-0 flex-1 items-center gap-2.5">
              <AcademicAiLogo size={26} interactive={false} thinking={thinking} />
              {activeSession && editingSessionId === activeSession.id ? (
                <SessionRenameInline
                  value={editingTitle}
                  onChange={setEditingTitle}
                  onSave={commitRename}
                  onCancel={cancelRename}
                  placeholder={copy.renamePlaceholder}
                  saveAria={copy.saveRenameAria}
                  cancelAria={copy.cancelRenameAria}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setHeaderSessionsOpen((prev) => !prev)}
                  aria-label={copy.conversationPickerAria}
                  aria-expanded={headerSessionsOpen}
                  className="group min-w-0 flex items-center gap-2 rounded-lg px-1.5 py-1 -ml-1.5 text-left transition hover:bg-slate-800/60 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-100">
                      {activeSession?.title || copy.newSessionTitle}
                    </p>
                    <p className="text-[10px] font-mono text-slate-400">
                      {copy.sessionMsgCount(entries.length)}
                    </p>
                  </div>
                  <ChevronDown
                    size={13}
                    className={`shrink-0 text-slate-400 transition-transform ${
                      headerSessionsOpen ? "rotate-180 text-cyan-300" : "group-hover:text-slate-200"
                    }`}
                  />
                </button>
              )}

              {headerSessionsOpen && (
                <div className="absolute left-0 top-full z-30 mt-2 w-72 max-w-[calc(100vw-3rem)] rounded-xl border border-slate-700/90 bg-[#0F172A] p-2 shadow-2xl">
                  <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                      {copy.sessionsTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setHeaderSessionsOpen(false);
                        startNewSession();
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-blue-500/35 bg-blue-950/40 px-2 py-0.5 text-[10px] font-semibold text-blue-200 hover:bg-blue-900/50 cursor-pointer"
                    >
                      <MessageSquarePlus size={11} /> {copy.newSessionBtn}
                    </button>
                  </div>
                  <div className="max-h-56 space-y-1 overflow-y-auto pr-0.5 [scrollbar-width:thin]">
                    {sessionStore.sessions.map((ses) => {
                      const isCurrent = ses.id === sessionStore.activeSessionId;
                      return (
                        <button
                          key={ses.id}
                          type="button"
                          onClick={() => {
                            selectSession(ses.id);
                            setHeaderSessionsOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                            isCurrent
                              ? "border-blue-500/50 bg-blue-950/45 text-white font-semibold"
                              : "border-slate-800/80 bg-[#0B1120] text-slate-300 hover:border-slate-700 hover:text-white"
                          }`}
                        >
                          <span className="min-w-0 truncate">{ses.title}</span>
                          <span className="shrink-0 flex items-center gap-1.5 text-[10px] font-mono text-slate-400">
                            {ses.entries.length}
                            {isCurrent && <Check size={12} className="text-cyan-400" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {activeSession && editingSessionId !== activeSession.id && (
                <>
                  <button
                    type="button"
                    onClick={() => beginRename(activeSession.id, activeSession.title)}
                    aria-label={copy.renameSessionAria}
                    title={copy.renameSessionAria}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#0B1120] text-slate-300 transition hover:border-blue-500/40 hover:text-white cursor-pointer"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSession(activeSession.id)}
                    aria-label={copy.deleteSessionAria}
                    title={copy.deleteSessionAria}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#0B1120] text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={startNewSession}
                aria-label={copy.newSessionBtn}
                title={copy.newSessionBtn}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#0B1120] text-slate-300 transition hover:border-blue-500/40 hover:text-white cursor-pointer"
              >
                <MessageSquarePlus size={14} />
              </button>
            </div>
          </div>
          {chatFeed}
          {composer}
        </div>
      </div>
    </div>
  );
}

function SessionRenameInline({
  value,
  onChange,
  onSave,
  onCancel,
  placeholder,
  saveAria,
  cancelAria,
}: {
  value: string;
  onChange: (next: string) => void;
  onSave: () => void;
  onCancel: () => void;
  placeholder: string;
  saveAria: string;
  cancelAria: string;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
      className="flex min-w-0 flex-1 items-center gap-1"
    >
      <input
        type="text"
        autoFocus
        maxLength={64}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onCancel();
          }
        }}
        placeholder={placeholder}
        className="min-w-0 flex-1 rounded-md border border-blue-500/50 bg-[#070B14] px-2 py-1 text-xs text-slate-100 outline-none focus:border-cyan-400"
      />
      <button
        type="submit"
        aria-label={saveAria}
        title={saveAria}
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-emerald-500/40 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50 cursor-pointer"
      >
        <Check size={12} />
      </button>
      <button
        type="button"
        onClick={onCancel}
        aria-label={cancelAria}
        title={cancelAria}
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200 cursor-pointer"
      >
        <X size={12} />
      </button>
    </form>
  );
}

function CopilotCardView({
  card,
  courses,
  onSaveTask,
  onLogSprint,
  onSaveWeeklyPlan,
  onSaveMonthlyPlan,
  onSaveCompass,
  onSaveEvent,
  onNavigate,
}: {
  card: CopilotActionCard;
  courses: Course[];
  onSaveTask: (original: CopilotTaskDraftCard, edited: CopilotTaskDraftCard) => Promise<boolean>;
  onLogSprint: (card: CopilotStudySprintCard) => Promise<boolean>;
  onSaveWeeklyPlan: (edited: CopilotWeeklyPlanDraftCard) => Promise<boolean>;
  onSaveMonthlyPlan: (edited: CopilotMonthlyPlanDraftCard) => Promise<boolean>;
  onSaveCompass: (edited: CopilotSemesterCompassDraftCard) => Promise<boolean>;
  onSaveEvent: (edited: CopilotAcademicEventDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  if (card.type === "task_draft") {
    return <TaskDraftCard card={card} courses={courses} onSave={onSaveTask} />;
  }
  if (card.type === "schedule_brief") {
    return <ScheduleBriefCard card={card} />;
  }
  if (card.type === "study_sprint") {
    return <StudySprintCard card={card} onLog={onLogSprint} />;
  }
  if (card.type === "weekly_plan_draft") {
    return (
      <WeeklyPlanDraftCard card={card} onSave={onSaveWeeklyPlan} onNavigate={onNavigate} />
    );
  }
  if (card.type === "monthly_plan_draft") {
    return (
      <MonthlyPlanDraftCard card={card} onSave={onSaveMonthlyPlan} onNavigate={onNavigate} />
    );
  }
  if (card.type === "semester_compass_draft") {
    return (
      <SemesterCompassDraftCard card={card} onSave={onSaveCompass} onNavigate={onNavigate} />
    );
  }
  if (card.type === "academic_event_draft") {
    return (
      <AcademicEventDraftCard card={card} onSave={onSaveEvent} onNavigate={onNavigate} />
    );
  }
  return <NoteClarifyCard card={card} />;
}

function CardShell({
  title,
  children,
  tone = "blue",
}: {
  title: string;
  children: React.ReactNode;
  tone?: "blue" | "emerald" | "amber" | "violet";
}) {
  const tones: Record<string, string> = {
    blue: "border-blue-500/30 bg-blue-950/15",
    emerald: "border-emerald-500/30 bg-emerald-950/15",
    amber: "border-amber-500/30 bg-amber-950/20",
    violet: "border-violet-500/30 bg-violet-950/15",
  };
  return (
    <div className={`rounded-xl border p-3 space-y-2 ${tones[tone]}`}>
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">{title}</p>
      {children}
    </div>
  );
}

function TaskDraftCard({
  card,
  courses,
  onSave,
}: {
  card: CopilotTaskDraftCard;
  courses: Course[];
  onSave: (original: CopilotTaskDraftCard, edited: CopilotTaskDraftCard) => Promise<boolean>;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotTaskDraftCard>(() => ({
    ...card,
    courseId: card.courseId ?? "",
    dueDate: card.dueDate
      ? card.dueDate.includes("T")
        ? card.dueDate
        : `${card.dueDate}T23:59`
      : "",
  }));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(card, draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardTaskTitle}>
      <Input
        value={draft.title}
        onChange={(event) => setDraft({ ...draft, title: event.target.value })}
        placeholder={copy.fieldTitle}
        aria-label={copy.fieldTitle}
        className="!py-1.5 !text-xs"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <Select
          value={draft.courseId ?? ""}
          onChange={(event) => {
            const id = event.target.value || null;
            setDraft({
              ...draft,
              courseId: id,
              courseName: courses.find((course) => course.id === id)?.name ?? null,
            });
          }}
          aria-label={copy.fieldCourse}
          className="!py-1.5 !text-xs"
        >
          <option value="">{copy.noCourseOption}</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.code ? `[${course.code}] ` : ""}
              {course.name}
            </option>
          ))}
        </Select>
        <Select
          value={draft.priority}
          onChange={(event) =>
            setDraft({ ...draft, priority: event.target.value as Priority })
          }
          aria-label={copy.fieldPriority}
          className="!py-1.5 !text-xs"
        >
          <option value="low">{t.priorities.low}</option>
          <option value="medium">{t.priorities.medium}</option>
          <option value="high">{t.priorities.high}</option>
        </Select>
      </div>
      <Input
        type="datetime-local"
        value={draft.dueDate}
        onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })}
        aria-label={copy.fieldDueDate}
        className="!py-1.5 !text-xs"
      />
      <Textarea
        rows={2}
        value={draft.description}
        onChange={(event) => setDraft({ ...draft, description: event.target.value })}
        placeholder={copy.fieldDescription}
        aria-label={copy.fieldDescription}
        className="!text-xs"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <Select
          value={draft.source}
          onChange={(event) =>
            setDraft({ ...draft, source: event.target.value as TaskSource })
          }
          aria-label="source"
          className="!w-auto !py-1 !text-[11px]"
        >
          <option value="elearning">{t.taskSources.elearning}</option>
          <option value="dosen">{t.taskSources.dosen}</option>
          <option value="personal">{t.taskSources.personal}</option>
        </Select>
        {saved ? (
          <Badge color="emerald" className="kh-save-pulse">
            <CheckCircle2 size={11} className="mr-1" /> {copy.savedTaskBadge}
          </Badge>
        ) : (
          <Button
            onClick={handleSave}
            disabled={saving || !draft.title.trim()}
            className="!text-[11px] !py-1"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
            {copy.saveTaskBtn}
          </Button>
        )}
      </div>
    </CardShell>
  );
}

function ScheduleBriefCard({ card }: { card: CopilotScheduleBriefCard }) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  return (
    <CardShell title={copy.cardScheduleTitle} tone="amber">
      <ul className="space-y-1.5">
        {card.items.map((item, index) => {
          const risk = Boolean(item.alert);
          return (
            <li
              key={`${item.courseName}-${index}`}
              className="flex items-start justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-2.5 py-1.5"
            >
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-slate-100">
                  {item.courseName}
                </p>
                <p className="text-[10px] text-slate-400">
                  {item.time}
                  {item.room ? ` · ${item.room}` : ""}
                </p>
              </div>
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                  risk
                    ? "border border-rose-500/30 bg-rose-950/50 text-rose-300"
                    : "border border-emerald-500/30 bg-emerald-950/40 text-emerald-300"
                }`}
              >
                {risk ? copy.attendanceRiskLabel : copy.attendanceSafeLabel}
              </span>
            </li>
          );
        })}
      </ul>
      {card.items.some((item) => item.alert) && (
        <p className="flex items-start gap-1 text-[10px] text-amber-300">
          <CalendarClock size={11} className="mt-0.5 shrink-0" />
          {card.items.find((item) => item.alert)?.alert}
        </p>
      )}
    </CardShell>
  );
}

function StudySprintCard({
  card,
  onLog,
}: {
  card: CopilotStudySprintCard;
  onLog: (card: CopilotStudySprintCard) => Promise<boolean>;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleLog() {
    setSaving(true);
    const ok = await onLog(card);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardSprintTitle} tone="violet">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold text-slate-100">{card.courseName}</p>
          <p className="truncate text-[10px] text-slate-400">{card.topic}</p>
        </div>
        <Badge color="blue">
          {card.durationMinutes} {t.common.minutesShort}
        </Badge>
      </div>
      {card.reason && <p className="text-[10px] leading-relaxed text-slate-400">{card.reason}</p>}
      <div className="flex justify-end">
        {saved ? (
          <Badge color="emerald" className="kh-save-pulse">
            <CheckCircle2 size={11} className="mr-1" /> {copy.sprintSavedToast}
          </Badge>
        ) : (
          <Button onClick={handleLog} disabled={saving} className="!text-[11px] !py-1">
            {saving ? (
              <Loader2 size={12} className="animate-spin" />
            ) : card.courseId ? (
              <BookOpenCheck size={12} />
            ) : (
              <ArrowRight size={12} />
            )}
            {card.courseId ? copy.sprintLogBtn : copy.sprintOpenLearningBtn}
          </Button>
        )}
      </div>
    </CardShell>
  );
}

function NoteClarifyCard({ card }: { card: CopilotNoteClarifyCard }) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  return (
    <CardShell title={copy.cardNoteTitle} tone="emerald">
      <p className="text-[11px] font-semibold text-emerald-200">{card.topic}</p>
      <p className="whitespace-pre-line text-[11px] leading-relaxed text-slate-200">
        {card.summary}
      </p>
      {card.actionTip && (
        <p className="rounded-lg border border-slate-800 bg-[#0B1120] px-2 py-1.5 text-[10px] leading-relaxed text-slate-300">
          {card.actionTip}
        </p>
      )}
    </CardShell>
  );
}

function WeeklyPlanDraftCard({
  card,
  onSave,
  onNavigate,
}: {
  card: CopilotWeeklyPlanDraftCard;
  onSave: (edited: CopilotWeeklyPlanDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotWeeklyPlanDraftCard>(() => ({
    ...card,
    weekStart: card.weekStart || getWibMondayKey(),
  }));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardWeeklyPlanTitle} tone="blue">
      <Input
        type="date"
        value={draft.weekStart}
        onChange={(e) => setDraft({ ...draft, weekStart: e.target.value })}
        aria-label={copy.fieldWeekStart}
        className="!py-1.5 !text-xs font-mono"
      />
      <Textarea
        rows={3}
        value={draft.nextPriorities}
        onChange={(e) => setDraft({ ...draft, nextPriorities: e.target.value })}
        placeholder={copy.fieldWeeklyPriorities}
        aria-label={copy.fieldWeeklyPriorities}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.taskOpen}
        onChange={(e) => setDraft({ ...draft, taskOpen: e.target.value })}
        placeholder={copy.fieldWeeklyOpenTasks}
        aria-label={copy.fieldWeeklyOpenTasks}
        className="!text-xs"
      />
      <Input
        value={draft.taskNextDeadline}
        onChange={(e) => setDraft({ ...draft, taskNextDeadline: e.target.value })}
        placeholder={copy.fieldWeeklyDeadlines}
        aria-label={copy.fieldWeeklyDeadlines}
        className="!py-1.5 !text-xs"
      />
      <Textarea
        rows={2}
        value={draft.learningWhat}
        onChange={(e) => setDraft({ ...draft, learningWhat: e.target.value })}
        placeholder={copy.fieldWeeklyLearning}
        aria-label={copy.fieldWeeklyLearning}
        className="!text-xs"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <Link
          href="/review?tab=weekly"
          onClick={() => onNavigate?.()}
          className="inline-flex items-center gap-1 text-[10px] font-medium text-blue-300 hover:underline"
        >
          <Target size={11} /> {copy.openReviewBtn}
        </Link>
        {saved ? (
          <Badge color="emerald" className="kh-save-pulse">
            <CheckCircle2 size={11} className="mr-1" /> {copy.savedTaskBadge}
          </Badge>
        ) : (
          <Button
            onClick={handleSave}
            disabled={
              saving ||
              (!draft.nextPriorities.trim() &&
                !draft.taskOpen.trim() &&
                !draft.learningWhat.trim())
            }
            className="!text-[11px] !py-1"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <Target size={12} />}
            {copy.saveWeeklyPlanBtn}
          </Button>
        )}
      </div>
    </CardShell>
  );
}

function MonthlyPlanDraftCard({
  card,
  onSave,
  onNavigate,
}: {
  card: CopilotMonthlyPlanDraftCard;
  onSave: (edited: CopilotMonthlyPlanDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotMonthlyPlanDraftCard>(() => ({
    ...card,
    monthStart: card.monthStart || `${getWibDateKey().slice(0, 7)}-01`,
  }));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardMonthlyPlanTitle} tone="violet">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <Input
          type="date"
          value={draft.monthStart}
          onChange={(e) => setDraft({ ...draft, monthStart: e.target.value })}
          aria-label={copy.fieldMonthStart}
          className="!py-1.5 !text-xs font-mono"
        />
        <Input
          value={draft.focus}
          onChange={(e) => setDraft({ ...draft, focus: e.target.value })}
          placeholder={copy.fieldMonthlyFocus}
          aria-label={copy.fieldMonthlyFocus}
          className="!py-1.5 !text-xs"
        />
      </div>
      <Textarea
        rows={2}
        value={draft.academicGoals}
        onChange={(e) => setDraft({ ...draft, academicGoals: e.target.value })}
        placeholder={copy.fieldMonthlyAcademic}
        aria-label={copy.fieldMonthlyAcademic}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.projectGoals}
        onChange={(e) => setDraft({ ...draft, projectGoals: e.target.value })}
        placeholder={copy.fieldMonthlyProjects}
        aria-label={copy.fieldMonthlyProjects}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.priorities}
        onChange={(e) => setDraft({ ...draft, priorities: e.target.value })}
        placeholder={copy.fieldMonthlyPriorities}
        aria-label={copy.fieldMonthlyPriorities}
        className="!text-xs"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <Link
          href="/review?tab=monthly"
          onClick={() => onNavigate?.()}
          className="inline-flex items-center gap-1 text-[10px] font-medium text-violet-300 hover:underline"
        >
          <CalendarDays size={11} /> {copy.openReviewBtn}
        </Link>
        {saved ? (
          <Badge color="emerald" className="kh-save-pulse">
            <CheckCircle2 size={11} className="mr-1" /> {copy.savedTaskBadge}
          </Badge>
        ) : (
          <Button
            onClick={handleSave}
            disabled={
              saving ||
              (!draft.focus.trim() &&
                !draft.academicGoals.trim() &&
                !draft.projectGoals.trim() &&
                !draft.priorities.trim())
            }
            className="!text-[11px] !py-1"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
            {copy.saveMonthlyPlanBtn}
          </Button>
        )}
      </div>
    </CardShell>
  );
}

function SemesterCompassDraftCard({
  card,
  onSave,
  onNavigate,
}: {
  card: CopilotSemesterCompassDraftCard;
  onSave: (edited: CopilotSemesterCompassDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotSemesterCompassDraftCard>(card);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardCompassTitle} tone="emerald">
      <Input
        value={draft.focus}
        onChange={(e) => setDraft({ ...draft, focus: e.target.value })}
        placeholder={copy.fieldCompassFocus}
        aria-label={copy.fieldCompassFocus}
        className="!py-1.5 !text-xs font-semibold"
      />
      <Textarea
        rows={2}
        value={draft.academicGoals}
        onChange={(e) => setDraft({ ...draft, academicGoals: e.target.value })}
        placeholder={copy.fieldCompassAcademic}
        aria-label={copy.fieldCompassAcademic}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.learningGoals}
        onChange={(e) => setDraft({ ...draft, learningGoals: e.target.value })}
        placeholder={copy.fieldCompassLearning}
        aria-label={copy.fieldCompassLearning}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.projectGoals}
        onChange={(e) => setDraft({ ...draft, projectGoals: e.target.value })}
        placeholder={copy.fieldCompassProjects}
        aria-label={copy.fieldCompassProjects}
        className="!text-xs"
      />
      <Textarea
        rows={2}
        value={draft.priorities}
        onChange={(e) => setDraft({ ...draft, priorities: e.target.value })}
        placeholder={copy.fieldCompassPriorities}
        aria-label={copy.fieldCompassPriorities}
        className="!text-xs"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <Link
          href="/review?tab=semester"
          onClick={() => onNavigate?.()}
          className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-300 hover:underline"
        >
          <Compass size={11} /> {copy.openReviewBtn}
        </Link>
        {saved ? (
          <Badge color="emerald" className="kh-save-pulse">
            <CheckCircle2 size={11} className="mr-1" /> {copy.savedTaskBadge}
          </Badge>
        ) : (
          <Button
            onClick={handleSave}
            disabled={
              saving ||
              (!draft.focus.trim() &&
                !draft.academicGoals.trim() &&
                !draft.learningGoals.trim() &&
                !draft.projectGoals.trim() &&
                !draft.priorities.trim())
            }
            className="!text-[11px] !py-1"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <Compass size={12} />}
            {copy.saveCompassBtn}
          </Button>
        )}
      </div>
    </CardShell>
  );
}

const EVENT_TYPE_OPTIONS: AcademicEventDraftType[] = [
  "Midterm (UTS)",
  "Final Exam (UAS)",
  "Course Registration (KRS)",
  "Tuition Payment",
  "Holiday",
  "Administrative",
  "Other",
];

function AcademicEventDraftCard({
  card,
  onSave,
  onNavigate,
}: {
  card: CopilotAcademicEventDraftCard;
  onSave: (edited: CopilotAcademicEventDraftCard) => Promise<boolean>;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const copy = t.ai.copilot;
  const [draft, setDraft] = useState<CopilotAcademicEventDraftCard>(card);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(draft);
    setSaving(false);
    if (ok) setSaved(true);
  }

  return (
    <CardShell title={copy.cardEventTitle} tone="amber">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <Input
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          placeholder={copy.fieldEventName}
          aria-label={copy.fieldEventName}
          className="!py-1.5 !text-xs"
        />
        <Select
          value={draft.eventType}
          onChange={(e) =>
            setDraft({ ...draft, eventType: e.target.value as AcademicEventDraftType })
          }
          aria-label={copy.fieldEventType}
          className="!py-1.5 !text-xs"
        >
          {EVENT_TYPE_OPTIONS.map((evType) => (
            <option key={evType} value={evType}>
              {t.review.calendar.eventTypes[evType] ?? evType}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <Input
          type="date"
          value={draft.startDate}
          onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
          aria-label={copy.fieldEventStart}
          className="!py-1.5 !text-xs font-mono"
        />
        <Input
          type="date"
          value={draft.endDate}
          onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
          aria-label={copy.fieldEventEnd}
          className="!py-1.5 !text-xs font-mono"
        />
      </div>
      <Textarea
        rows={2}
        value={draft.notes}
        onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
        placeholder={copy.fieldEventNotes}
        aria-label={copy.fieldEventNotes}
        className="!text-xs"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <Link
          href="/review?tab=timeline"
          onClick={() => onNavigate?.()}
          className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-300 hover:underline"
        >
          <CalendarClock size={11} /> {copy.openReviewBtn}
        </Link>
        {saved ? (
          <Badge color="emerald" className="kh-save-pulse">
            <CheckCircle2 size={11} className="mr-1" /> {copy.savedTaskBadge}
          </Badge>
        ) : (
          <Button
            onClick={handleSave}
            disabled={saving || !draft.name.trim() || !draft.startDate}
            className="!text-[11px] !py-1"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <CalendarDays size={12} />}
            {copy.saveEventBtn}
          </Button>
        )}
      </div>
    </CardShell>
  );
}
