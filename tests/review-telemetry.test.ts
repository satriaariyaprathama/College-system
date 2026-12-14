import test from "node:test";
import assert from "node:assert/strict";

import {
  computePeriodBounds,
  synthesizeReviewDraft,
  toWibDateKey,
  type SynthesizeReviewInput,
} from "../src/lib/review-telemetry.ts";

const emptyInput: SynthesizeReviewInput = {
  tasks: [],
  studySessions: [],
  projectUpdates: [],
  unclearNotes: [],
  periodStart: "2026-01-05",
  periodEnd: "2026-01-11",
  lang: "id",
};

test("week bounds always resolve to Monday through Sunday", () => {
  assert.deepEqual(computePeriodBounds("week", "2026-01-01"), {
    start: "2025-12-29",
    end: "2026-01-04",
  });
  assert.deepEqual(computePeriodBounds("week", "2026-03-09"), {
    start: "2026-03-09",
    end: "2026-03-15",
  });
  assert.deepEqual(computePeriodBounds("week", "2026-03-15"), {
    start: "2026-03-09",
    end: "2026-03-15",
  });
});

test("month bounds cover the first through last calendar day", () => {
  assert.deepEqual(computePeriodBounds("month", "2026-02-15"), {
    start: "2026-02-01",
    end: "2026-02-28",
  });
  assert.deepEqual(computePeriodBounds("month", "2024-02-10"), {
    start: "2024-02-01",
    end: "2024-02-29",
  });
  assert.deepEqual(computePeriodBounds("month", "2026-12-31"), {
    start: "2026-12-01",
    end: "2026-12-31",
  });
});

test("invalid date keys are rejected instead of silently coerced", () => {
  assert.throws(() => computePeriodBounds("week", "2026-02-30"));
  assert.throws(() => computePeriodBounds("month", "05-01-2026"));
});

test("timestamptz values are bucketed by WIB calendar day, not UTC", () => {
  assert.equal(toWibDateKey("2026-01-04T17:30:00Z"), "2026-01-05");
  assert.equal(toWibDateKey("2026-01-11T16:59:00Z"), "2026-01-11");
  assert.equal(toWibDateKey("2026-01-11T17:01:00Z"), "2026-01-12");
  assert.equal(toWibDateKey("2026-01-07"), "2026-01-07");
  assert.equal(toWibDateKey(null), null);
});

test("an empty period produces honest empty sections, never fabricated text", () => {
  const draft = synthesizeReviewDraft(emptyInput);
  assert.equal(draft.doneSummary, "");
  assert.equal(draft.learningSummary, "");
  assert.equal(draft.projectSummary, "");
  assert.equal(draft.unclearSummary, "");
  assert.equal(draft.openTasksSummary, "");
});

test("completion filtering is inclusive on both WIB period edges", () => {
  const draft = synthesizeReviewDraft({
    ...emptyInput,
    tasks: [
      {
        title: "Edge start",
        status: "done",
        completed_at: "2026-01-04T17:30:00Z", // 2026-01-05 00:30 WIB
        due_date: null,
      },
      {
        title: "Edge end",
        status: "done",
        completed_at: "2026-01-11T16:59:00Z", // 2026-01-11 23:59 WIB
        due_date: null,
      },
      {
        title: "Too late",
        status: "done",
        completed_at: "2026-01-11T17:01:00Z", // 2026-01-12 00:01 WIB
        due_date: null,
      },
      {
        title: "No completion timestamp",
        status: "done",
        completed_at: null,
        due_date: "2026-01-07T10:00:00+07:00",
      },
    ],
  });

  assert.match(draft.doneSummary, /Tugas selesai \(2\):/);
  assert.match(draft.doneSummary, /Edge start/);
  assert.match(draft.doneSummary, /Edge end/);
  assert.doesNotMatch(draft.doneSummary, /Too late/);
  assert.doesNotMatch(draft.doneSummary, /No completion timestamp/);
});

test("study sessions are summed only inside the period", () => {
  const draft = synthesizeReviewDraft({
    ...emptyInput,
    studySessions: [
      { study_date: "2026-01-06", duration_minutes: 90, topic_covered: "Normalisasi" },
      { study_date: "2026-01-10", duration_minutes: 45, topic_covered: "Indeks B-Tree" },
      { study_date: "2026-01-12", duration_minutes: 300, topic_covered: "Di luar periode" },
    ],
  });

  assert.match(draft.doneSummary, /Total belajar mandiri: 135 menit \(2 jam 15 menit\)/);
  assert.doesNotMatch(draft.doneSummary, /300/);
  assert.equal(draft.learningSummary, "Topik belajar mandiri: Normalisasi; Indeks B-Tree");
});

test("unclear notes and project updates only surface in-period records", () => {
  const draft = synthesizeReviewDraft({
    ...emptyInput,
    unclearNotes: [
      {
        course: "Basis Data",
        topic: "Normalisasi",
        unclear_points: "BCNF vs 3NF",
        note_date: "2026-01-07",
      },
      {
        course: "Jaringan",
        topic: "Subnetting",
        unclear_points: "CIDR",
        note_date: "2026-01-20",
      },
    ],
    projectUpdates: [
      {
        update_date: "2026-01-09",
        content: "Endpoint tugas selesai",
        projectName: "College System",
      },
      {
        update_date: "2026-01-15",
        content: "Rilis berikutnya",
        projectName: "College System",
      },
    ],
  });

  assert.match(draft.unclearSummary, /BCNF vs 3NF/);
  assert.doesNotMatch(draft.unclearSummary, /CIDR/);
  assert.match(draft.projectSummary, /2026-01-09: \[College System\] Endpoint tugas selesai/);
  assert.doesNotMatch(draft.projectSummary, /Rilis berikutnya/);
});

test("open tasks exclude done work and surface nearest deadlines first", () => {
  const draft = synthesizeReviewDraft({
    ...emptyInput,
    tasks: [
      {
        title: "Tanpa tenggat",
        status: "planned",
        completed_at: null,
        due_date: null,
      },
      {
        title: "Tenggat jauh",
        status: "in_progress",
        completed_at: null,
        due_date: "2026-02-20T23:59:00+07:00",
      },
      {
        title: "Tenggat dekat",
        status: "review",
        completed_at: null,
        due_date: "2026-01-08T23:59:00+07:00",
        course: "Basis Data",
      },
      {
        title: "Sudah selesai",
        status: "done",
        completed_at: "2026-01-06T10:00:00Z",
        due_date: "2026-01-06T23:59:00+07:00",
      },
    ],
  });

  const lines = draft.openTasksSummary.split("\n");
  assert.equal(lines[0], "Tugas aktif (3):");
  assert.match(lines[1], /Tenggat dekat \(Basis Data\) — tenggat 2026-01-08/);
  assert.match(lines[2], /Tenggat jauh — tenggat 2026-02-20/);
  assert.match(lines[3], /Tanpa tenggat/);
  assert.doesNotMatch(draft.openTasksSummary, /Sudah selesai/);
});

test("english mode produces english section labels", () => {
  const draft = synthesizeReviewDraft({
    ...emptyInput,
    lang: "en",
    tasks: [
      {
        title: "Database design",
        status: "done",
        completed_at: "2026-01-06T10:00:00Z",
        due_date: null,
      },
      {
        title: "Draft report",
        status: "planned",
        completed_at: null,
        due_date: null,
      },
    ],
    studySessions: [
      { study_date: "2026-01-07", duration_minutes: 60, topic_covered: "Indexing" },
    ],
    unclearNotes: [
      {
        course: "Databases",
        topic: "Indexing",
        unclear_points: "Covering index tradeoffs",
        note_date: "2026-01-08",
      },
    ],
  });

  assert.match(draft.doneSummary, /Completed tasks \(1\):/);
  assert.match(draft.doneSummary, /Self-study total: 60 minutes \(1h\)/);
  assert.match(draft.learningSummary, /^Self-study topics: Indexing$/);
  assert.match(draft.unclearSummary, /Covering index tradeoffs/);
  assert.equal(draft.openTasksSummary, "Open tasks (1):\n- Draft report");
});
