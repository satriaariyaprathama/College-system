import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  aiSessionsStorageKey,
  createAiSession,
  deleteAiSessionById,
  deriveSessionTitle,
  legacyAiChatStorageKey,
  MAX_AI_SESSIONS,
  MAX_MESSAGES_PER_SESSION,
  migrateLegacyChatEntries,
  normalizeAiSessionStore,
  renameAiSessionById,
  startOrReuseEmptySession,
  upsertSessionEntries,
  type AiSessionEntry,
} from "../src/lib/ai-sessions.ts";

describe("ai-sessions", () => {
  it("scopes storage keys per user id", () => {
    assert.equal(aiSessionsStorageKey("user-1"), "kh_ai_sessions_user-1");
    assert.equal(legacyAiChatStorageKey("user-1"), "kh_ai_chat_user-1");
  });

  it("derives compact session titles from the first user prompt", () => {
    const entries: AiSessionEntry[] = [
      { id: "1", role: "assistant", text: "Halo!" },
      {
        id: "2",
        role: "user",
        text: "  Tolong analisis jadwal   kuliah minggu ini dan cek risiko absen  ",
      },
    ];
    const title = deriveSessionTitle(entries, "Sesi Baru");
    assert.equal(title, "Tolong analisis jadwal kuliah minggu ini...");
    assert.equal(deriveSessionTitle([], "Sesi Baru"), "Sesi Baru");
  });

  it("migrates legacy chat arrays into a normalized session store", () => {
    const store = migrateLegacyChatEntries(
      [
        { id: "a", role: "user", text: "Prioritas belajar PBO" },
        { id: "b", role: "assistant", text: "Fokus ke diagram kelas." },
        { bad: true },
      ],
      "Sesi Baru",
      "ses-legacy",
      "2026-12-14T00:00:00.000Z"
    );
    assert.equal(store.activeSessionId, "ses-legacy");
    assert.equal(store.sessions.length, 1);
    assert.equal(store.sessions[0].title, "Prioritas belajar PBO");
    assert.equal(store.sessions[0].entries.length, 2);
  });

  it("normalizes corrupted stores and clamps session & message limits", () => {
    const fallbackStore = normalizeAiSessionStore("invalid", "New Chat");
    assert.equal(fallbackStore.sessions.length, 1);
    assert.equal(fallbackStore.sessions[0].title, "New Chat");

    const hugeEntries: AiSessionEntry[] = Array.from({ length: 45 }, (_, i) => ({
      id: `m-${i}`,
      role: i % 2 === 0 ? "user" : "assistant",
      text: `msg ${i}`,
    }));
    const manySessions = Array.from({ length: 30 }, (_, i) => ({
      id: `ses-${i}`,
      title: `Session ${i}`,
      createdAt: "2026-12-14T00:00:00.000Z",
      updatedAt: "2026-12-14T00:00:00.000Z",
      entries: hugeEntries,
    }));

    const normalized = normalizeAiSessionStore(
      { activeSessionId: "missing", sessions: manySessions },
      "New Chat"
    );
    assert.equal(normalized.sessions.length, MAX_AI_SESSIONS);
    assert.equal(normalized.activeSessionId, "ses-0");
    assert.equal(normalized.sessions[0].entries.length, MAX_MESSAGES_PER_SESSION);
  });

  it("updates active session entries, auto-titles once, and bubbles session to top", () => {
    const s1 = createAiSession("Sesi Baru", "s1", "2026-12-14T01:00:00.000Z");
    const s2 = createAiSession("Sesi Baru", "s2", "2026-12-14T02:00:00.000Z");
    const store = { activeSessionId: "s1", sessions: [s1, s2] };

    const updated = upsertSessionEntries(
      store,
      "s2",
      [{ id: "u1", role: "user", text: "Jadwal ujian UTS" }],
      "Sesi Baru",
      "2026-12-14T03:00:00.000Z"
    );
    assert.equal(updated.activeSessionId, "s2");
    assert.equal(updated.sessions[0].id, "s2");
    assert.equal(updated.sessions[0].title, "Jadwal ujian UTS");
  });

  it("deletes sessions safely and mints a fresh session when the last one is removed", () => {
    const s1 = createAiSession("Chat 1", "s1", "2026-12-14T01:00:00.000Z");
    const s2 = createAiSession("Chat 2", "s2", "2026-12-14T02:00:00.000Z");

    const afterDeleteActive = deleteAiSessionById(
      { activeSessionId: "s1", sessions: [s1, s2] },
      "s1",
      "Sesi Baru"
    );
    assert.equal(afterDeleteActive.sessions.length, 1);
    assert.equal(afterDeleteActive.activeSessionId, "s2");

    const afterDeleteLast = deleteAiSessionById(
      afterDeleteActive,
      "s2",
      "Sesi Baru",
      "ses-fresh",
      "2026-12-14T04:00:00.000Z"
    );
    assert.equal(afterDeleteLast.sessions.length, 1);
    assert.equal(afterDeleteLast.activeSessionId, "ses-fresh");
    assert.equal(afterDeleteLast.sessions[0].entries.length, 0);
  });

  it("renames a session and preserves custom titles across message updates", () => {
    const s1 = createAiSession("Sesi Baru", "s1", "2026-12-14T01:00:00.000Z");
    const store = { activeSessionId: "s1", sessions: [s1] };

    const renamed = renameAiSessionById(store, "s1", "   Persiapan   UTS PBO  ");
    assert.equal(renamed.sessions[0].title, "Persiapan UTS PBO");
    assert.equal(renamed.sessions[0].customTitle, true);

    const blankIgnored = renameAiSessionById(renamed, "s1", "   ");
    assert.equal(blankIgnored.sessions[0].title, "Persiapan UTS PBO");

    const afterMsg = upsertSessionEntries(
      renamed,
      "s1",
      [{ id: "m1", role: "user", text: "Halo saya mau bahas kelas diagram" }],
      "Sesi Baru"
    );
    assert.equal(afterMsg.sessions[0].title, "Persiapan UTS PBO");
  });

  it("reuses existing empty default sessions instead of duplicating blank chats", () => {
    const empty = createAiSession("Sesi Baru", "s-empty");
    const firstAttempt = startOrReuseEmptySession(
      { activeSessionId: "s-empty", sessions: [empty] },
      "Sesi Baru",
      "s-new"
    );
    assert.equal(firstAttempt.reused, true);
    assert.equal(firstAttempt.store.sessions.length, 1);

    const populated = upsertSessionEntries(
      firstAttempt.store,
      "s-empty",
      [{ id: "u1", role: "user", text: "Cek tugas minggu ini" }],
      "Sesi Baru"
    );
    const created = startOrReuseEmptySession(populated, "Sesi Baru", "s-second");
    assert.equal(created.reused, false);
    assert.equal(created.store.sessions.length, 2);
    assert.equal(created.store.activeSessionId, "s-second");
  });
});
