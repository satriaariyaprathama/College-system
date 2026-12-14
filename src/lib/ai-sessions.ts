export const AI_SESSIONS_STORAGE_PREFIX = "kh_ai_sessions_";
export const LEGACY_AI_CHAT_STORAGE_PREFIX = "kh_ai_chat_";
export const MAX_AI_SESSIONS = 20;
export const MAX_MESSAGES_PER_SESSION = 30;

export interface AiSessionEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
  cards?: unknown[];
  followUps?: string[];
  provider?: string;
  model?: string;
}

export interface AiChatSession<T extends AiSessionEntry = AiSessionEntry> {
  id: string;
  title: string;
  customTitle?: boolean;
  createdAt: string;
  updatedAt: string;
  entries: T[];
}

export interface AiSessionStore<T extends AiSessionEntry = AiSessionEntry> {
  activeSessionId: string;
  sessions: AiChatSession<T>[];
}

export function aiSessionsStorageKey(userId: string): string {
  return `${AI_SESSIONS_STORAGE_PREFIX}${userId}`;
}

export function legacyAiChatStorageKey(userId: string): string {
  return `${LEGACY_AI_CHAT_STORAGE_PREFIX}${userId}`;
}

export function mintSessionId(): string {
  return `ses-${Date.now()}-${Math.round(Math.random() * 1e6)}`;
}

export function isValidEntry(item: unknown): item is AiSessionEntry {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    (candidate.role === "user" || candidate.role === "assistant") &&
    typeof candidate.text === "string"
  );
}

export function deriveSessionTitle(
  entries: ReadonlyArray<Pick<AiSessionEntry, "role" | "text">>,
  fallbackTitle: string
): string {
  const firstUser = entries.find(
    (entry) => entry.role === "user" && entry.text.trim().length > 0
  );
  if (!firstUser) return fallbackTitle;
  const normalized = firstUser.text.replace(/\s+/g, " ").trim();
  if (!normalized) return fallbackTitle;
  if (normalized.length <= 44) return normalized;
  return `${normalized.slice(0, 41).trimEnd()}...`;
}

export function createAiSession<T extends AiSessionEntry = AiSessionEntry>(
  fallbackTitle: string,
  id: string = mintSessionId(),
  nowIso: string = new Date().toISOString()
): AiChatSession<T> {
  return {
    id,
    title: fallbackTitle,
    createdAt: nowIso,
    updatedAt: nowIso,
    entries: [],
  };
}

export function normalizeAiSessionStore<T extends AiSessionEntry = AiSessionEntry>(
  raw: unknown,
  fallbackTitle: string
): AiSessionStore<T> {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const record = raw as Record<string, unknown>;
    const rawSessions = Array.isArray(record.sessions) ? record.sessions : [];
    const cleaned: AiChatSession<T>[] = [];
    const seenIds = new Set<string>();

    for (const item of rawSessions) {
      if (!item || typeof item !== "object") continue;
      const ses = item as Record<string, unknown>;
      const id = typeof ses.id === "string" && ses.id.trim() ? ses.id.trim() : "";
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);

      const rawEntries = Array.isArray(ses.entries) ? ses.entries : [];
      const entries = rawEntries
        .filter((entry): entry is T => isValidEntry(entry))
        .slice(-MAX_MESSAGES_PER_SESSION);

      const title =
        typeof ses.title === "string" && ses.title.trim()
          ? ses.title.trim().slice(0, 64)
          : deriveSessionTitle(entries, fallbackTitle);

      const createdAt =
        typeof ses.createdAt === "string" && ses.createdAt.trim()
          ? ses.createdAt
          : new Date().toISOString();
      const updatedAt =
        typeof ses.updatedAt === "string" && ses.updatedAt.trim()
          ? ses.updatedAt
          : createdAt;

      const customTitle = ses.customTitle === true;
      cleaned.push({
        id,
        title,
        ...(customTitle ? { customTitle: true } : {}),
        createdAt,
        updatedAt,
        entries,
      });
      if (cleaned.length >= MAX_AI_SESSIONS) break;
    }

    if (cleaned.length > 0) {
      const requestedActive =
        typeof record.activeSessionId === "string" ? record.activeSessionId : "";
      const activeSessionId = cleaned.some((s) => s.id === requestedActive)
        ? requestedActive
        : cleaned[0].id;
      return { activeSessionId, sessions: cleaned };
    }
  }

  const initial = createAiSession<T>(fallbackTitle);
  return { activeSessionId: initial.id, sessions: [initial] };
}

export function migrateLegacyChatEntries<T extends AiSessionEntry = AiSessionEntry>(
  legacyRaw: unknown,
  fallbackTitle: string,
  id: string = mintSessionId(),
  nowIso: string = new Date().toISOString()
): AiSessionStore<T> {
  const entries = Array.isArray(legacyRaw)
    ? legacyRaw
        .filter((entry): entry is T => isValidEntry(entry))
        .slice(-MAX_MESSAGES_PER_SESSION)
    : [];

  const session: AiChatSession<T> = {
    id,
    title: deriveSessionTitle(entries, fallbackTitle),
    createdAt: nowIso,
    updatedAt: nowIso,
    entries,
  };
  return { activeSessionId: session.id, sessions: [session] };
}

export function upsertSessionEntries<T extends AiSessionEntry = AiSessionEntry>(
  store: AiSessionStore<T>,
  sessionId: string,
  entries: T[],
  fallbackTitle: string,
  nowIso: string = new Date().toISOString()
): AiSessionStore<T> {
  const capped = entries.slice(-MAX_MESSAGES_PER_SESSION);
  const existing = store.sessions.find((s) => s.id === sessionId);

  if (!existing) {
    const created: AiChatSession<T> = {
      id: sessionId,
      title: deriveSessionTitle(capped, fallbackTitle),
      createdAt: nowIso,
      updatedAt: nowIso,
      entries: capped,
    };
    return {
      activeSessionId: created.id,
      sessions: [created, ...store.sessions].slice(0, MAX_AI_SESSIONS),
    };
  }

  const shouldRetitle =
    !existing.customTitle &&
    (capped.length === 0 ||
      existing.title === fallbackTitle ||
      !existing.title.trim());

  const updated: AiChatSession<T> = {
    ...existing,
    title: shouldRetitle ? deriveSessionTitle(capped, fallbackTitle) : existing.title,
    updatedAt: nowIso,
    entries: capped,
  };

  const remaining = store.sessions.filter((s) => s.id !== sessionId);
  return {
    activeSessionId: updated.id,
    sessions: [updated, ...remaining].slice(0, MAX_AI_SESSIONS),
  };
}

export function deleteAiSessionById<T extends AiSessionEntry = AiSessionEntry>(
  store: AiSessionStore<T>,
  sessionId: string,
  fallbackTitle: string,
  replacementId: string = mintSessionId(),
  nowIso: string = new Date().toISOString()
): AiSessionStore<T> {
  const remaining = store.sessions.filter((s) => s.id !== sessionId);
  if (remaining.length === 0) {
    const fresh = createAiSession<T>(fallbackTitle, replacementId, nowIso);
    return { activeSessionId: fresh.id, sessions: [fresh] };
  }
  const activeSessionId =
    store.activeSessionId === sessionId ||
    !remaining.some((s) => s.id === store.activeSessionId)
      ? remaining[0].id
      : store.activeSessionId;
  return { activeSessionId, sessions: remaining };
}

export function renameAiSessionById<T extends AiSessionEntry = AiSessionEntry>(
  store: AiSessionStore<T>,
  sessionId: string,
  nextTitle: string,
  nowIso: string = new Date().toISOString()
): AiSessionStore<T> {
  const cleaned = nextTitle.replace(/\s+/g, " ").trim().slice(0, 64);
  if (!cleaned) return store;
  let changed = false;
  const sessions = store.sessions.map((ses) => {
    if (ses.id !== sessionId) return ses;
    changed = true;
    return {
      ...ses,
      title: cleaned,
      customTitle: true,
      updatedAt: nowIso,
    };
  });
  return changed ? { ...store, sessions } : store;
}

export function startOrReuseEmptySession<T extends AiSessionEntry = AiSessionEntry>(
  store: AiSessionStore<T>,
  fallbackTitle: string,
  nextId: string = mintSessionId(),
  nowIso: string = new Date().toISOString()
): { store: AiSessionStore<T>; reused: boolean } {
  const active = store.sessions.find((s) => s.id === store.activeSessionId);
  if (active && active.entries.length === 0 && !active.customTitle) {
    return { store, reused: true };
  }
  const existingEmpty = store.sessions.find(
    (s) => s.entries.length === 0 && !s.customTitle
  );
  if (existingEmpty) {
    return {
      store: { ...store, activeSessionId: existingEmpty.id },
      reused: true,
    };
  }
  const fresh = createAiSession<T>(fallbackTitle, nextId, nowIso);
  return {
    store: {
      activeSessionId: fresh.id,
      sessions: [fresh, ...store.sessions].slice(0, MAX_AI_SESSIONS),
    },
    reused: false,
  };
}
