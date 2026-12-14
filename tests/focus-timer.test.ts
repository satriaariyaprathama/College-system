import test from "node:test";
import assert from "node:assert/strict";

import {
  computeElapsedSeconds,
  computeLoggableMinutes,
  formatTimerClock,
} from "../src/lib/focus-timer.ts";

test("computeElapsedSeconds adds live run time to the accumulated total", () => {
  assert.equal(computeElapsedSeconds(null, 90, 1_000_000), 90);
  assert.equal(computeElapsedSeconds(1_000_000, 30, 1_060_000), 90);
  assert.equal(computeElapsedSeconds(1_000_000, 0, 1_000_500), 0);
});

test("computeElapsedSeconds never goes negative and tolerates invalid input", () => {
  assert.equal(computeElapsedSeconds(2_000, 10, 1_000), 10);
  assert.equal(computeElapsedSeconds(Number.NaN, 10, 5_000), 10);
  assert.equal(computeElapsedSeconds(1_000, -20, 1_000), 0);
});

test("computeLoggableMinutes discards sub-30s sessions and rounds the rest", () => {
  assert.equal(computeLoggableMinutes(0), 0);
  assert.equal(computeLoggableMinutes(29), 0);
  assert.equal(computeLoggableMinutes(30), 1);
  assert.equal(computeLoggableMinutes(89), 1);
  assert.equal(computeLoggableMinutes(90), 2);
  assert.equal(computeLoggableMinutes(1500), 25);
  assert.equal(computeLoggableMinutes(Number.NaN), 0);
});

test("formatTimerClock renders MM:SS and HH:MM:SS", () => {
  assert.equal(formatTimerClock(0), "00:00");
  assert.equal(formatTimerClock(75), "01:15");
  assert.equal(formatTimerClock(1500), "25:00");
  assert.equal(formatTimerClock(3600), "01:00:00");
  assert.equal(formatTimerClock(3725), "01:02:05");
  assert.equal(formatTimerClock(-5), "00:00");
});
