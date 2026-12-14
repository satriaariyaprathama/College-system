import test from "node:test";
import assert from "node:assert/strict";

import {
  COPILOT_HISTORY_LIMIT,
  clampCopilotHistory,
  normalizeCopilotTurn,
} from "../src/lib/copilot.ts";

const validCourseIds = ["course-1", "course-2"];

test("history clamp drops empty/invalid turns and keeps the most recent window", () => {
  const messages = Array.from({ length: 15 }, (_, index) => ({
    role: (index % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
    text: `message ${index}`,
  }));

  const clamped = clampCopilotHistory(messages);
  assert.equal(clamped.length, COPILOT_HISTORY_LIMIT);
  assert.equal(clamped[clamped.length - 1].text, "message 14");

  assert.deepEqual(
    clampCopilotHistory([
      { role: "user", text: "   " },
      // @ts-expect-error deliberately invalid role to prove runtime filtering
      { role: "system", text: "nope" },
      { role: "user", text: "halo" },
    ]),
    [{ role: "user", text: "halo" }]
  );
});

test("missing reply falls back to a localized message", () => {
  const id = normalizeCopilotTurn({}, { validCourseIds, lang: "id" });
  const en = normalizeCopilotTurn({}, { validCourseIds, lang: "en" });

  assert.match(id.reply, /Copilot/);
  assert.match(en.reply, /Copilot/);
  assert.deepEqual(id.cards, []);
  assert.deepEqual(en.followUps, []);
});

test("task drafts are sanitized: forged course ids, priorities and dates are rejected", () => {
  const result = normalizeCopilotTurn(
    {
      reply: "Draf tugas dibuat.",
      cards: [
        {
          type: "task_draft",
          title: "  Laporan Praktikum  ",
          courseId: "forged-course-id",
          courseName: "Basis Data",
          source: "elearning",
          priority: "urgent",
          dueDate: "2026-13-99",
          description: "Upload PDF",
        },
        {
          type: "task_draft",
          title: "Tugas sah",
          courseId: "course-1",
          source: "dosen",
          priority: "high",
          dueDate: "2026-12-20T23:59",
        },
      ],
    },
    { validCourseIds, lang: "id" }
  );

  assert.equal(result.cards.length, 2);
  const [first, second] = result.cards;
  assert.equal(first.type, "task_draft");
  if (first.type === "task_draft") {
    assert.equal(first.title, "Laporan Praktikum");
    assert.equal(first.courseId, null);
    assert.equal(first.priority, "medium");
    assert.equal(first.dueDate, "");
  }
  if (second.type === "task_draft") {
    assert.equal(second.courseId, "course-1");
    assert.equal(second.source, "dosen");
    assert.equal(second.priority, "high");
    assert.equal(second.dueDate, "2026-12-20T23:59");
  }
});

test("schedule briefs require course + time and cap items", () => {
  const result = normalizeCopilotTurn(
    {
      reply: "Jadwal hari ini.",
      cards: [
        {
          type: "schedule_brief",
          items: [
            { courseName: "Struktur Data", time: "08:00-10:00", room: "R.301", alert: "Sisa 1 absen" },
            { courseName: "", time: "10:00-12:00" },
            { courseName: "Basis Data", time: "13:00-15:00" },
          ],
        },
      ],
    },
    { validCourseIds, lang: "id" }
  );

  assert.equal(result.cards.length, 1);
  const card = result.cards[0];
  assert.equal(card.type, "schedule_brief");
  if (card.type === "schedule_brief") {
    assert.equal(card.items.length, 2);
    assert.equal(card.items[0].room, "R.301");
    assert.equal(card.items[0].alert, "Sisa 1 absen");
    assert.equal(card.items[1].room, null);
  }
});

test("study sprints clamp duration into 15..240 minutes and default to 60", () => {
  const result = normalizeCopilotTurn(
    {
      reply: "Sprint belajar.",
      cards: [
        {
          type: "study_sprint",
          courseId: "course-2",
          courseName: "Algoritma",
          topic: "",
          durationMinutes: 999,
          reason: "UAS dekat",
        },
        {
          type: "study_sprint",
          courseId: "unknown",
          courseName: "Jaringan",
          topic: "Subnetting",
          durationMinutes: "abc",
        },
      ],
    },
    { validCourseIds, lang: "id" }
  );

  const [first, second] = result.cards;
  if (first.type === "study_sprint") {
    assert.equal(first.durationMinutes, 60);
    assert.equal(first.topic, "Algoritma");
    assert.equal(first.courseId, "course-2");
  }
  if (second.type === "study_sprint") {
    assert.equal(second.durationMinutes, 60);
    assert.equal(second.courseId, null);
  }
});

test("cards are capped at four and follow-ups at three", () => {
  const manyCards = Array.from({ length: 7 }, (_, index) => ({
    type: "note_clarify",
    topic: `Topik ${index}`,
    summary: "Ringkasan",
    actionTip: "Latihan",
  }));

  const result = normalizeCopilotTurn(
    {
      reply: "Berikut ringkasannya.",
      cards: manyCards,
      followUps: ["a", "b", "c", "d", "e"],
    },
    { validCourseIds, lang: "id" }
  );

  assert.equal(result.cards.length, 4);
  assert.deepEqual(result.followUps, ["a", "b", "c"]);
});

test("completely malformed payloads never throw", () => {
  const payloads: unknown[] = [null, undefined, 42, "text", [], { cards: "nope" }];
  for (const payload of payloads) {
    const result = normalizeCopilotTurn(payload, { validCourseIds, lang: "en" });
    assert.equal(typeof result.reply, "string");
    assert.ok(Array.isArray(result.cards));
    assert.ok(Array.isArray(result.followUps));
  }
});
