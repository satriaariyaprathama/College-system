"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ChevronDown,
  GripHorizontal,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Move,
  Plus,
  RefreshCw,
  Rocket,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wrench,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/context/LanguageContext";
import { useUserPrefs } from "@/context/UserPrefsContext";
import { Button, SegmentedTabs, useToast } from "@/components/ui";
import { getWibMondayKey } from "@/lib/date";
import {
  AiServiceError,
  draftSemesterCompass,
  type SemesterCompassDraft,
} from "@/lib/aiService";
import type { Course, ProjectStatus, SemesterPlan, TaskStatus } from "@/lib/types";
import {
  DEFAULT_LAYOUT,
  DEFAULT_ZOOM,
  WORLD_HEIGHT,
  WORLD_MIN_X,
  WORLD_MIN_Y,
  WORLD_WIDTH,
  bezierPath,
  clampNodeRect,
  computeCenterOnNode,
  computeCenteredStepZoom,
  computeFitView,
  computePinchZoom,
  computeWheelZoom,
  nodeCenter,
  readLayoutSnapshot,
  toggleCardSizePreset,
  type CompassLayoutV2,
  type NodeRect,
  type PanPos,
  type PillarKey,
} from "@/lib/compass-layout";

type NodeKey = "core" | PillarKey;

const PILLARS: Array<{
  key: PillarKey;
  titleKey: "branchAcademic" | "branchSkills" | "branchProjects" | "branchDiscipline";
  href: string;
  icon: typeof BookOpen;
  accent: {
    border: string;
    text: string;
    iconBox: string;
    dot: string;
    stroke: string;
  };
}> = [
  {
    key: "academic_goals",
    titleKey: "branchAcademic",
    href: "/academics",
    icon: BookOpen,
    accent: {
      border: "border-blue-500/35",
      text: "text-blue-300",
      iconBox: "bg-blue-950/80 border-blue-500/30 text-blue-400",
      dot: "bg-blue-400",
      stroke: "#3b82f6",
    },
  },
  {
    key: "learning_goals",
    titleKey: "branchSkills",
    href: "/learning",
    icon: Wrench,
    accent: {
      border: "border-emerald-500/35",
      text: "text-emerald-300",
      iconBox: "bg-emerald-950/80 border-emerald-500/30 text-emerald-400",
      dot: "bg-emerald-400",
      stroke: "#10b981",
    },
  },
  {
    key: "project_goals",
    titleKey: "branchProjects",
    href: "/projects",
    icon: Rocket,
    accent: {
      border: "border-amber-500/35",
      text: "text-amber-300",
      iconBox: "bg-amber-950/80 border-amber-500/30 text-amber-400",
      dot: "bg-amber-400",
      stroke: "#f59e0b",
    },
  },
  {
    key: "priorities",
    titleKey: "branchDiscipline",
    href: "/tasks",
    icon: ShieldCheck,
    accent: {
      border: "border-indigo-500/35",
      text: "text-indigo-300",
      iconBox: "bg-indigo-950/80 border-indigo-500/30 text-indigo-400",
      dot: "bg-indigo-400",
      stroke: "#6366f1",
    },
  },
];

const useReducedMotion = () => {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const handler = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return reduced;
};

function parseGoalItems(text: string | null | undefined): string[] {
  if (!text || !text.trim()) return [];
  return text
    .split(/[\r\n•]+/)
    .map((line) => line.trim().replace(/^[-*–—\d.)\s]+/, "").trim())
    .filter((line) => line.length > 0)
    .slice(0, 12);
}

function serializeGoalItems(items: string[]): string {
  const clean = items.map((item) => item.trim()).filter((item) => item.length > 0);
  return clean.map((item) => `- ${item}`).join("\n");
}

function readStoredLayout(storageKey: string): CompassLayoutV2 | null {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    return readLayoutSnapshot(JSON.parse(raw));
  } catch {
    return null;
  }
}

export interface CompassCanvasProps {
  userId: string;
  semesterId: string | null;
  semesterNumber: number;
  semesterLabel: string | null;
  plan: SemesterPlan | null;
  courses: Course[];
  onSaved: () => void | Promise<void>;
}

export function CompassCanvas({
  userId,
  semesterId,
  semesterNumber,
  semesterLabel,
  plan,
  courses,
  onSaved,
}: CompassCanvasProps) {
  const supabase = createClient();
  const toast = useToast();
  const { lang, t } = useLanguage();
  const { prefs } = useUserPrefs();
  const copy = t.review.semester;

  const [focus, setFocus] = useState(plan?.focus ?? "");
  const [goals, setGoals] = useState<Record<PillarKey, string[]>>(() => ({
    academic_goals: parseGoalItems(plan?.academic_goals),
    learning_goals: parseGoalItems(plan?.learning_goals),
    project_goals: parseGoalItems(plan?.project_goals),
    priorities: parseGoalItems(plan?.priorities),
  }));

  const [layout, setLayout] = useState<CompassLayoutV2>(DEFAULT_LAYOUT);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [pan, setPan] = useState<PanPos>({ x: 0, y: 0 });
  const [smoothView, setSmoothView] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [resizingKey, setResizingKey] = useState<NodeKey | null>(null);
  const [focusedNode, setFocusedNode] = useState<NodeKey | null>(null);
  const [activePillar, setActivePillar] = useState<PillarKey | null>(null);
  const [mobileMode, setMobileMode] = useState<"touch" | "stack">("touch");
  const [collapsedPillars, setCollapsedPillars] = useState<Record<PillarKey, boolean>>({
    academic_goals: false,
    learning_goals: false,
    project_goals: false,
    priorities: false,
  });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [viewportSize, setViewportSize] = useState({ w: 960, h: 520 });

  const [liveProjects, setLiveProjects] = useState<Array<{ name: string; status: ProjectStatus }>>(
    []
  );
  const [liveTasks, setLiveTasks] = useState<Array<{ title: string; due_date: string | null }>>([]);
  const [weeklyLoggedMinutes, setWeeklyLoggedMinutes] = useState(0);

  const storageKey = `kh_compass_layout_${userId}_${semesterId ?? "none"}`;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<{ zoom: number; pan: PanPos }>({ zoom: DEFAULT_ZOOM, pan: { x: 0, y: 0 } });
  const layoutRef = useRef<CompassLayoutV2>(DEFAULT_LAYOUT);
  const smoothTimerRef = useRef<number | null>(null);
  const moveRafRef = useRef<number | null>(null);
  const panRafRef = useRef<number | null>(null);
  const pinchRef = useRef<{ prevDistance: number } | null>(null);

  const draggingRef = useRef<{
    key: NodeKey;
    startX: number;
    startY: number;
    origin: NodeRect;
    lastClientX: number;
    lastClientY: number;
  } | null>(null);
  const resizingRef = useRef<{
    key: NodeKey;
    startX: number;
    startY: number;
    origin: NodeRect;
    lastClientX: number;
    lastClientY: number;
  } | null>(null);
  const panningRef = useRef<{
    startX: number;
    startY: number;
    origin: PanPos;
    lastClientX: number;
    lastClientY: number;
  } | null>(null);

  useEffect(() => {
    viewRef.current = { zoom, pan };
  }, [zoom, pan]);

  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        setViewportSize({ w: el.clientWidth, h: el.clientHeight });
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [semesterId]);

  const animateDiscreteView = useCallback((nextZoom: number, nextPan: PanPos) => {
    if (smoothTimerRef.current !== null) {
      window.clearTimeout(smoothTimerRef.current);
    }
    setSmoothView(true);
    viewRef.current = { zoom: nextZoom, pan: nextPan };
    setZoom(nextZoom);
    setPan(nextPan);
    smoothTimerRef.current = window.setTimeout(() => {
      smoothTimerRef.current = null;
      setSmoothView(false);
    }, 240);
  }, []);

  useEffect(
    () => () => {
      if (smoothTimerRef.current !== null) window.clearTimeout(smoothTimerRef.current);
      if (moveRafRef.current !== null) cancelAnimationFrame(moveRafRef.current);
      if (panRafRef.current !== null) cancelAnimationFrame(panRafRef.current);
    },
    []
  );

  // Baseline snapshot for the unsaved-changes indicator.
  const baseline = useMemo(
    () =>
      JSON.stringify({
        focus: (plan?.focus ?? "").trim(),
        academic_goals: parseGoalItems(plan?.academic_goals),
        learning_goals: parseGoalItems(plan?.learning_goals),
        project_goals: parseGoalItems(plan?.project_goals),
        priorities: parseGoalItems(plan?.priorities),
      }),
    [plan]
  );

  useEffect(() => {
    setFocus(plan?.focus ?? "");
    setGoals({
      academic_goals: parseGoalItems(plan?.academic_goals),
      learning_goals: parseGoalItems(plan?.learning_goals),
      project_goals: parseGoalItems(plan?.project_goals),
      priorities: parseGoalItems(plan?.priorities),
    });
  }, [plan]);

  useEffect(() => {
    const stored = readStoredLayout(storageKey);
    const activeLayout = stored ?? DEFAULT_LAYOUT;
    setLayout(activeLayout);
    layoutRef.current = activeLayout;
    const container = containerRef.current;
    if (container && container.clientWidth > 0 && container.clientHeight > 0) {
      const fit = computeFitView({
        layout: activeLayout,
        viewportWidth: container.clientWidth,
        viewportHeight: container.clientHeight,
      });
      viewRef.current = fit;
      setZoom(fit.zoom);
      setPan(fit.pan);
    } else {
      viewRef.current = { zoom: DEFAULT_ZOOM, pan: { x: 0, y: 0 } };
      setZoom(DEFAULT_ZOOM);
      setPan({ x: 0, y: 0 });
    }
  }, [storageKey]);

  useEffect(() => {
    const current = JSON.stringify({
      focus: focus.trim(),
      academic_goals: goals.academic_goals,
      learning_goals: goals.learning_goals,
      project_goals: goals.project_goals,
      priorities: goals.priorities,
    });
    setDirty(current !== baseline);
  }, [focus, goals, baseline]);

  // Non-passive wheel zoom anchored cleanly to cursor with zero CSS transition fight.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (smoothTimerRef.current !== null) {
        window.clearTimeout(smoothTimerRef.current);
        smoothTimerRef.current = null;
      }
      setSmoothView(false);
      const rect = container.getBoundingClientRect();
      const pointerX = event.clientX - rect.left;
      const pointerY = event.clientY - rect.top;
      const { zoom: currentZoom, pan: currentPan } = viewRef.current;
      const next = computeWheelZoom({
        currentZoom,
        currentPan,
        deltaY: event.deltaY,
        pointerX,
        pointerY,
      });
      // Update ref synchronously so high-frequency trackpad bursts accumulate cleanly.
      viewRef.current = next;
      setZoom(next.zoom);
      setPan(next.pan);
    };
    container.addEventListener("wheel", onWheel, { passive: false });
    return () => container.removeEventListener("wheel", onWheel);
  }, [semesterId]);

  const prefersReducedMotion = useReducedMotion();

  const loadTelemetry = useCallback(async () => {
    if (!userId) return;
    let projectQuery = supabase.from("projects").select("name, status");
    let taskQuery = supabase.from("tasks").select("title, due_date, status");
    const sessionQuery = supabase
      .from("course_study_sessions")
      .select("duration_minutes, study_date")
      .gte("study_date", getWibMondayKey());

    if (semesterId) {
      projectQuery = projectQuery.eq("semester_id", semesterId);
      taskQuery = taskQuery.eq("semester_id", semesterId);
    }

    const [{ data: projectRows }, { data: taskRows }, { data: sessionRows }] = await Promise.all([
      projectQuery,
      taskQuery,
      sessionQuery,
    ]);

    setLiveProjects(
      ((projectRows ?? []) as Array<{ name: string; status: ProjectStatus }>).map((row) => ({
        name: row.name,
        status: row.status,
      }))
    );
    setLiveTasks(
      ((taskRows ?? []) as Array<{ title: string; due_date: string | null; status: TaskStatus }>)
        .filter((row) => row.status !== "done")
        .map((row) => ({ title: row.title, due_date: row.due_date }))
    );
    setWeeklyLoggedMinutes(
      ((sessionRows ?? []) as Array<{ duration_minutes: number }>).reduce(
        (total, row) => total + (row.duration_minutes || 0),
        0
      )
    );
  }, [supabase, userId, semesterId]);

  useEffect(() => {
    loadTelemetry();
  }, [loadTelemetry]);

  const totalSks = useMemo(
    () => courses.reduce((sum, course) => sum + (course.credits || 0), 0),
    [courses]
  );
  const activeProjectCount = useMemo(
    () => liveProjects.filter((project) => project.status === "in_progress").length,
    [liveProjects]
  );
  const weeklyTargetMinutes = useMemo(
    () =>
      courses.reduce(
        (sum, course) => sum + (course.weekly_study_target_hours ?? 2) * 60,
        0
      ),
    [courses]
  );

  function persistLayout(next: CompassLayoutV2) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota / restricted mode errors
    }
  }

  function setNodeRect(key: NodeKey, updater: (rect: NodeRect) => NodeRect) {
    setLayout((prev) => {
      const current = key === "core" ? prev.core : prev.pillars[key];
      const next = updater(current);
      if (next === current) return prev;
      if (key === "core") return { ...prev, core: next };
      return { ...prev, pillars: { ...prev.pillars, [key]: next } };
    });
  }

  function nodeRectOf(key: NodeKey): NodeRect {
    return key === "core" ? layoutRef.current.core : layoutRef.current.pillars[key];
  }

  function beginNodeInteraction(
    key: NodeKey,
    event: React.PointerEvent<HTMLElement>,
    kind: "move" | "resize"
  ) {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (kind === "move" && target.closest("input, textarea, button, a")) return;
    event.stopPropagation();
    setFocusedNode(key);
    setInteracting(true);
    if (kind === "resize") setResizingKey(key);
    (kind === "move" ? draggingRef : resizingRef).current = {
      key,
      startX: event.clientX,
      startY: event.clientY,
      origin: { ...nodeRectOf(key) },
      lastClientX: event.clientX,
      lastClientY: event.clientY,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function flushNodeMotion() {
    moveRafRef.current = null;
    const drag = draggingRef.current;
    const resize = resizingRef.current;
    if (!drag && !resize) return;
    const active = (drag ?? resize)!;
    const activeZoom = viewRef.current.zoom;
    const dx = (active.lastClientX - active.startX) / activeZoom;
    const dy = (active.lastClientY - active.startY) / activeZoom;
    const nextRect = clampNodeRect(active.key, {
      x: drag ? active.origin.x + dx : active.origin.x,
      y: drag ? active.origin.y + dy : active.origin.y,
      w: resize ? active.origin.w + dx : active.origin.w,
      h: resize ? active.origin.h + dy : active.origin.h,
    });
    setLayout((prev) => {
      const nextLayout =
        active.key === "core"
          ? { ...prev, core: nextRect }
          : { ...prev, pillars: { ...prev.pillars, [active.key]: nextRect } };
      layoutRef.current = nextLayout;
      return nextLayout;
    });
  }

  function handleNodePointerMove(event: React.PointerEvent<HTMLElement>) {
    const active = draggingRef.current ?? resizingRef.current;
    if (!active) return;
    event.stopPropagation();
    active.lastClientX = event.clientX;
    active.lastClientY = event.clientY;
    if (moveRafRef.current === null) {
      moveRafRef.current = requestAnimationFrame(flushNodeMotion);
    }
  }

  function endNodeInteraction(event: React.PointerEvent<HTMLElement>) {
    if (!draggingRef.current && !resizingRef.current) return;
    event.stopPropagation();
    if (moveRafRef.current !== null) {
      cancelAnimationFrame(moveRafRef.current);
      flushNodeMotion();
    }
    draggingRef.current = null;
    resizingRef.current = null;
    setResizingKey(null);
    setInteracting(false);
    persistLayout(layoutRef.current);
  }

  function toggleNodeSize(key: NodeKey) {
    setFocusedNode(key);
    setNodeRect(key, (rect) => toggleCardSizePreset(key, rect));
    setLayout((current) => {
      layoutRef.current = current;
      persistLayout(current);
      return current;
    });
  }

  function handleCanvasPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("[data-canvas-hud='true']")) return;
    panningRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      origin: { ...viewRef.current.pan },
      lastClientX: event.clientX,
      lastClientY: event.clientY,
    };
    setSmoothView(false);
    setInteracting(true);
    setIsPanning(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function flushCanvasPan() {
    panRafRef.current = null;
    const panning = panningRef.current;
    if (!panning) return;
    const nextPan = {
      x: panning.origin.x + (panning.lastClientX - panning.startX),
      y: panning.origin.y + (panning.lastClientY - panning.startY),
    };
    viewRef.current = { zoom: viewRef.current.zoom, pan: nextPan };
    setPan(nextPan);
  }

  function handleCanvasPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const panning = panningRef.current;
    if (!panning) return;
    panning.lastClientX = event.clientX;
    panning.lastClientY = event.clientY;
    if (panRafRef.current === null) {
      panRafRef.current = requestAnimationFrame(flushCanvasPan);
    }
  }

  function handleCanvasPointerUp() {
    if (!panningRef.current) return;
    if (panRafRef.current !== null) {
      cancelAnimationFrame(panRafRef.current);
      flushCanvasPan();
    }
    panningRef.current = null;
    setIsPanning(false);
    setInteracting(false);
  }

  function handleCanvasTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    if (event.touches.length === 2) {
      panningRef.current = null;
      setIsPanning(false);
      const t1 = event.touches[0];
      const t2 = event.touches[1];
      pinchRef.current = {
        prevDistance: Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY),
      };
      setSmoothView(false);
      setInteracting(true);
    }
  }

  function handleCanvasTouchMove(event: React.TouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 2 || !pinchRef.current || !containerRef.current) return;
    const t1 = event.touches[0];
    const t2 = event.touches[1];
    const nextDistance = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    const rect = containerRef.current.getBoundingClientRect();
    const midX = (t1.clientX + t2.clientX) / 2 - rect.left;
    const midY = (t1.clientY + t2.clientY) / 2 - rect.top;
    const { zoom: currentZoom, pan: currentPan } = viewRef.current;
    const next = computePinchZoom({
      currentZoom,
      currentPan,
      prevDistance: pinchRef.current.prevDistance,
      nextDistance,
      midX,
      midY,
    });
    pinchRef.current.prevDistance = nextDistance;
    viewRef.current = next;
    setZoom(next.zoom);
    setPan(next.pan);
  }

  function handleCanvasTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    if (event.touches.length < 2 && pinchRef.current) {
      pinchRef.current = null;
      setInteracting(false);
    }
  }

  function fitToViewport() {
    const el = containerRef.current;
    const vw = el && el.clientWidth > 0 ? el.clientWidth : viewportSize.w;
    const vh = el && el.clientHeight > 0 ? el.clientHeight : viewportSize.h;
    const fit = computeFitView({
      layout: layoutRef.current,
      viewportWidth: vw,
      viewportHeight: vh,
    });
    animateDiscreteView(fit.zoom, fit.pan);
  }

  function resetToHundred() {
    const el = containerRef.current;
    const vw = el && el.clientWidth > 0 ? el.clientWidth : viewportSize.w;
    const vh = el && el.clientHeight > 0 ? el.clientHeight : viewportSize.h;
    const panForCore = computeCenterOnNode({
      rect: layoutRef.current.core,
      viewportWidth: vw,
      viewportHeight: vh,
      zoom: DEFAULT_ZOOM,
    });
    animateDiscreteView(DEFAULT_ZOOM, panForCore);
  }

  function stepZoom(deltaSteps: number) {
    const el = containerRef.current;
    const vw = el && el.clientWidth > 0 ? el.clientWidth : viewportSize.w;
    const vh = el && el.clientHeight > 0 ? el.clientHeight : viewportSize.h;
    const next = computeCenteredStepZoom({
      currentZoom: viewRef.current.zoom,
      currentPan: viewRef.current.pan,
      deltaSteps,
      viewportWidth: vw,
      viewportHeight: vh,
    });
    animateDiscreteView(next.zoom, next.pan);
  }

  function focusNodeInView(key: NodeKey) {
    setFocusedNode(key);
    if (key !== "core") setActivePillar(key);
    const el = containerRef.current;
    const vw = el && el.clientWidth > 0 ? el.clientWidth : viewportSize.w;
    const vh = el && el.clientHeight > 0 ? el.clientHeight : viewportSize.h;
    const rect = key === "core" ? layoutRef.current.core : layoutRef.current.pillars[key];
    const nextPan = computeCenterOnNode({
      rect,
      viewportWidth: vw,
      viewportHeight: vh,
      zoom: viewRef.current.zoom,
    });
    animateDiscreteView(viewRef.current.zoom, nextPan);
  }

  function resetLayout() {
    setLayout(DEFAULT_LAYOUT);
    layoutRef.current = DEFAULT_LAYOUT;
    persistLayout(DEFAULT_LAYOUT);
    const el = containerRef.current;
    const vw = el && el.clientWidth > 0 ? el.clientWidth : viewportSize.w;
    const vh = el && el.clientHeight > 0 ? el.clientHeight : viewportSize.h;
    const fit = computeFitView({
      layout: DEFAULT_LAYOUT,
      viewportWidth: vw,
      viewportHeight: vh,
    });
    animateDiscreteView(fit.zoom, fit.pan);
  }

  function updateGoalItem(key: PillarKey, index: number, value: string) {
    setGoals((prev) => {
      const next = [...prev[key]];
      next[index] = value;
      return { ...prev, [key]: next };
    });
  }

  function addGoalItem(key: PillarKey) {
    setGoals((prev) => ({ ...prev, [key]: [...prev[key], ""] }));
  }

  function removeGoalItem(key: PillarKey, index: number) {
    setGoals((prev) => ({
      ...prev,
      [key]: prev[key].filter((_, idx) => idx !== index),
    }));
  }

  function applyDraft(draft: SemesterCompassDraft) {
    if (draft.focus) setFocus(draft.focus);
    setGoals({
      academic_goals: draft.academic_goals
        ? parseGoalItems(draft.academic_goals)
        : goals.academic_goals,
      learning_goals: draft.learning_goals
        ? parseGoalItems(draft.learning_goals)
        : goals.learning_goals,
      project_goals: draft.project_goals
        ? parseGoalItems(draft.project_goals)
        : goals.project_goals,
      priorities: draft.priorities ? parseGoalItems(draft.priorities) : goals.priorities,
    });
  }

  async function handleDraftWithAi() {
    setAiError(null);
    setDrafting(true);
    try {
      const draft = await draftSemesterCompass({
        semesterNumber,
        courses,
        projects: liveProjects.map((project) => ({
          name: project.name,
          status: project.status,
        })),
        activeTasks: liveTasks.map((task) => ({
          title: task.title,
          dueDate: task.due_date,
        })),
        program: prefs.program,
        university: prefs.university,
        lang,
        userId,
      });
      applyDraft(draft);
      toast.success(copy.canvasAiDraftToast);
    } catch (err) {
      if (err instanceof AiServiceError && err.code === "NO_API_KEY") {
        setAiError(t.ai.noKeyHint);
      } else {
        const message = err instanceof Error ? err.message : t.ai.genericError;
        setAiError(`${copy.canvasAiErrToast}: ${message}`);
      }
    } finally {
      setDrafting(false);
    }
  }

  async function handleSave() {
    if (!semesterId) {
      toast.error(t.common.selectActiveSemesterFirst);
      return;
    }
    setSaving(true);
    const payload = {
      user_id: userId,
      semester_id: semesterId,
      focus: focus.trim() || null,
      academic_goals: serializeGoalItems(goals.academic_goals) || null,
      learning_goals: serializeGoalItems(goals.learning_goals) || null,
      project_goals: serializeGoalItems(goals.project_goals) || null,
      priorities: serializeGoalItems(goals.priorities) || null,
      notes: plan?.notes ?? null,
    };

    const { error } = await supabase
      .from("semester_plans")
      .upsert(payload, { onConflict: "user_id,semester_id" });

    setSaving(false);
    if (error) {
      toast.error(`${copy.canvasSaveErrToast}: ${error.message}`);
      return;
    }
    toast.success(copy.canvasSavedToast);
    setDirty(false);
    await onSaved();
  }

  function liveBadgeFor(key: PillarKey): string | null {
    if (key === "academic_goals") {
      return courses.length > 0 ? copy.canvasLiveCourses(courses.length, totalSks) : null;
    }
    if (key === "learning_goals") {
      if (courses.length === 0) return null;
      const logged = (weeklyLoggedMinutes / 60).toFixed(1);
      const target = (weeklyTargetMinutes / 60).toFixed(1);
      return copy.canvasLiveQuota(logged, target);
    }
    if (key === "project_goals") {
      return copy.canvasLiveProjects(activeProjectCount);
    }
    return copy.canvasLiveTasks(liveTasks.length);
  }

  const coreCenter = nodeCenter(layout.core);

  const renderCoreCard = (className = "", mobile = false) => (
    <div
      className={`flex h-full min-h-0 flex-col rounded-2xl border border-blue-500/40 bg-[#0F172A] p-4 shadow-[0_12px_32px_-12px_rgba(37,99,235,0.55)] transition-colors ${
        focusedNode === "core" ? "border-blue-400/75" : ""
      } ${mobile ? "" : "cursor-grab active:cursor-grabbing"} ${className}`}
    >
      <div className="flex items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
          <Sparkles size={11} />
          {copy.coreFocusBadge(semesterNumber)}
        </span>
        <div className="flex items-center gap-1">
          {!mobile && (
            <>
              {resizingKey === "core" && (
                <span className="rounded bg-blue-950/90 px-1.5 py-0.5 font-mono text-[9px] tabular-nums text-blue-300 border border-blue-500/40">
                  {layout.core.w}×{layout.core.h}
                </span>
              )}
              <GripHorizontal size={13} className="text-slate-500" aria-hidden="true" />
              <button
                type="button"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => toggleNodeSize("core")}
                aria-label={copy.canvasToggleSizeAria}
                className="shrink-0 rounded-md border border-slate-700/80 bg-[#0B1120]/80 p-1 text-slate-400 transition hover:border-blue-500/50 hover:text-blue-300 cursor-pointer"
              >
                {layout.core.w >= 360 || layout.core.h >= 220 ? (
                  <Minimize2 size={12} />
                ) : (
                  <Maximize2 size={12} />
                )}
              </button>
            </>
          )}
        </div>
      </div>
      <label className="mt-2 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        {copy.canvasCoreFocusLabel}
      </label>
      <textarea
        value={focus}
        onChange={(event) => setFocus(event.target.value)}
        rows={mobile ? 3 : 2}
        placeholder={copy.canvasCoreFocusPlaceholder}
        className="mt-1 min-h-[78px] md:min-h-0 w-full flex-1 resize-none rounded-lg border border-slate-800 bg-[#0B1120]/80 px-2.5 py-2 text-xs sm:text-sm font-semibold leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40"
      />
      {semesterLabel && (
        <p className="mt-1 text-[11px] text-slate-400 truncate">{semesterLabel}</p>
      )}
    </div>
  );

  const renderPillarCard = (pillar: (typeof PILLARS)[number], mobile = false) => {
    const Icon = pillar.icon;
    const badge = liveBadgeFor(pillar.key);
    const highlighted = activePillar === pillar.key;
    const rect = layout.pillars[pillar.key];
    const isCollapsed = mobile && collapsedPillars[pillar.key];
    return (
      <div
        className={`flex h-full min-h-0 flex-col rounded-xl border bg-[#0B1120] p-3 shadow-xs transition-[border-color,box-shadow] duration-200 ${pillar.accent.border} ${
          highlighted ? "kh-conduit-glow border-blue-400/60" : ""
        } ${mobile ? "" : "cursor-grab active:cursor-grabbing"}`}
        onPointerEnter={mobile ? undefined : () => setActivePillar(pillar.key)}
        onPointerLeave={mobile ? undefined : () => setActivePillar(null)}
      >
        <div className="mb-1.5 flex items-center gap-2">
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${pillar.accent.iconBox}`}
          >
            <Icon size={13} />
          </span>
          <span className={`min-w-0 flex-1 truncate text-xs font-bold ${pillar.accent.text}`}>
            {copy[pillar.titleKey]}
          </span>
          {mobile ? (
            <button
              type="button"
              onClick={() =>
                setCollapsedPillars((prev) => ({ ...prev, [pillar.key]: !prev[pillar.key] }))
              }
              aria-label={copy.canvasCollapseAria}
              aria-expanded={!isCollapsed}
              className="shrink-0 rounded-md border border-slate-700/70 bg-[#070B14]/70 p-1 text-slate-400 transition hover:text-slate-200 cursor-pointer"
            >
              <ChevronDown
                size={13}
                className={`transition-transform duration-200 ${isCollapsed ? "-rotate-90" : ""}`}
              />
            </button>
          ) : (
            <div className="flex shrink-0 items-center gap-1">
              {resizingKey === pillar.key && (
                <span className="rounded bg-blue-950/90 px-1.5 py-0.5 font-mono text-[9px] tabular-nums text-blue-300 border border-blue-500/40">
                  {rect.w}×{rect.h}
                </span>
              )}
              <button
                type="button"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => toggleNodeSize(pillar.key)}
                aria-label={copy.canvasToggleSizeAria}
                className="shrink-0 rounded-md border border-slate-700/60 bg-[#070B14]/70 p-1 text-slate-400 transition hover:border-blue-500/50 hover:text-blue-300 cursor-pointer"
              >
                {rect.w >= 330 || rect.h >= 280 ? (
                  <Minimize2 size={11} />
                ) : (
                  <Maximize2 size={11} />
                )}
              </button>
            </div>
          )}
        </div>

        {badge && (
          <Link
            href={pillar.href}
            onPointerDown={(event) => event.stopPropagation()}
            className="mb-1.5 inline-flex w-fit max-w-full items-center gap-1 rounded-full border border-slate-700/80 bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold text-slate-300 transition hover:border-blue-500/50 hover:text-white"
          >
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${pillar.accent.dot}`} />
            <span className="truncate">{badge}</span>
          </Link>
        )}

        {!isCollapsed && (
          <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-0.5 [scrollbar-width:thin]">
            {goals[pillar.key].map((item, index) => (
              <div key={`${pillar.key}-${index}`} className="flex items-start gap-1.5">
                <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${pillar.accent.dot}`} />
                {mobile ? (
                  <textarea
                    rows={Math.max(1, Math.ceil((item.length || 1) / 34))}
                    value={item}
                    onChange={(event) => updateGoalItem(pillar.key, index, event.target.value)}
                    placeholder={copy.canvasItemPlaceholder}
                    className="min-w-0 flex-1 resize-none rounded border border-transparent bg-transparent px-1 py-0.5 text-xs leading-snug text-slate-200 placeholder:text-slate-500 hover:border-slate-700 focus:border-slate-600 focus:bg-[#070B14] focus:outline-none"
                  />
                ) : (
                  <input
                    value={item}
                    onChange={(event) => updateGoalItem(pillar.key, index, event.target.value)}
                    placeholder={copy.canvasItemPlaceholder}
                    className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-xs text-slate-200 placeholder:text-slate-500 hover:border-slate-700 focus:border-slate-600 focus:bg-[#070B14] focus:outline-none"
                  />
                )}
                <button
                  type="button"
                  onClick={() => removeGoalItem(pillar.key, index)}
                  aria-label={copy.canvasRemoveItemAria}
                  className="mt-0.5 shrink-0 rounded p-0.5 text-slate-400 hover:bg-rose-950/50 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addGoalItem(pillar.key)}
              className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-[11px] font-semibold text-slate-400 hover:text-blue-300 cursor-pointer"
            >
              <Plus size={11} /> {copy.canvasAddItem}
            </button>
          </div>
        )}
      </div>
    );
  };

  const resizeHandle = (key: NodeKey) => (
    <div
      role="separator"
      aria-label={copy.canvasResizeHandleAria}
      onPointerDown={(event) => beginNodeInteraction(key, event, "resize")}
      onPointerMove={handleNodePointerMove}
      onPointerUp={endNodeInteraction}
      onPointerCancel={endNodeInteraction}
      className="group/grip absolute bottom-0 right-0 z-20 flex h-5 w-5 cursor-nwse-resize touch-none items-end justify-end rounded-tl-md p-1 opacity-75 transition-opacity duration-150 hover:opacity-100 focus:outline-none"
    >
      <svg width="10" height="10" viewBox="0 0 10 10" className="text-slate-400 group-hover/grip:text-blue-300">
        <path d="M9 1L1 9M9 5L5 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </div>
  );

  const transformStyle = {
    transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
    transformOrigin: "0 0",
  } as const;

  const nodeZIndex = (key: NodeKey) => {
    if (focusedNode === key) return 30;
    if (key === "core") return 20;
    return 10;
  };

  // Minimap viewport rectangle in world coordinates.
  const minimapViewport = {
    x: -pan.x / zoom,
    y: -pan.y / zoom,
    w: viewportSize.w / zoom,
    h: viewportSize.h / zoom,
  };

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-[#0B1120] p-2.5 md:flex-row md:flex-wrap md:items-center">
        {/* Mobile row 1: Mode switcher (left) + Save status badge (right); on md+ badge sits before buttons */}
        <div className="flex items-center justify-between gap-2 md:order-2 md:ml-auto md:w-auto md:justify-end">
          <div className="md:hidden">
            <SegmentedTabs
              value={mobileMode}
              onChange={setMobileMode}
              size="sm"
              className="inline-flex gap-1"
              options={[
                { id: "touch", label: copy.canvasMobileModeTouch, icon: <Move size={12} /> },
                { id: "stack", label: copy.canvasMobileModeStack, icon: <Layers size={12} /> },
              ]}
            />
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              dirty
                ? "border border-amber-500/40 bg-amber-950/40 text-amber-300"
                : "border border-emerald-500/40 bg-emerald-950/40 text-emerald-300"
            }`}
          >
            {dirty ? copy.canvasUnsavedBadge : copy.canvasSavedBadge}
          </span>
        </div>

        {/* Mobile row 2: Zoom controls (left) + Stacked AI/Save buttons (right); unwrapped on md+ */}
        <div className="flex items-center justify-between gap-2 md:contents">
          <div
            className={`items-center gap-1 md:order-1 ${
              mobileMode === "touch" ? "flex" : "hidden md:flex"
            }`}
          >
            <button
              type="button"
              onClick={() => stepZoom(-1)}
              aria-label={copy.canvasZoomOut}
              className="rounded-lg border border-slate-800 p-1.5 text-slate-300 hover:border-slate-700 hover:text-white cursor-pointer"
            >
              <ZoomOut size={14} />
            </button>
            <button
              type="button"
              onClick={resetToHundred}
              title={copy.canvasResetZoomHint ?? copy.canvasResetLayout}
              className="min-w-9 rounded-lg border border-transparent px-0.5 py-0.5 text-center font-mono text-[11px] tabular-nums text-slate-400 transition hover:border-slate-700 hover:text-white cursor-pointer"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => stepZoom(1)}
              aria-label={copy.canvasZoomIn}
              className="rounded-lg border border-slate-800 p-1.5 text-slate-300 hover:border-slate-700 hover:text-white cursor-pointer"
            >
              <ZoomIn size={14} />
            </button>
            <button
              type="button"
              onClick={fitToViewport}
              aria-label={copy.canvasFitView}
              className="ml-0.5 inline-flex items-center gap-1 rounded-lg border border-slate-800 px-1.5 py-1.5 text-[11px] font-medium text-slate-300 hover:border-slate-700 hover:text-white cursor-pointer sm:px-2"
            >
              <Maximize2 size={13} /> <span className="hidden sm:inline">{copy.canvasFitView}</span>
            </button>
            <button
              type="button"
              onClick={resetLayout}
              aria-label={copy.canvasResetLayout}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 px-1.5 py-1.5 text-[11px] font-medium text-slate-300 hover:border-slate-700 hover:text-white cursor-pointer sm:px-2"
            >
              <RefreshCw size={13} /> <span className="hidden sm:inline">{copy.canvasResetLayout}</span>
            </button>
          </div>

          <div className="ml-auto flex w-[148px] shrink-0 flex-col gap-1.5 md:order-3 md:ml-0 md:w-auto md:flex-row md:items-center">
            <Button
              variant="secondary"
              onClick={handleDraftWithAi}
              disabled={drafting || !semesterId}
              className="w-full justify-center !px-2.5 !py-1.5 !text-[11px] md:w-auto md:!px-3 md:!text-xs"
            >
              {drafting ? (
                <Loader2 size={13} className="animate-spin shrink-0" />
              ) : (
                <Sparkles size={13} className="text-violet-400 shrink-0" />
              )}
              <span className="truncate">{drafting ? copy.canvasDraftingBtn : copy.canvasDraftAiBtn}</span>
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving || !semesterId}
              className="w-full justify-center !px-2.5 !py-1.5 !text-[11px] md:w-auto md:!px-3 md:!text-xs"
            >
              {saving ? (
                <Loader2 size={13} className="animate-spin shrink-0" />
              ) : (
                <Save size={13} className="shrink-0" />
              )}
              <span className="truncate">{copy.canvasSaveBtn}</span>
            </Button>
          </div>
        </div>
      </div>

      {aiError && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/25 p-2.5 text-xs text-rose-200">
          <span className="min-w-0 flex-1 break-words">{aiError}</span>
          <Link href="/settings" className="font-semibold text-blue-300 hover:underline">
            {t.ai.goToSettings}
          </Link>
        </div>
      )}

      {!semesterId ? (
        <p className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-3 text-xs text-amber-200">
          {copy.canvasNoSemesterHint}
        </p>
      ) : (
        <>
          {/* Interactive spatial canvas (Desktop always; Mobile when Touch Canvas active) */}
          <div
            ref={containerRef}
            onDoubleClick={(event) => {
              const target = event.target as HTMLElement;
              if (target.closest("[data-canvas-node='true'], [data-canvas-hud='true']")) return;
              fitToViewport();
            }}
            onTouchStart={handleCanvasTouchStart}
            onTouchMove={handleCanvasTouchMove}
            onTouchEnd={handleCanvasTouchEnd}
            onTouchCancel={handleCanvasTouchEnd}
            className={`relative h-[390px] touch-none overflow-hidden rounded-2xl border border-slate-800 bg-[#070B14] select-none md:h-[520px] ${
              mobileMode === "touch" ? "block" : "hidden md:block"
            } ${isPanning ? "cursor-grabbing" : "cursor-grab"}`}
            style={{
              backgroundImage:
                "radial-gradient(circle, rgba(148,163,184,0.16) 1px, transparent 1px)",
              backgroundSize: `${22 * zoom}px ${22 * zoom}px`,
              backgroundPosition: `${pan.x}px ${pan.y}px`,
            }}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
          >
            <div
              className={`absolute inset-0 ${
                smoothView && !interacting
                  ? "transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  : ""
              }`}
              style={transformStyle}
            >
              <div className="relative">
                {/* Full-world SVG conduit layer so wide positions never clip */}
                <svg
                  className="absolute pointer-events-none"
                  style={{
                    left: WORLD_MIN_X,
                    top: WORLD_MIN_Y,
                    width: WORLD_WIDTH,
                    height: WORLD_HEIGHT,
                  }}
                  viewBox={`${WORLD_MIN_X} ${WORLD_MIN_Y} ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
                  fill="none"
                  aria-hidden="true"
                >
                  {PILLARS.map((pillar) => {
                    const target = nodeCenter(layout.pillars[pillar.key]);
                    const d = bezierPath(coreCenter, target);
                    const active = activePillar === pillar.key;
                    const dimmed = activePillar !== null && !active;
                    return (
                      <g key={pillar.key}>
                        <path
                          d={d}
                          stroke={pillar.accent.stroke}
                          strokeWidth={active ? 3.2 : 2}
                          strokeDasharray="5 4"
                          strokeLinecap="round"
                          className="kh-conduit-track"
                          style={{
                            opacity: dimmed ? 0.25 : 0.85,
                            transition: "opacity 180ms ease, stroke-width 180ms ease",
                          }}
                        />
                        <path
                          d={d}
                          stroke="#e2f2ff"
                          strokeWidth={active ? 1.8 : 1.1}
                          strokeDasharray="6 6"
                          strokeLinecap="round"
                          pointerEvents="none"
                          className={`kh-flow-dash ${active ? "kh-flow-fast" : ""}`}
                          style={{ opacity: dimmed ? 0.25 : 0.7 }}
                        />
                        {!prefersReducedMotion && !interacting && (
                          <circle r="3" fill={pillar.accent.stroke} opacity={dimmed ? 0.25 : 0.95}>
                            <animateMotion dur={active ? "1.6s" : "2.8s"} repeatCount="indefinite" path={d} />
                          </circle>
                        )}
                        <circle
                          cx={coreCenter.x}
                          cy={coreCenter.y}
                          r={active ? 5.5 : 4}
                          fill="#6366f1"
                          pointerEvents="none"
                        />
                        <circle
                          cx={target.x}
                          cy={target.y}
                          r={active ? 5 : 3.5}
                          fill={pillar.accent.stroke}
                          pointerEvents="none"
                        />
                        <path
                          d={d}
                          stroke="transparent"
                          strokeWidth={16}
                          fill="none"
                          style={{ pointerEvents: "stroke", cursor: "pointer" }}
                          onPointerEnter={() => setActivePillar(pillar.key)}
                          onPointerLeave={() => setActivePillar(null)}
                          onClick={(event) => {
                            event.stopPropagation();
                            focusNodeInView(pillar.key);
                          }}
                        />
                      </g>
                    );
                  })}
                </svg>

                {/* Core focus node (GPU translate3d positioning) */}
                <div
                  data-canvas-node="true"
                  className="group/node absolute left-0 top-0 touch-none select-none will-change-transform"
                  style={{
                    transform: `translate3d(${layout.core.x}px, ${layout.core.y}px, 0)`,
                    width: layout.core.w,
                    height: layout.core.h,
                    zIndex: nodeZIndex("core"),
                  }}
                  onPointerDown={(event) => beginNodeInteraction("core", event, "move")}
                  onPointerMove={handleNodePointerMove}
                  onPointerUp={endNodeInteraction}
                  onPointerCancel={endNodeInteraction}
                >
                  {renderCoreCard()}
                  {resizeHandle("core")}
                </div>

                {PILLARS.map((pillar) => {
                  const rect = layout.pillars[pillar.key];
                  const highlighted = activePillar === pillar.key;
                  const dimmed = activePillar !== null && !highlighted;
                  return (
                    <div
                      key={pillar.key}
                      data-canvas-node="true"
                      className="group/node absolute left-0 top-0 touch-none select-none will-change-transform"
                      style={{
                        transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
                        width: rect.w,
                        height: rect.h,
                        zIndex: nodeZIndex(pillar.key),
                      }}
                      onPointerDown={(event) => beginNodeInteraction(pillar.key, event, "move")}
                      onPointerMove={handleNodePointerMove}
                      onPointerUp={endNodeInteraction}
                      onPointerCancel={endNodeInteraction}
                    >
                      <div
                        className={`h-full rounded-xl transition-[opacity,filter] duration-200 ${
                          dimmed ? "opacity-60" : ""
                        } ${highlighted ? "drop-shadow-[0_0_18px_rgba(59,130,246,0.35)]" : ""}`}
                      >
                        {renderPillarCard(pillar)}
                      </div>
                      {resizeHandle(pillar.key)}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Interactive Telemetry Minimap HUD */}
            <div
              data-canvas-hud="true"
              className="absolute bottom-3 right-3 z-40 rounded-xl border border-slate-800/90 bg-[#0B1120]/90 p-1.5 shadow-lg backdrop-blur-xs"
            >
              <svg
                width={136}
                height={88}
                viewBox={`${WORLD_MIN_X} ${WORLD_MIN_Y} ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
                className="block rounded-lg bg-[#070B14]/80"
                aria-label="Compass Minimap"
              >
                <rect
                  x={minimapViewport.x}
                  y={minimapViewport.y}
                  width={minimapViewport.w}
                  height={minimapViewport.h}
                  fill="rgba(59,130,246,0.08)"
                  stroke="rgba(56,189,248,0.55)"
                  strokeWidth={14}
                  rx={16}
                />
                <rect
                  x={layout.core.x}
                  y={layout.core.y}
                  width={layout.core.w}
                  height={layout.core.h}
                  rx={20}
                  fill="#6366f1"
                  opacity={focusedNode === "core" ? 1 : 0.78}
                  className="cursor-pointer"
                  onClick={() => focusNodeInView("core")}
                />
                {PILLARS.map((pillar) => {
                  const r = layout.pillars[pillar.key];
                  return (
                    <rect
                      key={`mini-${pillar.key}`}
                      x={r.x}
                      y={r.y}
                      width={r.w}
                      height={r.h}
                      rx={18}
                      fill={pillar.accent.stroke}
                      opacity={activePillar === pillar.key || focusedNode === pillar.key ? 1 : 0.75}
                      className="cursor-pointer"
                      onPointerEnter={() => setActivePillar(pillar.key)}
                      onPointerLeave={() => setActivePillar(null)}
                      onClick={() => focusNodeInView(pillar.key)}
                    />
                  );
                })}
              </svg>
            </div>

            <p className="pointer-events-none absolute bottom-2.5 left-3 right-36 truncate text-[10px] text-slate-400">
              <span className="md:hidden">{copy.canvasTouchHint}</span>
              <span className="hidden md:inline">{copy.canvasDragHint}</span>
            </p>
          </div>

          {/* Mobile Touch Canvas Quick-Jump Node Chips */}
          {mobileMode === "touch" && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar md:hidden">
              <button
                type="button"
                onClick={() => focusNodeInView("core")}
                className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 cursor-pointer ${
                  focusedNode === "core"
                    ? "border-blue-400 bg-blue-950/60 text-white"
                    : "border-slate-800 bg-[#0B1120] text-slate-300"
                }`}
              >
                <Sparkles size={11} className="text-indigo-400" />
                {copy.canvasQuickJumpCore}
              </button>
              {PILLARS.map((pillar) => {
                const active = focusedNode === pillar.key || activePillar === pillar.key;
                return (
                  <button
                    key={`jump-${pillar.key}`}
                    type="button"
                    onClick={() => focusNodeInView(pillar.key)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 cursor-pointer ${
                      active
                        ? "border-blue-400 bg-blue-950/60 text-white"
                        : "border-slate-800 bg-[#0B1120] text-slate-300"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${pillar.accent.dot}`} />
                    {copy[pillar.titleKey]}
                  </button>
                );
              })}
            </div>
          )}

          {/* Mobile Stack View (auto-expanding wrapping cards when user toggles "Kartu") */}
          {mobileMode === "stack" && (
            <div className="space-y-3 md:hidden">
              {renderCoreCard("", true)}
              <div className="relative space-y-3 pl-4 before:absolute before:left-1 before:top-1 before:bottom-1 before:w-0.5 before:bg-blue-500/25">
                {PILLARS.map((pillar) => (
                  <div key={pillar.key} className="relative">
                    <span
                      className={`absolute -left-[13px] top-5 h-2.5 w-2.5 rounded-full border-2 border-[#070B14] ${pillar.accent.dot}`}
                    />
                    <div className="min-h-[72px]">{renderPillarCard(pillar, true)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {semesterId && (
        <p className="text-[10px] text-slate-400">{copy.canvasEditHint}</p>
      )}
    </div>
  );
}
