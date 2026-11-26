import type { Course, Priority, TaskSource } from "@/lib/types";
import type { Lang } from "@/lib/i18n";
import { getWibDateKey } from "@/lib/date";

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

export const DEFAULT_PROVIDER_MODELS: Record<AiProvider, string> = {
  gemini: "gemini-2.5-flash-lite",
  openrouter: "google/gemini-2.0-flash-001",
  groq: "llama-3.3-70b-versatile",
};

const PROVIDER_FALLBACK_MODELS: Record<AiProvider, string[]> = {
  gemini: ["gemini-2.5-flash-lite", "gemini-2.0-flash"],
  openrouter: ["google/gemini-2.0-flash-001", "meta-llama/llama-3.3-70b-instruct:free"],
  groq: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"],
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

export function getAiConfig(): AiConfig {
  if (typeof window === "undefined") return EMPTY_CONFIG;
  try {
    const raw = window.localStorage.getItem(AI_STORAGE_KEY);
    if (!raw) return EMPTY_CONFIG;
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
  } catch {
    return EMPTY_CONFIG;
  }
}

export function saveAiConfig(config: AiConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AI_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota / restricted mode errors
  }
}

export function getActiveApiKey(config: AiConfig = getAiConfig()): string {
  return (config.apiKeys[config.provider] ?? "").trim();
}

export function hasActiveAiKey(): boolean {
  return getActiveApiKey().length > 0;
}

function clampTokens(tokens?: number): number {
  if (!tokens || !Number.isFinite(tokens)) return 800;
  return Math.max(128, Math.min(1200, Math.round(tokens)));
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
  opts: AiGenerateOptions
): Promise<AiGenerateResult> {
  const config = getAiConfig();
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
      lastErr = err;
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

export async function testAiConnection(): Promise<{ model: string; provider: AiProvider }> {
  const result = await generateAiText({
    systemPrompt: "Reply with exactly: OK",
    userPrompt: "Ping",
    maxOutputTokens: 128,
    temperature: 0,
  });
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
}): Promise<StudyCopilotResult> {
  const isId = params.lang === "id";
  const systemPrompt = isId
    ? `Kamu adalah AI Study Copilot untuk mahasiswa S1 Sistem Informasi Universitas Ahmad Dahlan (UAD).
Kembalikan HANYA JSON valid dengan struktur:
{
  "conceptExplanation": "Penjelasan konsep yang terstruktur, jelas, dan mudah dipahami mahasiswa S1 Sistem Informasi (maks 160 kata)",
  "practicalAnalogy": "Analogi praktis dunia nyata / sistem IT yang relatable (maks 90 kata)",
  "twoHourChecklist": ["Langkah 1 (0-30 mnt): ...", "Langkah 2 (30-75 mnt): ...", "Langkah 3 (75-105 mnt): ...", "Langkah 4 (105-120 mnt): ..."]
}`
    : `You are an AI Study Copilot for an Information Systems (S1) undergraduate student at UAD.
Return ONLY valid JSON with this exact shape:
{
  "conceptExplanation": "Clear, structured concept explanation tailored to an IS undergraduate (max 160 words)",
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
  });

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
}): Promise<StrategicAnalysisResult> {
  const isId = params.lang === "id";
  const systemPrompt = isId
    ? `Kamu adalah Academic Strategist untuk mahasiswa S1 Sistem Informasi.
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
    : `You are an Academic Strategist for an Information Systems undergraduate.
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

  const res = await generateAiText({
    systemPrompt,
    userPrompt,
    maxOutputTokens: 850,
    temperature: 0.3,
    jsonMode: true,
  });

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
