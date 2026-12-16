import type { Course, Priority, TaskSource } from "@/lib/types";
import type { Lang } from "@/lib/i18n";
import { getWibDateKey, getWibMondayKey } from "@/lib/date";
import {
  clampCopilotHistory,
  normalizeCopilotTurn,
  type CopilotChatMessage,
  type CopilotContext,
  type CopilotTurnResult,
} from "@/lib/copilot";

export type {
  AcademicEventDraftType,
  CopilotActionCard,
  CopilotAcademicEventDraftCard,
  CopilotChatMessage,
  CopilotContext,
  CopilotCourseDraftCard,
  CopilotDpaGuidanceDraftCard,
  CopilotLectureNoteDraftCard,
  CopilotMonthlyPlanDraftCard,
  CopilotMonthlyReviewDraftCard,
  CopilotNoteClarifyCard,
  CopilotProjectDraftCard,
  CopilotProjectUpdateDraftCard,
  CopilotScheduleBriefCard,
  CopilotScheduleItem,
  CopilotSemesterCompassDraftCard,
  CopilotSemesterReviewDraftCard,
  CopilotStudySprintCard,
  CopilotTaskDraftCard,
  CopilotTaskStatusDraftCard,
  CopilotTurnResult,
  CopilotWeeklyPlanDraftCard,
  CopilotWeeklyReviewDraftCard,
} from "@/lib/copilot";

export type AiProvider = "gemini" | "openrouter" | "groq";

export interface AiConfig {
  provider: AiProvider;
  apiKeys: Record<AiProvider, string>;
  models: Partial<Record<AiProvider, string>>;
}

export interface AiGenerateOptions {
  systemPrompt: string;
  userPrompt: string;
  maxOutputTokens?: number;
  temperature?: number;
  jsonMode?: boolean;
}

export interface AiGenerateResult {
  text: string;
  provider: AiProvider;
  model: string;
}

export class AiServiceError extends Error {
  code: "NO_API_KEY" | "API_ERROR" | "PARSE_ERROR";

  constructor(code: "NO_API_KEY" | "API_ERROR" | "PARSE_ERROR", message: string) {
    super(message);
    this.name = "AiServiceError";
    this.code = code;
  }
}

const AI_STORAGE_KEY = "kuliah_hub_ai_byok_v1";

/**
 * Multi-user browser safety: BYOK config is scoped per Supabase user.
 * `registeredAiUserId` lets legacy callers (which never pass userId) still read
 * the correct scoped bucket once the app shell resolves the session.
 * The raw API key is never written anywhere except this userId-scoped bucket.
 */
let registeredAiUserId: string | null = null;

export function setAiActiveUserId(userId: string | null): void {
  registeredAiUserId = userId && userId.trim() ? userId : null;
}

function resolveAiUserId(userId?: string | null): string | null {
  const candidate = (userId ?? registeredAiUserId ?? "").trim();
  return candidate.length > 0 ? candidate : null;
}

function aiStorageKey(userId: string | null): string {
  return userId ? `${AI_STORAGE_KEY}_${userId}` : AI_STORAGE_KEY;
}

export const AI_PROVIDER_LIST: ReadonlyArray<{ id: AiProvider; label: string }> = [
  { id: "gemini", label: "Google Gemini" },
  { id: "openrouter", label: "OpenRouter" },
  { id: "groq", label: "Groq" },
];

export const DEFAULT_PROVIDER_MODELS: Record<AiProvider, string> = {
  gemini: "gemini-2.5-flash-lite",
  openrouter: "google/gemini-2.0-flash-001",
  groq: "llama-3.3-70b-versatile",
};

export const PROVIDER_FALLBACK_MODELS: Record<AiProvider, string[]> = {
  gemini: [
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-2.5-pro",
    "gemini-2.0-flash",
  ],
  openrouter: [
    "google/gemini-2.0-flash-001",
    "meta-llama/llama-3.3-70b-instruct:free",
    "deepseek/deepseek-chat-v3-0324:free",
  ],
  groq: [
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
  ],
};

export interface DiscoveredAiModel {
  id: string;
  label: string;
  isFree?: boolean;
}

const GEMINI_EXCLUDED_PATTERNS = [
  "embedding",
  "imagen",
  "veo",
  "tts",
  "live",
  "gemma",
  "robotics",
  "omni",
  "aqa",
  "computer-use",
  "deep-research",
];

const GROQ_EXCLUDED_PATTERNS = ["whisper", "tts", "guard", "safeguard", "playai"];

const AI_REQUEST_TIMEOUT_MS = 25000;

async function fetchWithTimeout(
  input: string,
  init?: RequestInit
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new AiServiceError("API_ERROR", "AI provider request timed out.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function sanitizeAiErrorText(raw: string, apiKey?: string): string {
  let clean = raw;
  if (apiKey && apiKey.trim().length > 0) {
    clean = clean.split(apiKey.trim()).join("[REDACTED]");
  }
  clean = clean.replace(/([?&]key=)[^&\s"']+/gi, "$1[REDACTED]");
  return clean.slice(0, 220);
}

/**
 * Formats an API key into a non-reversible masked prefix badge (Zero-Reveal policy).
 */
export function maskApiKey(rawKey: string | null | undefined): string {
  const k = (rawKey ?? "").trim();
  if (!k) return "";
  if (k.startsWith("sk-or-")) return "sk-or-••••••••••••";
  if (k.startsWith("gsk_")) return "gsk_••••••••••••";
  if (k.startsWith("AIza")) return `${k.slice(0, 6)}••••••••••••`;
  if (k.length >= 8) return `${k.slice(0, 4)}••••••••••••`;
  return "••••••••••••";
}

export function getMaskedApiKey(
  provider: AiProvider,
  config: AiConfig = getAiConfig()
): string | null {
  const key = (config.apiKeys[provider] ?? "").trim();
  return key ? maskApiKey(key) : null;
}

export function hasProviderApiKey(
  provider: AiProvider,
  config: AiConfig = getAiConfig()
): boolean {
  return (config.apiKeys[provider] ?? "").trim().length > 0;
}

export async function fetchAvailableModels(
  provider: AiProvider,
  apiKeyRaw: string
): Promise<DiscoveredAiModel[]> {
  const apiKey = apiKeyRaw.trim();
  if (!apiKey && provider !== "openrouter") {
    throw new AiServiceError("NO_API_KEY", "API Key is required to detect models.");
  }

  if (provider === "gemini") {
    const res = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new AiServiceError(
        "API_ERROR",
        `Gemini models HTTP ${res.status}: ${sanitizeAiErrorText(errText, apiKey).slice(0, 180)}`
      );
    }
    const data = (await res.json()) as {
      models?: Array<{
        name?: string;
        displayName?: string;
        supportedGenerationMethods?: string[];
      }>;
    };
    const models = (data.models ?? [])
      .filter((m) => {
        const methods = m.supportedGenerationMethods ?? [];
        if (!methods.includes("generateContent")) return false;
        const id = (m.name ?? "").replace(/^models\//, "").toLowerCase();
        if (!id) return false;
        return !GEMINI_EXCLUDED_PATTERNS.some((pat) => id.includes(pat));
      })
      .map((m) => {
        const id = (m.name ?? "").replace(/^models\//, "");
        return {
          id,
          label: m.displayName ? `${m.displayName} (${id})` : id,
        };
      });

    models.sort((a, b) => {
      const score = (id: string) => {
        let s = 0;
        if (id.includes("2.5")) s += 40;
        else if (id.includes("2.0")) s += 30;
        else if (id.includes("1.5")) s += 20;
        if (id.includes("flash-lite")) s += 8;
        else if (id.includes("flash")) s += 6;
        else if (id.includes("pro")) s += 4;
        if (id.includes("exp") || id.includes("preview")) s -= 2;
        return s;
      };
      return score(b.id) - score(a.id) || a.id.localeCompare(b.id);
    });
    return models;
  }

  if (provider === "openrouter") {
    const headers: Record<string, string> = {};
    if (apiKey) {
      headers.Authorization = `Bearer ${apiKey}`;
    }
    const res = await fetchWithTimeout("https://openrouter.ai/api/v1/models", { headers });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new AiServiceError(
        "API_ERROR",
        `OpenRouter models HTTP ${res.status}: ${sanitizeAiErrorText(errText, apiKey).slice(0, 180)}`
      );
    }
    const data = (await res.json()) as {
      data?: Array<{
        id?: string;
        name?: string;
        pricing?: { prompt?: string; completion?: string };
      }>;
    };
    const POPULAR_NEEDLES = [
      "gemini-2",
      "llama-3.3",
      "deepseek",
      "qwen",
      "claude-3",
      "gpt-4o",
      "mistral",
    ];
    const models = (data.data ?? [])
      .filter((m) => Boolean(m.id))
      .map((m) => {
        const id = m.id!;
        const isFree =
          id.endsWith(":free") ||
          (m.pricing?.prompt === "0" && m.pricing?.completion === "0");
        return {
          id,
          label: isFree ? `[FREE] ${m.name || id}` : m.name || id,
          isFree,
        };
      });

    models.sort((a, b) => {
      const rank = (m: DiscoveredAiModel) => {
        let s = m.isFree ? 100 : 0;
        const lower = m.id.toLowerCase();
        if (POPULAR_NEEDLES.some((n) => lower.includes(n))) s += 25;
        return s;
      };
      return rank(b) - rank(a) || a.id.localeCompare(b.id);
    });

    return models.slice(0, 80);
  }

  // Groq
  const res = await fetchWithTimeout("https://api.groq.com/openai/v1/models", {
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new AiServiceError(
      "API_ERROR",
      `Groq models HTTP ${res.status}: ${sanitizeAiErrorText(errText, apiKey).slice(0, 180)}`
    );
  }
  const data = (await res.json()) as {
    data?: Array<{ id?: string; owned_by?: string }>;
  };
  return (data.data ?? [])
    .filter((m) => {
      const id = (m.id ?? "").toLowerCase();
      if (!id) return false;
      return !GROQ_EXCLUDED_PATTERNS.some((pat) => id.includes(pat));
    })
    .map((m) => ({
      id: m.id!,
      label: m.owned_by ? `${m.id} (${m.owned_by})` : m.id!,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

const EMPTY_CONFIG: AiConfig = {
  provider: "gemini",
  apiKeys: {
    gemini: "",
    openrouter: "",
    groq: "",
  },
  models: {},
};

function parseStoredConfig(raw: string): AiConfig {
  const parsed = JSON.parse(raw) as Partial<AiConfig>;
  const provider: AiProvider =
    parsed.provider === "openrouter" || parsed.provider === "groq"
      ? parsed.provider
      : "gemini";
  return {
    provider,
    apiKeys: {
      gemini: parsed.apiKeys?.gemini ?? "",
      openrouter: parsed.apiKeys?.openrouter ?? "",
      groq: parsed.apiKeys?.groq ?? "",
    },
    models: parsed.models ?? {},
  };
}

/**
 * Reads the userId-scoped BYOK config, migrating a single legacy (unscoped) key
 * into the scoped bucket on first read. Never logs or returns raw keys.
 */
export function getAiConfig(userId?: string): AiConfig {
  if (typeof window === "undefined") return EMPTY_CONFIG;
  const resolvedId = resolveAiUserId(userId);
  const scopedKey = aiStorageKey(resolvedId);
  try {
    const rawScoped = window.localStorage.getItem(scopedKey);
    if (rawScoped) return parseStoredConfig(rawScoped);

    if (resolvedId) {
      const legacyRaw = window.localStorage.getItem(AI_STORAGE_KEY);
      if (legacyRaw) {
        try {
          window.localStorage.setItem(scopedKey, legacyRaw);
        } catch {
          // Ignore storage quota / restricted mode errors
        }
        return parseStoredConfig(legacyRaw);
      }
    }
    return EMPTY_CONFIG;
  } catch {
    return EMPTY_CONFIG;
  }
}

export function saveAiConfig(config: AiConfig, userId?: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      aiStorageKey(resolveAiUserId(userId)),
      JSON.stringify(config)
    );
  } catch {
    // Ignore storage quota / restricted mode errors
  }
}

export function getActiveApiKey(config?: AiConfig, userId?: string): string {
  const cfg = config ?? getAiConfig(userId);
  return (cfg.apiKeys[cfg.provider] ?? "").trim();
}

export function hasActiveAiKey(userId?: string): boolean {
  return getActiveApiKey(undefined, userId).length > 0;
}

function clampTokens(tokens?: number): number {
  if (!tokens || !Number.isFinite(tokens)) return 800;
  return Math.max(128, Math.min(1600, Math.round(tokens)));
}

async function callGeminiModel(
  apiKey: string,
  model: string,
  opts: AiGenerateOptions
): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const generationConfig: Record<string, unknown> = {
    temperature: opts.temperature ?? 0.35,
    maxOutputTokens: clampTokens(opts.maxOutputTokens),
  };
  if (opts.jsonMode) {
    generationConfig.responseMimeType = "application/json";
  }

  const res = await fetchWithTimeout(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: opts.systemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: opts.userPrompt }],
        },
      ],
      generationConfig,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new AiServiceError(
      "API_ERROR",
      `Gemini (${model}) HTTP ${res.status}: ${sanitizeAiErrorText(errText, apiKey)}`
    );
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text =
    data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text.trim()) {
    throw new AiServiceError("API_ERROR", `Gemini (${model}) returned empty output.`);
  }
  return text.trim();
}

async function callOpenAiCompatible(
  url: string,
  apiKey: string,
  model: string,
  opts: AiGenerateOptions,
  extraHeaders?: Record<string, string>
): Promise<string> {
  const payload: Record<string, unknown> = {
    model,
    temperature: opts.temperature ?? 0.35,
    max_tokens: clampTokens(opts.maxOutputTokens),
    messages: [
      { role: "system", content: opts.systemPrompt },
      { role: "user", content: opts.userPrompt },
    ],
  };

  if (opts.jsonMode) {
    payload.response_format = { type: "json_object" };
  }

  const res = await fetchWithTimeout(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...(extraHeaders ?? {}),
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new AiServiceError(
      "API_ERROR",
      `HTTP ${res.status} (${model}): ${sanitizeAiErrorText(errText, apiKey)}`
    );
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content ?? "";
  if (!text.trim()) {
    throw new AiServiceError("API_ERROR", `Model (${model}) returned empty output.`);
  }
  return text.trim();
}

/**
 * Uniform multi-provider BYOK text generator with automatic fallback models on 404/rate-limit.
 */
export async function generateAiText(
  opts: AiGenerateOptions,
  userId?: string
): Promise<AiGenerateResult> {
  const config = getAiConfig(userId);
  const apiKey = getActiveApiKey(config);

  if (!apiKey) {
    throw new AiServiceError(
      "NO_API_KEY",
      "AI API Key is not configured."
    );
  }

  const customModel = config.models[config.provider]?.trim();
  const primaryModel = customModel || DEFAULT_PROVIDER_MODELS[config.provider];
  const candidates = [
    primaryModel,
    ...PROVIDER_FALLBACK_MODELS[config.provider].filter((m) => m !== primaryModel),
  ];

  const invokeModel = async (model: string): Promise<string> => {
    if (config.provider === "gemini") {
      return callGeminiModel(apiKey, model, opts);
    }
    if (config.provider === "openrouter") {
      const referer =
        typeof window !== "undefined" ? window.location.origin : "https://kuliah-hub.local";
      return callOpenAiCompatible(
        "https://openrouter.ai/api/v1/chat/completions",
        apiKey,
        model,
        opts,
        {
          "HTTP-Referer": referer,
          "X-Title": "Kuliah Hub (College System)",
        }
      );
    }
    return callOpenAiCompatible(
      "https://api.groq.com/openai/v1/chat/completions",
      apiKey,
      model,
      opts
    );
  };

  let lastErr: unknown;
  for (const model of candidates) {
    try {
      const text = await invokeModel(model);
      return { text, provider: config.provider, model };
    } catch (err) {
      lastErr =
        err instanceof AiServiceError
          ? new AiServiceError(
              err.code,
              sanitizeAiErrorText(err.message, apiKey)
            )
          : new AiServiceError(
              "API_ERROR",
              sanitizeAiErrorText(
                err instanceof Error ? err.message : String(err),
                apiKey
              )
            );
    }
  }
  throw lastErr;
}

function extractJsonObject<T>(raw: string): T {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  const jsonSlice =
    firstBrace !== -1 && lastBrace > firstBrace
      ? cleaned.slice(firstBrace, lastBrace + 1)
      : cleaned;

  try {
    return JSON.parse(jsonSlice) as T;
  } catch {
    throw new AiServiceError(
      "PARSE_ERROR",
      "AI response could not be parsed as valid JSON."
    );
  }
}

export async function testAiConnection(
  userId?: string
): Promise<{ model: string; provider: AiProvider }> {
  const result = await generateAiText(
    {
      systemPrompt: "Reply with exactly: OK",
      userPrompt: "Ping",
      maxOutputTokens: 128,
      temperature: 0,
    },
    userId
  );
  return { model: result.model, provider: result.provider };
}

/* -------------------------------------------------------------------------- */
/* OPSI A: AI STUDY COPILOT (Bedah unclear_points di /learning)               */
/* -------------------------------------------------------------------------- */

export interface StudyCopilotResult {
  conceptExplanation: string;
  practicalAnalogy: string;
  twoHourChecklist: string[];
  model: string;
  provider: AiProvider;
}

export async function analyzeUnclearPoint(params: {
  courseName: string;
  topic: string | null;
  unclearPoints: string;
  lang: Lang;
  program?: string | null;
  university?: string | null;
  userId?: string;
}): Promise<StudyCopilotResult> {
  const isId = params.lang === "id";
  const programLabel = (params.program ?? "").trim();
  const universityLabel = (params.university ?? "").trim();

  const persona = isId
    ? `Kamu adalah AI Study Copilot untuk ${programLabel || "seorang mahasiswa"}${
        universityLabel ? ` di ${universityLabel}` : ""
      }.`
    : `You are an AI Study Copilot for ${
        programLabel || "an undergraduate student"
      }${universityLabel ? ` at ${universityLabel}` : ""}.`;

  const systemPrompt = isId
    ? `${persona}
Kembalikan HANYA JSON valid dengan struktur:
{
  "conceptExplanation": "Penjelasan konsep yang terstruktur, jelas, dan mudah dipahami mahasiswa (maks 160 kata)",
  "practicalAnalogy": "Analogi praktis dunia nyata / sistem IT yang relatable (maks 90 kata)",
  "twoHourChecklist": ["Langkah 1 (0-30 mnt): ...", "Langkah 2 (30-75 mnt): ...", "Langkah 3 (75-105 mnt): ...", "Langkah 4 (105-120 mnt): ..."]
}`
    : `${persona}
Return ONLY valid JSON with this exact shape:
{
  "conceptExplanation": "Clear, structured concept explanation tailored to the student's level (max 160 words)",
  "practicalAnalogy": "Relatable real-world or IT systems analogy (max 90 words)",
  "twoHourChecklist": ["Step 1 (0-30m): ...", "Step 2 (30-75m): ...", "Step 3 (75-105m): ...", "Step 4 (105-120m): ..."]
}`;

  const userPrompt = [
    `Course: ${params.courseName}`,
    params.topic ? `Topic: ${params.topic}` : null,
    `Unclear Points: ${params.unclearPoints}`,
  ]
    .filter(Boolean)
    .join("\n");

  const res = await generateAiText({
    systemPrompt,
    userPrompt,
    maxOutputTokens: 900,
    temperature: 0.35,
    jsonMode: true,
  }, params.userId);

  const parsed = extractJsonObject<{
    conceptExplanation?: string;
    practicalAnalogy?: string;
    twoHourChecklist?: string[];
  }>(res.text);

  return {
    conceptExplanation:
      parsed.conceptExplanation?.trim() ||
      (isId ? "Penjelasan konsep belum tersedia." : "Concept explanation unavailable."),
    practicalAnalogy:
      parsed.practicalAnalogy?.trim() ||
      (isId ? "Analogi belum tersedia." : "Practical analogy unavailable."),
    twoHourChecklist: Array.isArray(parsed.twoHourChecklist)
      ? parsed.twoHourChecklist.filter((x) => typeof x === "string" && x.trim().length > 0)
      : [],
    model: res.model,
    provider: res.provider,
  };
}

/* -------------------------------------------------------------------------- */
/* OPSI B: AI SMART TASK PARSER (WA / Moodle -> Task Form di /tasks)          */
/* -------------------------------------------------------------------------- */

export interface ParsedTaskPayload {
  title: string;
  course_id: string | null;
  source: TaskSource;
  priority: Priority;
  due_date: string; // "YYYY-MM-DDTHH:mm" in local WIB or ""
  description: string;
  model: string;
  provider: AiProvider;
}

export async function parseTaskFromText(params: {
  rawText: string;
  courses: Course[];
  lang: Lang;
}): Promise<ParsedTaskPayload> {
  const todayWib = getWibDateKey();
  const courseCatalog = params.courses.map((c) => ({
    id: c.id,
    code: c.code ?? "",
    name: c.name,
  }));

  const systemPrompt = `You extract messy Indonesian/English WhatsApp or Moodle assignment announcements into structured JSON for a university task tracker.
Today in WIB (Asia/Jakarta, UTC+7) is ${todayWib}.
Active courses catalog: ${JSON.stringify(courseCatalog)}

Return ONLY valid JSON with keys:
{
  "title": "concise assignment title",
  "course_id": "exact matching course id from catalog or null if no match",
  "source": "elearning" | "dosen" | "personal",
  "priority": "low" | "medium" | "high",
  "due_date": "YYYY-MM-DDTHH:mm in WIB (Asia/Jakarta) or empty string if no deadline mentioned. If only date is mentioned without time, use 23:59",
  "description": "clean summary of instructions/requirements/submission format"
}
Rules:
- Use "elearning" if Moodle/LMS/portal upload is mentioned, "dosen" if instructed directly by lecturer/WA class group, else "personal".
- Never shift WIB time to UTC. Keep exact local WIB clock time in YYYY-MM-DDTHH:mm.`;

  const res = await generateAiText({
    systemPrompt,
    userPrompt: params.rawText.trim(),
    maxOutputTokens: 550,
    temperature: 0.1,
    jsonMode: true,
  });

  const parsed = extractJsonObject<{
    title?: string;
    course_id?: string | null;
    source?: string;
    priority?: string;
    due_date?: string;
    description?: string;
  }>(res.text);

  const validCourseIds = new Set(params.courses.map((c) => c.id));
  let matchedCourseId: string | null =
    parsed.course_id && validCourseIds.has(parsed.course_id) ? parsed.course_id : null;

  if (!matchedCourseId && parsed.course_id) {
    const needle = parsed.course_id.toLowerCase();
    const fallback = params.courses.find(
      (c) =>
        c.name.toLowerCase().includes(needle) ||
        (c.code && c.code.toLowerCase().includes(needle))
    );
    matchedCourseId = fallback?.id ?? null;
  }

  const source: TaskSource =
    parsed.source === "elearning" || parsed.source === "dosen" || parsed.source === "personal"
      ? parsed.source
      : "elearning";

  const priority: Priority =
    parsed.priority === "low" || parsed.priority === "medium" || parsed.priority === "high"
      ? parsed.priority
      : "medium";

  const dueRaw = (parsed.due_date ?? "").trim();
  const validDue = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dueRaw) ? dueRaw : "";

  return {
    title: (parsed.title ?? "").trim().slice(0, 140),
    course_id: matchedCourseId,
    source,
    priority,
    due_date: validDue,
    description: (parsed.description ?? "").trim(),
    model: res.model,
    provider: res.provider,
  };
}

/* -------------------------------------------------------------------------- */
/* OPSI C: HYBRID HEURISTIC + AI STRATEGIST (di /dashboard)                   */
/* -------------------------------------------------------------------------- */

export interface StrategicAnalysisResult {
  headline: string;
  priorities: Array<{
    urgency: "high" | "medium" | "low";
    action: string;
    reason: string;
  }>;
  studyFocus: string;
  model: string;
  provider: AiProvider;
}

export async function generateStrategicAnalysis(params: {
  heuristicScore: number;
  heuristicStatus: string;
  overdueCount: number;
  pendingUploadsCount: number;
  attendanceRisks: Array<{
    course: string;
    absentCount: number;
    maxAllowed: number;
    attendancePercent: number;
  }>;
  urgentTasks: Array<{
    title: string;
    course: string;
    dueDate: string | null;
    source: string;
    submissionState: string;
  }>;
  studyLoggedHours: string;
  studyTargetHours: string;
  studyPct: number;
  lang: Lang;
  program?: string | null;
  university?: string | null;
  userId?: string;
}): Promise<StrategicAnalysisResult> {
  const isId = params.lang === "id";
  const programLabel = (params.program ?? "").trim();
  const universityLabel = (params.university ?? "").trim();
  const personaId = `${
    programLabel ? `mahasiswa ${programLabel}` : "seorang mahasiswa"
  }${universityLabel ? ` di ${universityLabel}` : ""}`;
  const personaEn = `${
    programLabel ? `a ${programLabel} student` : "an undergraduate student"
  }${universityLabel ? ` at ${universityLabel}` : ""}`;

  const systemPrompt = isId
    ? `Kamu adalah Academic Strategist untuk ${personaId}.
Berdasarkan telemetri heuristik berikut, susun rencana prioritas aksi konkret minggu ini.
Kembalikan HANYA JSON valid:
{
  "headline": "Ringkasan kondisi 1 kalimat yang tegas & memotivasi",
  "priorities": [
    { "urgency": "high" | "medium" | "low", "action": "Aksi konkret", "reason": "Alasan singkat berbasis data" }
  ],
  "studyFocus": "Rekomendasi strategi Belajar Mandiri minggu ini (maks 50 kata)"
}
Maksimal 4 item di priorities.`
    : `You are an Academic Strategist for ${personaEn}.
Based on the deterministic telemetry below, produce a concrete weekly priority action plan.
Return ONLY valid JSON:
{
  "headline": "One-sentence crisp status summary",
  "priorities": [
    { "urgency": "high" | "medium" | "low", "action": "Concrete action", "reason": "Brief data-backed reason" }
  ],
  "studyFocus": "Recommended self-study focus for this week (max 50 words)"
}
Maximum 4 items in priorities.`;

  const userPrompt = JSON.stringify({
    score: `${params.heuristicScore}/100 (${params.heuristicStatus})`,
    overdueCount: params.overdueCount,
    pendingUploads48h: params.pendingUploadsCount,
    attendanceRisks: params.attendanceRisks,
    urgentTasks: params.urgentTasks,
    selfStudy: {
      loggedHours: params.studyLoggedHours,
      targetHours: params.studyTargetHours,
      completionPct: params.studyPct,
    },
  });

  const res = await generateAiText(
    {
      systemPrompt,
      userPrompt,
      maxOutputTokens: 850,
      temperature: 0.3,
      jsonMode: true,
    },
    params.userId
  );

  const parsed = extractJsonObject<{
    headline?: string;
    priorities?: Array<{
      urgency?: string;
      action?: string;
      reason?: string;
    }>;
    studyFocus?: string;
  }>(res.text);

  const priorities = Array.isArray(parsed.priorities)
    ? parsed.priorities.slice(0, 4).map((p) => ({
        urgency: (p.urgency === "high" || p.urgency === "low" ? p.urgency : "medium") as
          | "high"
          | "medium"
          | "low",
        action: (p.action ?? "").trim(),
        reason: (p.reason ?? "").trim(),
      }))
    : [];

  return {
    headline: (parsed.headline ?? "").trim(),
    priorities: priorities.filter((p) => p.action.length > 0),
    studyFocus: (parsed.studyFocus ?? "").trim(),
    model: res.model,
    provider: res.provider,
  };
}

/* -------------------------------------------------------------------------- */
/* OPSI D: GLOBAL FLIGHT COPILOT (Generative UI Action Cards, Cmd/Ctrl + K)   */
/* -------------------------------------------------------------------------- */

function formatCopilotContext(
  context: CopilotContext,
  lang: Lang
): string {
  const attendance = context.courses.map((course) => {
    const total = Math.max(0, course.totalMeetings || 0);
    const maxAllowed = total > 0 ? Math.floor(total * 0.25) : 0;
    const percent =
      total > 0 ? Math.round(((total - course.absentCount) / total) * 100) : 100;
    return {
      courseId: course.id,
      course: course.name,
      code: course.code ?? null,
      dayOfWeek: course.dayOfWeek,
      time:
        course.startTime && course.endTime
          ? `${course.startTime}-${course.endTime}`
          : course.startTime ?? null,
      room: course.room,
      absences: course.absentCount,
      totalMeetings: total,
      maxAllowedAbsences: maxAllowed,
      attendancePercent: percent,
      atRisk: total > 0 && course.absentCount >= maxAllowed,
    };
  });

  return JSON.stringify(
    {
      language: lang,
      todayWib: context.todayWib,
      currentMondayWib: context.currentMondayWib ?? getWibMondayKey(),
      currentMonthStartWib:
        context.currentMonthStartWib ?? `${context.todayWib.slice(0, 7)}-01`,
      activeSemester: context.semesterLabel ?? null,
      program: context.program ?? null,
      university: context.university ?? null,
      courses: attendance,
      openTasks: context.openTasks,
      openUnclearPoints: context.unclearPoints,
      weeklyStudyQuota: context.studyQuota ?? null,
      activeProjects: context.projects ?? [],
      upcomingEvents: context.upcomingEvents ?? [],
      dpaGuidance: context.dpaGuidance ?? [],
      currentWeeklyPlan: context.weeklyPlan ?? null,
      currentMonthlyPlan: context.monthlyPlan ?? null,
      semesterCompass: context.semesterCompass ?? null,
    },
    null,
    1
  );
}

function formatCopilotTranscript(messages: CopilotChatMessage[]): string {
  const history = clampCopilotHistory(messages);
  const lines = history.map(
    (message) => `${message.role === "user" ? "Student" : "Copilot"}: ${message.text}`
  );
  return lines.join("\n");
}

export interface FlightCopilotTurnParams {
  messages: CopilotChatMessage[];
  context: CopilotContext;
  lang: Lang;
  userId?: string;
}

export async function runFlightCopilotTurn(
  params: FlightCopilotTurnParams
): Promise<CopilotTurnResult> {
  const isId = params.lang === "id";
  const defaultWeekStart = params.context.currentMondayWib || getWibMondayKey();
  const defaultMonthStart =
    params.context.currentMonthStartWib || `${params.context.todayWib.slice(0, 7)}-01`;
  const todayWib = params.context.todayWib || getWibDateKey();

  const systemPrompt = isId
    ? `Kamu adalah Flight Copilot (Full-System Academic Agent) di "Kuliah Hub" untuk mahasiswa.
Kamu bisa membantu SELURUH operasi akademik di sistem: tugas (buat/update status), proyek & log progres, mata kuliah & jadwal, catatan kuliah, sesi belajar, rencana & evaluasi (mingguan/bulanan/semester), kompas semester, kalender akademik, serta bimbingan DPA.
Jawab ringkas, konkret, strategis, dan HANYA berdasarkan data telemetri yang diberikan. Jangan mengarang ID entitas.

Kembalikan HANYA JSON valid:
{
  "reply": "Jawaban eksekutif ringkas (maks 140 kata) dalam Bahasa Indonesia.",
  "cards": [ ...maks 8 kartu relevan siap simpan... ],
  "followUps": ["maks 3 pertanyaan/perintah lanjutan singkat"]
}

Daftar "type" kartu yang tersedia:
1. "project_draft": { "type":"project_draft", "name":"...", "category":"Web/AI/Riset/...", "description":"...", "status":"idea|planned|in_progress|completed|archived", "portfolioStatus":"no|maybe|yes", "startDate":"${todayWib}", "targetDate":"YYYY-MM-DD|", "relatedCourse":"nama matkul atau null", "notes":"..." }
2. "project_update_draft": { "type":"project_update_draft", "projectId":"id persis dr activeProjects atau null", "projectName":"...", "updateDate":"${todayWib}", "content":"ringkasan progres" }
3. "course_draft": { "type":"course_draft", "name":"...", "code":"...", "credits":3, "lecturer":"...", "dayOfWeek":1, "startTime":"HH:mm|", "endTime":"HH:mm|", "room":"...", "targetGrade":"A", "weeklyStudyTargetHours":2 }
4. "lecture_note_draft": { "type":"lecture_note_draft", "courseId":"id persis atau null", "courseName":"...", "meetingNumber":1, "noteDate":"${todayWib}", "topic":"...", "keyConcepts":"...", "notes":"...", "unclearPoints":"...", "conclusion":"..." }
5. "task_draft": { "type":"task_draft", "title":"...", "courseId":"id persis atau null", "courseName":"...|null", "source":"elearning|dosen|personal", "priority":"low|medium|high", "dueDate":"YYYY-MM-DDTHH:mm WIB|", "description":"..." }
6. "task_status_draft": { "type":"task_status_draft", "taskId":"id persis dr openTasks", "taskTitle":"...", "status":"inbox|planned|in_progress|review|done", "submissionState":"not_started|drafting|ready_to_upload|submitted" }
7. "study_sprint": { "type":"study_sprint", "courseId":"id persis atau null", "courseName":"...", "topic":"...", "durationMinutes":60, "reason":"..." }
8. "schedule_brief": { "type":"schedule_brief", "items":[{ "courseName":"...", "time":"HH:mm-HH:mm", "room":"...|null", "alert":"opsional" }] }
9. "note_clarify": { "type":"note_clarify", "topic":"...", "summary":"...", "actionTip":"..." }
10. "weekly_plan_draft": { "type":"weekly_plan_draft", "weekStart":"${defaultWeekStart}", "nextPriorities":"- ...", "taskOpen":"...", "taskNextDeadline":"...", "learningWhat":"..." }
11. "weekly_review_draft": { "type":"weekly_review_draft", "weekStart":"${defaultWeekStart}", "academicDone":"...", "academicPending":"...", "academicUnclear":"...", "learningProgress":"...", "projectProgress":"...", "projectBlocked":"...", "nextImprove":"..." }
12. "monthly_plan_draft": { "type":"monthly_plan_draft", "monthStart":"${defaultMonthStart}", "focus":"...", "academicGoals":"...", "projectGoals":"...", "priorities":"...", "notes":"..." }
13. "monthly_review_draft": { "type":"monthly_review_draft", "monthStart":"${defaultMonthStart}", "academicDone":"...", "academicPending":"...", "academicUnclear":"...", "learningSummary":"...", "projectProgress":"...", "problems":"...", "improvements":"...", "nextFocus":"..." }
14. "semester_compass_draft": { "type":"semester_compass_draft", "focus":"1 kalimat visi", "academicGoals":"...", "learningGoals":"...", "projectGoals":"...", "priorities":"..." }
15. "semester_review_draft": { "type":"semester_review_draft", "academicProgress":"...", "skillGrowth":"...", "selfLearning":"...", "projectSummary":"...", "portfolioSummary":"...", "problems":"...", "improvements":"...", "nextFocus":"..." }
16. "academic_event_draft": { "type":"academic_event_draft", "name":"...", "eventType":"Midterm (UTS)|Final Exam (UAS)|Course Registration (KRS)|Tuition Payment|Holiday|Administrative|Other", "startDate":"YYYY-MM-DD", "endDate":"YYYY-MM-DD|", "notes":"..." }
17. "dpa_guidance_draft": { "type":"dpa_guidance_draft", "meetingNumber":1, "guidanceDate":"${todayWib}", "topic":"...", "notes":"...", "isCompleted":false }

Aturan wajib:
- Selalu pilih kartu yang TEPAT untuk mengeksekusi permintaan user (mis. minta buat proyek baru -> keluarkan "project_draft" dan boleh dibundel dengan "task_draft" langkah awalnya; minta log progres -> "project_update_draft"; minta tambah matkul -> "course_draft"; minta buat catatan -> "lecture_note_draft"; minta tandai tugas -> "task_status_draft"; minta evaluasi mingguan/bulanan/semester -> "*_review_draft"; minta bimbingan DPA -> "dpa_guidance_draft").
- Gunakan HANYA courseId/projectId/taskId persis dari katalog telemetri; jika tidak yakin, null (untuk task_status_draft wajib taskId valid).
- Waktu & tanggal wajib WIB (Asia/Jakarta).`
    : `You are the Flight Copilot (Full-System Academic Agent) inside "Kuliah Hub" for university students.
You can assist and execute EVERY academic workflow in the system: tasks (create/update status), projects & progress logs, courses & schedules, lecture notes, study sprints, plans & reviews (weekly/monthly/semester), semester compass, academic calendar events, and DPA guidance.
Answer briefly, strategically, and ONLY from the telemetry provided. Never invent entity IDs.

Return ONLY valid JSON:
{
  "reply": "Concise executive answer (max 140 words) in English.",
  "cards": [ ...up to 8 relevant actionable cards... ],
  "followUps": ["max 3 short follow-up prompts"]
}

Supported card "type" shapes:
1. "project_draft": { "type":"project_draft", "name":"...", "category":"Web/AI/Research/...", "description":"...", "status":"idea|planned|in_progress|completed|archived", "portfolioStatus":"no|maybe|yes", "startDate":"${todayWib}", "targetDate":"YYYY-MM-DD|", "relatedCourse":"course name or null", "notes":"..." }
2. "project_update_draft": { "type":"project_update_draft", "projectId":"exact id from activeProjects or null", "projectName":"...", "updateDate":"${todayWib}", "content":"progress note" }
3. "course_draft": { "type":"course_draft", "name":"...", "code":"...", "credits":3, "lecturer":"...", "dayOfWeek":1, "startTime":"HH:mm|", "endTime":"HH:mm|", "room":"...", "targetGrade":"A", "weeklyStudyTargetHours":2 }
4. "lecture_note_draft": { "type":"lecture_note_draft", "courseId":"exact id or null", "courseName":"...", "meetingNumber":1, "noteDate":"${todayWib}", "topic":"...", "keyConcepts":"...", "notes":"...", "unclearPoints":"...", "conclusion":"..." }
5. "task_draft": { "type":"task_draft", "title":"...", "courseId":"exact id or null", "courseName":"...|null", "source":"elearning|dosen|personal", "priority":"low|medium|high", "dueDate":"YYYY-MM-DDTHH:mm WIB|", "description":"..." }
6. "task_status_draft": { "type":"task_status_draft", "taskId":"exact id from openTasks", "taskTitle":"...", "status":"inbox|planned|in_progress|review|done", "submissionState":"not_started|drafting|ready_to_upload|submitted" }
7. "study_sprint": { "type":"study_sprint", "courseId":"exact id or null", "courseName":"...", "topic":"...", "durationMinutes":60, "reason":"..." }
8. "schedule_brief": { "type":"schedule_brief", "items":[{ "courseName":"...", "time":"HH:mm-HH:mm", "room":"...|null", "alert":"optional" }] }
9. "note_clarify": { "type":"note_clarify", "topic":"...", "summary":"...", "actionTip":"..." }
10. "weekly_plan_draft": { "type":"weekly_plan_draft", "weekStart":"${defaultWeekStart}", "nextPriorities":"- ...", "taskOpen":"...", "taskNextDeadline":"...", "learningWhat":"..." }
11. "weekly_review_draft": { "type":"weekly_review_draft", "weekStart":"${defaultWeekStart}", "academicDone":"...", "academicPending":"...", "academicUnclear":"...", "learningProgress":"...", "projectProgress":"...", "projectBlocked":"...", "nextImprove":"..." }
12. "monthly_plan_draft": { "type":"monthly_plan_draft", "monthStart":"${defaultMonthStart}", "focus":"...", "academicGoals":"...", "projectGoals":"...", "priorities":"...", "notes":"..." }
13. "monthly_review_draft": { "type":"monthly_review_draft", "monthStart":"${defaultMonthStart}", "academicDone":"...", "academicPending":"...", "academicUnclear":"...", "learningSummary":"...", "projectProgress":"...", "problems":"...", "improvements":"...", "nextFocus":"..." }
14. "semester_compass_draft": { "type":"semester_compass_draft", "focus":"1-sentence vision", "academicGoals":"...", "learningGoals":"...", "projectGoals":"...", "priorities":"..." }
15. "semester_review_draft": { "type":"semester_review_draft", "academicProgress":"...", "skillGrowth":"...", "selfLearning":"...", "projectSummary":"...", "portfolioSummary":"...", "problems":"...", "improvements":"...", "nextFocus":"..." }
16. "academic_event_draft": { "type":"academic_event_draft", "name":"...", "eventType":"Midterm (UTS)|Final Exam (UAS)|Course Registration (KRS)|Tuition Payment|Holiday|Administrative|Other", "startDate":"YYYY-MM-DD", "endDate":"YYYY-MM-DD|", "notes":"..." }
17. "dpa_guidance_draft": { "type":"dpa_guidance_draft", "meetingNumber":1, "guidanceDate":"${todayWib}", "topic":"...", "notes":"...", "isCompleted":false }

Rules:
- Always emit the exact actionable card(s) matching the user request (e.g. create a project -> "project_draft" + optional starter "task_draft"s; log progress -> "project_update_draft"; add course -> "course_draft"; capture lecture note -> "lecture_note_draft"; update task status -> "task_status_draft"; reflect/evaluate -> "*_review_draft"; log DPA session -> "dpa_guidance_draft").
- Use ONLY exact courseId/projectId/taskId values from telemetry; otherwise null (task_status_draft requires a valid taskId).
- Express all dates/times in WIB (Asia/Jakarta).`;

  const userPrompt = isId
    ? `Telemetri semester aktif:\n${formatCopilotContext(params.context, params.lang)}\n\nRiwayat percakapan:\n${formatCopilotTranscript(
        params.messages
      )}\n\nJawab permintaan terakhir mahasiswa dalam JSON.`
    : `Active semester telemetry:\n${formatCopilotContext(
        params.context,
        params.lang
      )}\n\nConversation history:\n${formatCopilotTranscript(
        params.messages
      )}\n\nAnswer the student's latest request in JSON.`;

  const res = await generateAiText(
    {
      systemPrompt,
      userPrompt,
      maxOutputTokens: 1600,
      temperature: 0.35,
      jsonMode: true,
    },
    params.userId
  );

  const parsed = extractJsonObject<unknown>(res.text);
  const normalized = normalizeCopilotTurn(parsed, {
    validCourseIds: params.context.courses.map((course) => course.id),
    validProjectIds: (params.context.projects ?? [])
      .map((p) => p.id)
      .filter((id): id is string => Boolean(id)),
    validTaskIds: params.context.openTasks
      .map((t) => t.id)
      .filter((id): id is string => Boolean(id)),
    lang: params.lang,
    defaultWeekStart,
    defaultMonthStart,
    defaultToday: todayWib,
  });

  return {
    ...normalized,
    model: res.model,
    provider: res.provider,
  };
}

/* -------------------------------------------------------------------------- */
/* OPSI E: AI COMPASS ARCHITECT (Draft 4 pilar Kompas Semester)               */
/* -------------------------------------------------------------------------- */

export interface SemesterCompassDraft {
  focus: string;
  academic_goals: string;
  learning_goals: string;
  project_goals: string;
  priorities: string;
  model: string;
  provider: AiProvider;
}

export async function draftSemesterCompass(params: {
  semesterNumber: number;
  courses: Array<Pick<Course, "name" | "code" | "credits">>;
  projects: Array<{ name: string; status?: string | null }>;
  activeTasks: Array<{ title: string; dueDate?: string | null }>;
  program?: string | null;
  university?: string | null;
  lang: Lang;
  userId?: string;
}): Promise<SemesterCompassDraft> {
  const isId = params.lang === "id";
  const programLabel = (params.program ?? "").trim();
  const universityLabel = (params.university ?? "").trim();

  const systemPrompt = isId
    ? `Kamu adalah AI Compass Architect untuk ${programLabel || "seorang mahasiswa"}${
        universityLabel ? ` di ${universityLabel}` : ""
      }.
Susun draf Kompas Semester ${params.semesterNumber} yang realistis dan terhubung dengan data nyata.
Gunakan Bahasa Indonesia. Setiap field tujuan berupa 2-3 baris poin diawali "- ".

Kembalikan HANYA JSON valid:
{
  "focus": "1 kalimat visi strategis utama semester (maks 140 karakter)",
  "academic_goals": "- target IPS/nilai konkret\\n- penguasaan materi kunci",
  "learning_goals": "- keahlian teknis yang ingin dikuasai\\n- sumber belajar spesifik",
  "project_goals": "- proyek/portofolio yang ingin dirilis\\n- bukti capaian",
  "priorities": "- kebiasaan disiplin harian\\n- ritme konsultasi DPA"
}`
    : `You are the AI Compass Architect for ${
        programLabel || "an undergraduate student"
      }${universityLabel ? ` at ${universityLabel}` : ""}.
Draft a realistic Semester ${params.semesterNumber} Compass grounded in the real telemetry below.
Write in English. Each goal field must contain 2-3 lines starting with "- ".

Return ONLY valid JSON:
{
  "focus": "one-sentence strategic vision for the semester (max 140 chars)",
  "academic_goals": "- concrete GPA/grade target\\n- key mastery outcomes",
  "learning_goals": "- technical skills to acquire\\n- specific learning resources",
  "project_goals": "- projects/portfolio deliverables\\n- tangible proof of work",
  "priorities": "- daily discipline habit\\n- DPA advisory cadence"
}`;

  const userPrompt = JSON.stringify({
    semesterNumber: params.semesterNumber,
    courses: params.courses.map((course) => ({
      name: course.name,
      code: course.code ?? null,
      credits: course.credits,
    })),
    activeProjects: params.projects,
    activeTasks: params.activeTasks,
  });

  const res = await generateAiText(
    {
      systemPrompt,
      userPrompt,
      maxOutputTokens: 900,
      temperature: 0.45,
      jsonMode: true,
    },
    params.userId
  );

  const parsed = extractJsonObject<{
    focus?: string;
    academic_goals?: string;
    learning_goals?: string;
    project_goals?: string;
    priorities?: string;
  }>(res.text);

  const clean = (value: string | undefined): string => {
    if (typeof value !== "string") return "";
    return value.trim().slice(0, 2000);
  };

  return {
    focus: clean(parsed.focus).slice(0, 200),
    academic_goals: clean(parsed.academic_goals),
    learning_goals: clean(parsed.learning_goals),
    project_goals: clean(parsed.project_goals),
    priorities: clean(parsed.priorities),
    model: res.model,
    provider: res.provider,
  };
}
