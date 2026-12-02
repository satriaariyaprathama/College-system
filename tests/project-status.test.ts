import test from "node:test";
import assert from "node:assert/strict";

import {
  countProjectStatuses,
  isActiveProjectStatus,
  TERMINAL_PROJECT_STATUSES,
} from "../src/lib/project-status.ts";
import type { ProjectStatus } from "../src/lib/types.ts";

const statuses = (items: ProjectStatus[]) => items.map((status) => ({ status }));

test("only in_progress counts as an active project status", () => {
  assert.deepEqual(TERMINAL_PROJECT_STATUSES, ["completed", "archived"]);
  assert.equal(isActiveProjectStatus("idea"), false);
  assert.equal(isActiveProjectStatus("planned"), false);
  assert.equal(isActiveProjectStatus("in_progress"), true);
  assert.equal(isActiveProjectStatus("completed"), false);
  assert.equal(isActiveProjectStatus("archived"), false);
});

test("an explicitly empty project collection reports zero active and zero total", () => {
  const counts = countProjectStatuses([]);
  assert.equal(counts.total, 0);
  assert.equal(counts.active, 0);
});

test("active count follows the in_progress-only product decision", () => {
  const counts = countProjectStatuses(
    statuses([
      "idea",
      "planned",
      "in_progress",
      "in_progress",
      "completed",
      "archived",
    ]),
  );

  assert.equal(counts.total, 6);
  assert.equal(counts.active, 2);
  assert.equal(counts.idea, 1);
  assert.equal(counts.planned, 1);
  assert.equal(counts.in_progress, 2);
  assert.equal(counts.completed, 1);
  assert.equal(counts.archived, 1);
});

test("idea and planned projects are backlog, not active work", () => {
  const counts = countProjectStatuses(statuses(["idea", "planned"]));
  assert.equal(counts.total, 2);
  assert.equal(counts.active, 0);
  assert.equal(counts.idea, 1);
  assert.equal(counts.planned, 1);
});