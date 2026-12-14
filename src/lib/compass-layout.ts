/**
 * Pure layout / zoom / resize / viewport math for the Kompas Semester spatial canvas.
 * No DOM, no browser APIs — unit-testable with node:test.
 */

export type PillarKey =
  | "academic_goals"
  | "learning_goals"
  | "project_goals"
  | "priorities";

export interface NodeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PanPos {
  x: number;
  y: number;
}

export interface CompassLayoutV2 {
  core: NodeRect;
  pillars: Record<PillarKey, NodeRect>;
}

/** Reference frame for DEFAULT_LAYOUT and legacy snapshots. */
export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 620;

/** Expanded virtual workspace so resized/spread cards never hit a tight cage. */
export const WORLD_MIN_X = -480;
export const WORLD_MAX_X = 1440;
export const WORLD_MIN_Y = -320;
export const WORLD_MAX_Y = 940;
export const WORLD_WIDTH = WORLD_MAX_X - WORLD_MIN_X;
export const WORLD_HEIGHT = WORLD_MAX_Y - WORLD_MIN_Y;

export const MIN_ZOOM = 0.4;
export const MAX_ZOOM = 2.0;
export const DEFAULT_ZOOM = 1;

export const ZOOM_STEP = 0.15;

export const CORE_SIZE = { w: 280, h: 132 };
export const PILLAR_SIZE = { w: 244, h: 188 };

/** Size bounds per node kind: core is smaller; pillars can grow taller. */
export const CORE_BOUNDS = { minW: 240, maxW: 440, minH: 126, maxH: 280 };
export const PILLAR_BOUNDS = { minW: 210, maxW: 440, minH: 160, maxH: 380 };

export const DEFAULT_LAYOUT: CompassLayoutV2 = {
  core: {
    x: CANVAS_WIDTH / 2 - CORE_SIZE.w / 2,
    y: CANVAS_HEIGHT / 2 - CORE_SIZE.h / 2 - 16,
    w: CORE_SIZE.w,
    h: CORE_SIZE.h,
  },
  pillars: {
    academic_goals: { x: 68, y: 40, w: PILLAR_SIZE.w, h: PILLAR_SIZE.h },
    learning_goals: {
      x: CANVAS_WIDTH - PILLAR_SIZE.w - 68,
      y: 40,
      w: PILLAR_SIZE.w,
      h: PILLAR_SIZE.h,
    },
    project_goals: {
      x: 68,
      y: CANVAS_HEIGHT - PILLAR_SIZE.h - 40,
      w: PILLAR_SIZE.w,
      h: PILLAR_SIZE.h,
    },
    priorities: {
      x: CANVAS_WIDTH - PILLAR_SIZE.w - 68,
      y: CANVAS_HEIGHT - PILLAR_SIZE.h - 40,
      w: PILLAR_SIZE.w,
      h: PILLAR_SIZE.h,
    },
  },
};

/**
 * Clamp zoom with 4-decimal precision so micro trackpad deltas accumulate
 * smoothly instead of getting rounded back to the same integer percentage.
 */
export function clampZoom(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_ZOOM;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(value.toFixed(4))));
}

/** Clamp a dragged point so the node stays inside the expanded virtual world. */
function clampPoint(x: number, y: number, size: { w: number; h: number }) {
  return {
    x: Math.max(WORLD_MIN_X, Math.min(WORLD_MAX_X - size.w, Math.round(x))),
    y: Math.max(WORLD_MIN_Y, Math.min(WORLD_MAX_Y - size.h, Math.round(y))),
  };
}

/** Clamp a node rect (position + size) inside the virtual world and size bounds. */
export function clampNodeRect(
  key: "core" | PillarKey,
  rect: NodeRect
): NodeRect {
  const bounds = key === "core" ? CORE_BOUNDS : PILLAR_BOUNDS;
  const w = Math.min(
    bounds.maxW,
    Math.max(bounds.minW, Math.round(rect.w || (key === "core" ? CORE_SIZE.w : PILLAR_SIZE.w)))
  );
  const h = Math.min(
    bounds.maxH,
    Math.max(bounds.minH, Math.round(rect.h || (key === "core" ? CORE_SIZE.h : PILLAR_SIZE.h)))
  );
  const point = clampPoint(rect.x, rect.y, { w, h });
  return { x: point.x, y: point.y, w, h };
}

export function isNodeRect(value: unknown): value is NodeRect {
  if (!value || typeof value !== "object") return false;
  const rect = value as { x?: unknown; y?: unknown; w?: unknown; h?: unknown };
  return (
    typeof rect.x === "number" &&
    typeof rect.y === "number" &&
    typeof rect.w === "number" &&
    typeof rect.h === "number"
  );
}

function readNodeRect(
  key: "core" | PillarKey,
  raw: unknown,
  fallback: NodeRect,
  legacyPos: { x: number; y: number } | null
): NodeRect {
  if (legacyPos && !isNodeRect(raw)) {
    return clampNodeRect(key, {
      x: legacyPos.x,
      y: legacyPos.y,
      w: fallback.w,
      h: fallback.h,
    });
  }
  if (!isNodeRect(raw)) return { ...fallback };
  return clampNodeRect(key, raw);
}

function readLegacyPos(value: unknown): { x: number; y: number } | null {
  if (!value || typeof value !== "object") return null;
  const pos = value as { x?: unknown; y?: unknown };
  if (typeof pos.x === "number" && typeof pos.y === "number") {
    return { x: pos.x, y: pos.y };
  }
  return null;
}

/**
 * Backward-compatible snapshot reader:
 * - v2 snapshot `{ core: {x,y,w,h}, pillars: { key: {x,y,w,h} } }` -> kept (clamped).
 * - Stage 1A snapshot `{ core: {x,y}, pillars: { key: {x,y} } }` -> positions kept,
 *   default CORE_SIZE / PILLAR_SIZE dimensions applied so nothing is lost.
 * - Missing/corrupt keys fall back to DEFAULT_LAYOUT entries.
 */
export function readLayoutSnapshot(raw: unknown): CompassLayoutV2 {
  if (!raw || typeof raw !== "object") return structuredCloneSafe(DEFAULT_LAYOUT);
  const input = raw as {
    core?: unknown;
    pillars?: Partial<Record<PillarKey, unknown>>;
  };

  const legacyCore = readLegacyPos(input.core);
  const core =
    legacyCore && !isNodeRect(input.core)
      ? clampNodeRect("core", { x: legacyCore.x, y: legacyCore.y, w: CORE_SIZE.w, h: CORE_SIZE.h })
      : readNodeRect("core", input.core, DEFAULT_LAYOUT.core, null);

  const pillarKeys: PillarKey[] = [
    "academic_goals",
    "learning_goals",
    "project_goals",
    "priorities",
  ];
  const pillars = {} as Record<PillarKey, NodeRect>;
  for (const key of pillarKeys) {
    const rawPillar = input.pillars?.[key];
    const fallback = DEFAULT_LAYOUT.pillars[key];
    const legacyPos = readLegacyPos(rawPillar);
    pillars[key] = readNodeRect(key, rawPillar, fallback, legacyPos);
  }

  return { core, pillars };
}

function structuredCloneSafe(layout: CompassLayoutV2): CompassLayoutV2 {
  return {
    core: { ...layout.core },
    pillars: {
      academic_goals: { ...layout.pillars.academic_goals },
      learning_goals: { ...layout.pillars.learning_goals },
      project_goals: { ...layout.pillars.project_goals },
      priorities: { ...layout.pillars.priorities },
    },
  };
}

export interface WheelZoomInput {
  currentZoom: number;
  currentPan: PanPos;
  deltaY: number;
  pointerX: number;
  pointerY: number;
}

/**
 * Cursor-anchored exponential zoom: feels uniformly smooth on both mouse
 * notches and high-frequency trackpad gestures while keeping the point under
 * the cursor fixed on screen.
 */
export function computeWheelZoom(input: WheelZoomInput): {
  zoom: number;
  pan: PanPos;
} {
  const clampedDelta = Math.max(-240, Math.min(240, input.deltaY));
  const factor = Math.exp(-clampedDelta * 0.0018);
  const zoom = clampZoom(input.currentZoom * factor);
  const scale = zoom / input.currentZoom;
  const pan = {
    x: input.pointerX - scale * (input.pointerX - input.currentPan.x),
    y: input.pointerY - scale * (input.pointerY - input.currentPan.y),
  };
  return { zoom, pan };
}

/**
 * Two-finger pinch zoom anchored to the pinch midpoint on touch devices.
 */
export function computePinchZoom(input: {
  currentZoom: number;
  currentPan: PanPos;
  prevDistance: number;
  nextDistance: number;
  midX: number;
  midY: number;
}): { zoom: number; pan: PanPos } {
  if (input.prevDistance <= 0 || input.nextDistance <= 0) {
    return { zoom: input.currentZoom, pan: input.currentPan };
  }
  const zoom = clampZoom(input.currentZoom * (input.nextDistance / input.prevDistance));
  const scale = zoom / input.currentZoom;
  return {
    zoom,
    pan: {
      x: input.midX - scale * (input.midX - input.currentPan.x),
      y: input.midY - scale * (input.midY - input.currentPan.y),
    },
  };
}

/**
 * Step zoom centered on the visible viewport center (for toolbar +/- buttons).
 */
export function computeCenteredStepZoom(input: {
  currentZoom: number;
  currentPan: PanPos;
  deltaSteps: number;
  viewportWidth: number;
  viewportHeight: number;
}): { zoom: number; pan: PanPos } {
  const zoom = clampZoom(input.currentZoom + input.deltaSteps * ZOOM_STEP);
  const scale = zoom / input.currentZoom;
  const cx = input.viewportWidth / 2;
  const cy = input.viewportHeight / 2;
  return {
    zoom,
    pan: {
      x: cx - scale * (cx - input.currentPan.x),
      y: cy - scale * (cy - input.currentPan.y),
    },
  };
}

/**
 * Compute zoom + pan so all 5 cards fit cleanly centered inside the viewport.
 */
export function computeFitView(input: {
  layout: CompassLayoutV2;
  viewportWidth: number;
  viewportHeight: number;
  padding?: number;
}): { zoom: number; pan: PanPos } {
  const padding = input.padding ?? 40;
  const rects = [
    input.layout.core,
    input.layout.pillars.academic_goals,
    input.layout.pillars.learning_goals,
    input.layout.pillars.project_goals,
    input.layout.pillars.priorities,
  ];
  const minX = Math.min(...rects.map((r) => r.x));
  const minY = Math.min(...rects.map((r) => r.y));
  const maxX = Math.max(...rects.map((r) => r.x + r.w));
  const maxY = Math.max(...rects.map((r) => r.y + r.h));

  const boxW = Math.max(1, maxX - minX);
  const boxH = Math.max(1, maxY - minY);
  const availW = Math.max(120, input.viewportWidth - padding * 2);
  const availH = Math.max(120, input.viewportHeight - padding * 2);

  const zoom = clampZoom(Math.min(availW / boxW, availH / boxH, 1.1));
  const boxCenterX = minX + boxW / 2;
  const boxCenterY = minY + boxH / 2;

  return {
    zoom,
    pan: {
      x: input.viewportWidth / 2 - boxCenterX * zoom,
      y: input.viewportHeight / 2 - boxCenterY * zoom,
    },
  };
}

/** Compute pan needed to center a specific node in the viewport at the active zoom. */
export function computeCenterOnNode(input: {
  rect: NodeRect;
  viewportWidth: number;
  viewportHeight: number;
  zoom: number;
}): PanPos {
  const center = nodeCenter(input.rect);
  return {
    x: input.viewportWidth / 2 - center.x * input.zoom,
    y: input.viewportHeight / 2 - center.y * input.zoom,
  };
}

/**
 * Toggle a node between its standard and expanded preset sizes, keeping the
 * node center stable and clamping back inside the canvas.
 */
export function toggleCardSizePreset(
  key: "core" | PillarKey,
  currentRect: NodeRect
): NodeRect {
  const bounds = key === "core" ? CORE_BOUNDS : PILLAR_BOUNDS;
  const isExpanded =
    currentRect.w >= (bounds.minW + bounds.maxW) / 2 ||
    currentRect.h >= (bounds.minH + bounds.maxH) / 2;
  const target = isExpanded
    ? { w: key === "core" ? CORE_SIZE.w : PILLAR_SIZE.w, h: key === "core" ? CORE_SIZE.h : PILLAR_SIZE.h }
    : { w: bounds.maxW, h: bounds.maxH };
  const centerX = currentRect.x + currentRect.w / 2;
  const centerY = currentRect.y + currentRect.h / 2;
  return clampNodeRect(key, {
    x: Math.round(centerX - target.w / 2),
    y: Math.round(centerY - target.h / 2),
    w: target.w,
    h: target.h,
  });
}

/** Screen (viewport) point -> canvas-space point for the given view transform. */
export function screenToCanvas(
  pointerX: number,
  pointerY: number,
  zoom: number,
  pan: PanPos
): { x: number; y: number } {
  return {
    x: (pointerX - pan.x) / zoom,
    y: (pointerY - pan.y) / zoom,
  };
}

/** Live Bezier control path from a source center to a target center. */
export function bezierPath(
  from: { x: number; y: number },
  to: { x: number; y: number }
): string {
  const midY = (from.y + to.y) / 2;
  return `M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}`;
}

/** Node center helper used by the SVG connector anchors. */
export function nodeCenter(rect: NodeRect): { x: number; y: number } {
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}
