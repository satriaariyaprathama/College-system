import test from "node:test";
import assert from "node:assert/strict";

import {
  CORE_BOUNDS,
  CORE_SIZE,
  DEFAULT_LAYOUT,
  DEFAULT_ZOOM,
  MAX_ZOOM,
  MIN_ZOOM,
  PILLAR_BOUNDS,
  PILLAR_SIZE,
  WORLD_MAX_X,
  WORLD_MAX_Y,
  WORLD_MIN_X,
  WORLD_MIN_Y,
  bezierPath,
  clampNodeRect,
  clampZoom,
  computeCenterOnNode,
  computeCenteredStepZoom,
  computeFitView,
  computePinchZoom,
  computeWheelZoom,
  nodeCenter,
  readLayoutSnapshot,
  screenToCanvas,
  toggleCardSizePreset,
} from "../src/lib/compass-layout.ts";
import type { CompassLayoutV2, NodeRect } from "../src/lib/compass-layout.ts";

test("clampZoom keeps zoom within 0.4..2.0 with micro-precision", () => {
  assert.equal(clampZoom(0.2), MIN_ZOOM);
  assert.equal(clampZoom(2.5), MAX_ZOOM);
  assert.equal(clampZoom(1.23456), 1.2346);
  assert.equal(clampZoom(1), DEFAULT_ZOOM);
  assert.equal(clampZoom(Number.NaN), DEFAULT_ZOOM);
});

test("clampNodeRect allows expanded world space and clamps extreme bounds", () => {
  const rect = clampNodeRect("project_goals", {
    x: WORLD_MAX_X + 500,
    y: WORLD_MIN_Y - 500,
    w: 900,
    h: 30,
  });
  assert.equal(rect.w, PILLAR_BOUNDS.maxW);
  assert.equal(rect.h, PILLAR_BOUNDS.minH);
  assert.equal(rect.x, WORLD_MAX_X - rect.w);
  assert.equal(rect.y, WORLD_MIN_Y);
});

test("clampNodeRect enforces separate core size bounds", () => {
  const small = clampNodeRect("core", { x: 10, y: 10, w: 60, h: 60 });
  assert.equal(small.w, CORE_BOUNDS.minW);
  assert.equal(small.h, CORE_BOUNDS.minH);
  const big = clampNodeRect("core", { x: 0, y: 0, w: 800, h: 400 });
  assert.equal(big.w, CORE_BOUNDS.maxW);
  assert.equal(big.h, CORE_BOUNDS.maxH);
});

test("readLayoutSnapshot migrates legacy Stage 1A position-only snapshots", () => {
  const legacy = {
    core: { x: 340, y: 228 },
    pillars: {
      academic_goals: { x: 40, y: 24 },
      learning_goals: { x: 700, y: 24 },
      project_goals: { x: 40, y: 392 },
      priorities: { x: 700, y: 392 },
    },
  };
  const layout = readLayoutSnapshot(legacy);
  assert.deepEqual(
    { x: layout.core.x, y: layout.core.y },
    { x: 340, y: 228 }
  );
  assert.equal(layout.core.w, CORE_SIZE.w);
  assert.equal(layout.core.h, CORE_SIZE.h);
  assert.equal(layout.pillars.academic_goals.w, PILLAR_SIZE.w);
  assert.equal(layout.pillars.academic_goals.h, PILLAR_SIZE.h);
  assert.equal(layout.pillars.academic_goals.x, 40);
  assert.equal(layout.pillars.priorities.y, 392);
});

test("readLayoutSnapshot keeps v2 sizes and clamps out-of-range rects", () => {
  const v2 = {
    core: { x: 120, y: 80, w: 320, h: 180 },
    pillars: {
      academic_goals: { x: -9999, y: 9999, w: 260, h: 300 },
      learning_goals: { x: 600, y: 100, w: 280, h: 220 },
      project_goals: { x: 80, y: 300, w: 300, h: 240 },
      priorities: { x: 620, y: 260, w: 240, h: 190 },
    },
  };
  const layout = readLayoutSnapshot(v2);
  assert.equal(layout.core.w, 320);
  assert.equal(layout.core.h, 180);
  assert.equal(layout.pillars.academic_goals.x, WORLD_MIN_X);
  assert.equal(
    layout.pillars.academic_goals.y,
    WORLD_MAX_Y - layout.pillars.academic_goals.h
  );
  assert.equal(layout.pillars.learning_goals.w, 280);
});

test("readLayoutSnapshot falls back to defaults for corrupt snapshots", () => {
  const layout = readLayoutSnapshot(undefined);
  assert.deepEqual(layout, DEFAULT_LAYOUT);
  const layout2 = readLayoutSnapshot({ core: { x: "bad" } });
  assert.deepEqual(layout2.core, DEFAULT_LAYOUT.core);
  assert.deepEqual(layout2.pillars.academic_goals, DEFAULT_LAYOUT.pillars.academic_goals);
});

test("computeWheelZoom keeps the canvas point under the cursor fixed even for small deltas", () => {
  const start = { zoom: 1, pan: { x: 0, y: 0 } };
  const pointer = { x: 400, y: 260 };
  const { zoom, pan } = computeWheelZoom({
    currentZoom: start.zoom,
    currentPan: start.pan,
    deltaY: -4,
    pointerX: pointer.x,
    pointerY: pointer.y,
  });
  assert.ok(zoom > start.zoom, "micro trackpad wheel delta must still zoom smoothly");
  const before = screenToCanvas(pointer.x, pointer.y, start.zoom, start.pan);
  const after = screenToCanvas(pointer.x, pointer.y, zoom, pan);
  assert.ok(Math.abs(before.x - after.x) < 1e-6);
  assert.ok(Math.abs(before.y - after.y) < 1e-6);
});

test("computeWheelZoom clamps cleanly at zoom limits", () => {
  const { zoom, pan } = computeWheelZoom({
    currentZoom: MIN_ZOOM + 0.01,
    currentPan: { x: 0, y: 0 },
    deltaY: 9999,
    pointerX: 300,
    pointerY: 200,
  });
  assert.equal(zoom, MIN_ZOOM);
  assert.ok(Number.isFinite(pan.x) && Number.isFinite(pan.y));
});

test("computeCenteredStepZoom zooms around viewport center", () => {
  const { zoom, pan } = computeCenteredStepZoom({
    currentZoom: 1,
    currentPan: { x: 0, y: 0 },
    deltaSteps: 1,
    viewportWidth: 960,
    viewportHeight: 520,
  });
  assert.equal(zoom, 1.15);
  const before = screenToCanvas(480, 260, 1, { x: 0, y: 0 });
  const after = screenToCanvas(480, 260, zoom, pan);
  assert.ok(Math.abs(before.x - after.x) < 1e-6);
  assert.ok(Math.abs(before.y - after.y) < 1e-6);
});

test("computeFitView frames spread-out nodes inside viewport", () => {
  const spread: CompassLayoutV2 = {
    core: { x: 340, y: 244, w: 280, h: 132 },
    pillars: {
      academic_goals: { x: -300, y: -200, w: 320, h: 240 },
      learning_goals: { x: 1000, y: -200, w: 320, h: 240 },
      project_goals: { x: -300, y: 600, w: 320, h: 240 },
      priorities: { x: 1000, y: 600, w: 320, h: 240 },
    },
  };
  const fit = computeFitView({
    layout: spread,
    viewportWidth: 920,
    viewportHeight: 520,
  });
  assert.ok(fit.zoom >= MIN_ZOOM && fit.zoom < 1);
  // Top-left card corner maps inside visible padded area
  assert.ok(-300 * fit.zoom + fit.pan.x >= 20);
  assert.ok(-200 * fit.zoom + fit.pan.y >= 20);
});

test("computeCenterOnNode centers target node in viewport", () => {
  const pan = computeCenterOnNode({
    rect: DEFAULT_LAYOUT.pillars.academic_goals,
    viewportWidth: 900,
    viewportHeight: 520,
    zoom: 1,
  });
  const c = nodeCenter(DEFAULT_LAYOUT.pillars.academic_goals);
  assert.equal(c.x + pan.x, 450);
  assert.equal(c.y + pan.y, 260);
});

test("toggleCardSizePreset switches compact<->expanded keeping center stable inside world", () => {
  const compact: NodeRect = { x: 100, y: 100, w: PILLAR_SIZE.w, h: PILLAR_SIZE.h };
  const expanded = toggleCardSizePreset("academic_goals", compact);
  assert.equal(expanded.w, PILLAR_BOUNDS.maxW);
  assert.equal(expanded.h, PILLAR_BOUNDS.maxH);
  assert.ok(
    Math.abs(
      expanded.x + expanded.w / 2 - (compact.x + compact.w / 2)
    ) <= 1
  );
  const back = toggleCardSizePreset("academic_goals", expanded);
  assert.equal(back.w, PILLAR_SIZE.w);
  assert.equal(back.h, PILLAR_SIZE.h);
});

test("bezierPath + nodeCenter derive connectors from live card centers", () => {
  const core: NodeRect = { x: 340, y: 244, w: 280, h: 132 };
  const pillar: NodeRect = { x: 40, y: 40, w: 244, h: 188 };
  const path = bezierPath(nodeCenter(core), nodeCenter(pillar));
  assert.match(path, /^M 480 310 C 480 \d+, 162 \d+, 162 134$/);
  const layout: CompassLayoutV2 = readLayoutSnapshot(null);
  const center = nodeCenter(layout.pillars.learning_goals);
  assert.equal(center.x, DEFAULT_LAYOUT.pillars.learning_goals.x + PILLAR_SIZE.w / 2);
});

test("computePinchZoom scales zoom around midpoint and ignores invalid distances", () => {
  const pinched = computePinchZoom({
    currentZoom: 0.8,
    currentPan: { x: 20, y: 10 },
    prevDistance: 100,
    nextDistance: 150,
    midX: 180,
    midY: 200,
  });
  assert.equal(pinched.zoom, 1.2);
  const before = screenToCanvas(180, 200, 0.8, { x: 20, y: 10 });
  const after = screenToCanvas(180, 200, pinched.zoom, pinched.pan);
  assert.ok(Math.abs(before.x - after.x) < 1e-6);
  assert.ok(Math.abs(before.y - after.y) < 1e-6);

  const ignored = computePinchZoom({
    currentZoom: 0.8,
    currentPan: { x: 20, y: 10 },
    prevDistance: 0,
    nextDistance: 150,
    midX: 180,
    midY: 200,
  });
  assert.equal(ignored.zoom, 0.8);
});
