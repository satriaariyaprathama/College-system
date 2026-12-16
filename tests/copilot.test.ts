import test from "node:test";
import assert from "node:assert/strict";

import {
  COPILOT_HISTORY_LIMIT,
  COPILOT_MAX_CARDS,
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

test("cards are capped at COPILOT_MAX_CARDS (8) and follow-ups at three", () => {
  const manyCards = Array.from({ length: 12 }, (_, index) => ({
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

  assert.equal(COPILOT_MAX_CARDS, 8);
  assert.equal(result.cards.length, COPILOT_MAX_CARDS);
  assert.deepEqual(result.followUps, ["a", "b", "c"]);
});

test("weekly_plan_draft and monthly_plan_draft validate calendar dates with fallbacks", () => {
  const result = normalizeCopilotTurn(
    {
      reply: "Rencana siap.",
      cards: [
        {
          type: "weekly_plan_draft",
          weekStart: "2026-99-99",
          nextPriorities: "- Selesaikan proyek Basis Data",
          taskOpen: "Laporan Modul 4",
          taskNextDeadline: "Jumat 23:59 WIB",
          learningWhat: "Indexing SQL",
        },
        {
          type: "monthly_plan_draft",
          monthStart: "2026-12",
          focus: "Tuntas UTS tanpa remedial",
          academicGoals: "- IPS >= 3.7",
          projectGoals: "- MVP College Hub",
          priorities: "- Konsisten review mingguan",
        },
        {
          type: "weekly_plan_draft",
          weekStart: "2026-12-14",
          nextPriorities: "",
          taskOpen: "",
          learningWhat: "",
        },
      ],
    },
    {
      validCourseIds,
      lang: "id",
      defaultWeekStart: "2026-12-14",
      defaultMonthStart: "2026-12-01",
    }
  );

  assert.equal(result.cards.length, 2);
  const [weekly, monthly] = result.cards;
  assert.equal(weekly.type, "weekly_plan_draft");
  if (weekly.type === "weekly_plan_draft") {
    assert.equal(weekly.weekStart, "2026-12-14");
    assert.equal(weekly.nextPriorities, "- Selesaikan proyek Basis Data");
  }
  assert.equal(monthly.type, "monthly_plan_draft");
  if (monthly.type === "monthly_plan_draft") {
    assert.equal(monthly.monthStart, "2026-12-01");
    assert.equal(monthly.focus, "Tuntas UTS tanpa remedial");
  }
});

test("semester_compass_draft and academic_event_draft normalize and guard invalid dates", () => {
  const result = normalizeCopilotTurn(
    {
      reply: "Kompas dan agenda siap.",
      cards: [
        {
          type: "semester_compass_draft",
          focus: "A".repeat(250),
          academicGoals: "- Target IPK 3.8",
        },
        {
          type: "academic_event_draft",
          name: "UTS Semester Ganjil",
          eventType: "UTS",
          startDate: "2026-12-21",
          endDate: "2026-12-10",
          notes: "Ruang A2",
        },
        {
          type: "academic_event_draft",
          name: "Event Invalid",
          startDate: "bukan-tanggal",
        },
      ],
    },
    { validCourseIds, lang: "id" }
  );

  assert.equal(result.cards.length, 2);
  const [compass, ev] = result.cards;
  assert.equal(compass.type, "semester_compass_draft");
  if (compass.type === "semester_compass_draft") {
    assert.equal(compass.focus.length, 200);
    assert.equal(compass.academicGoals, "- Target IPK 3.8");
  }
  assert.equal(ev.type, "academic_event_draft");
  if (ev.type === "academic_event_draft") {
    assert.equal(ev.eventType, "Midterm (UTS)");
    assert.equal(ev.startDate, "2026-12-21");
    assert.equal(ev.endDate, "");
  }
});

test("project_draft, project_update_draft, course_draft, and lecture_note_draft validate allow-lists & bounds", () => {
  const result = normalizeCopilotTurn(
    {
      reply: "Entitas disiapkan.",
      cards: [
        {
          type: "project_draft",
          name: "Sistem Kasir AI",
          category: "Web",
          status: "invalid_status",
          portfolioStatus: "yes",
          startDate: "bad-date",
          targetDate: "2027-01-15",
          relatedCourse: "Pemrograman Web",
        },
        {
          type: "project_update_draft",
          projectId: "proj-forged",
          projectName: "Sistem Kasir AI",
          updateDate: "2026-12-16",
          content: "Selesai setup schema",
        },
        {
          type: "course_draft",
          name: "Kecerdasan Buatan",
          code: "IF401",
          credits: 99,
          dayOfWeek: 9,
          startTime: "08:30",
          endTime: "99:99",
          weeklyStudyTargetHours: 0,
        },
        {
          type: "lecture_note_draft",
          courseId: "course-1",
          meetingNumber: 4,
          topic: "Graf Berarah",
          keyConcepts: "BFS, DFS",
        },
      ],
    },
    {
      validCourseIds,
      validProjectIds: ["proj-1"],
      lang: "id",
      defaultToday: "2026-12-16",
    }
  );

  assert.equal(result.cards.length, 4);
  const [proj, projUpd, course, note] = result.cards;
  if (proj.type === "project_draft") {
    assert.equal(proj.status, "planned");
    assert.equal(proj.portfolioStatus, "yes");
    assert.equal(proj.startDate, "2026-12-16");
    assert.equal(proj.targetDate, "2027-01-15");
  }
  if (projUpd.type === "project_update_draft") {
    assert.equal(projUpd.projectId, null);
    assert.equal(projUpd.content, "Selesai setup schema");
  }
  if (course.type === "course_draft") {
    assert.equal(course.credits, 3);
    assert.equal(course.dayOfWeek, 1);
    assert.equal(course.startTime, "08:30");
    assert.equal(course.endTime, "");
    assert.equal(course.weeklyStudyTargetHours, 2);
  }
  if (note.type === "lecture_note_draft") {
    assert.equal(note.courseId, "course-1");
    assert.equal(note.meetingNumber, 4);
    assert.equal(note.noteDate, "2026-12-16");
  }
});

test("task_status_draft requires valid taskId and review/dpa cards sanitize payloads", () => {
  const result = normalizeCopilotTurn(
    {
      reply: "Evaluasi & update disiapkan.",
      cards: [
        {
          type: "task_status_draft",
          taskId: "forged-task-id",
          taskTitle: "Palsu",
          status: "done",
        },
        {
          type: "task_status_draft",
          taskId: "task-1",
          taskTitle: "Laporan Praktikum",
          status: "done",
          submissionState: "submitted",
        },
        {
          type: "weekly_review_draft",
          weekStart: "invalid",
          academicDone: "Semua kuliah hadir",
        },
        {
          type: "monthly_review_draft",
          monthStart: "2026-12-10",
          nextFocus: "Fokus UAS",
        },
        {
          type: "semester_review_draft",
          academicProgress: "IPK stabil 3.8",
        },
        {
          type: "dpa_guidance_draft",
          meetingNumber: 2,
          topic: "Evaluasi pra-UAS",
          notes: "Pertahankan 20 SKS",
          isCompleted: true,
        },
      ],
    },
    {
      validCourseIds,
      validTaskIds: ["task-1"],
      lang: "id",
      defaultWeekStart: "2026-12-14",
      defaultMonthStart: "2026-12-01",
      defaultToday: "2026-12-16",
    }
  );

  assert.equal(result.cards.length, 5);
  const [taskUpd, wRev, mRev, sRev, dpa] = result.cards;
  assert.equal(taskUpd.type, "task_status_draft");
  if (taskUpd.type === "task_status_draft") {
    assert.equal(taskUpd.taskId, "task-1");
    assert.equal(taskUpd.status, "done");
    assert.equal(taskUpd.submissionState, "submitted");
  }
  if (wRev.type === "weekly_review_draft") {
    assert.equal(wRev.weekStart, "2026-12-14");
  }
  if (mRev.type === "monthly_review_draft") {
    assert.equal(mRev.monthStart, "2026-12-01");
  }
  if (sRev.type === "semester_review_draft") {
    assert.equal(sRev.academicProgress, "IPK stabil 3.8");
  }
  if (dpa.type === "dpa_guidance_draft") {
    assert.equal(dpa.meetingNumber, 2);
    assert.equal(dpa.guidanceDate, "2026-12-16");
    assert.equal(dpa.isCompleted, true);
  }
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
