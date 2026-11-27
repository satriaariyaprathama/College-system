import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { createClient as createServerCookieClient } from "@/lib/supabase/server";

export const ECOSYSTEM_CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, x-ecosystem-key, x-nexus-pulse-key, x-nexus-link-token",
};

export function corsJson(body: unknown, status: number = 200) {
  return NextResponse.json(body, {
    status,
    headers: ECOSYSTEM_CORS_HEADERS,
  });
}

export function corsOptions() {
  return new NextResponse(null, {
    status: 204,
    headers: ECOSYSTEM_CORS_HEADERS,
  });
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function sha256Hex(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export type ApiAuthContext =
  | {
      ok: true;
      supabase: SupabaseClient;
      userId: string;
      authMode: "link_token" | "jwt" | "ecosystem_key" | "cookie";
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

/**
 * Multi-path authentication for Ecosystem & Nexus OS APIs:
 * 1) Per-User Nexus Link Token via x-nexus-link-token or Bearer nx_... (SHA-256 lookup, ignores ?user_id=)
 * 2) x-ecosystem-key / x-nexus-pulse-key paired with SUPABASE_SERVICE_ROLE_KEY + ECOSYSTEM_USER_ID
 * 3) Authorization: Bearer <JWT>
 * 4) Authenticated browser session cookies
 */
export async function resolveApiContext(request: NextRequest): Promise<ApiAuthContext> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return { ok: false, status: 500, error: "Supabase environment is not configured." };
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const linkTokenHeader = request.headers.get("x-nexus-link-token")?.trim() ?? "";
  const linkToken = linkTokenHeader || (bearerToken.startsWith("nx_") ? bearerToken : "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";

  if (linkToken) {
    if (!serviceRoleKey) {
      return {
        ok: false,
        status: 503,
        error: "SUPABASE_SERVICE_ROLE_KEY is required for Nexus Link Token verification.",
      };
    }
    const adminClient = createSupabaseClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const tokenHash = sha256Hex(linkToken);
    const { data: tokenRow, error: tokenErr } = await adminClient
      .from("nexus_link_tokens")
      .select("id, user_id")
      .eq("token_hash", tokenHash)
      .is("revoked_at", null)
      .maybeSingle();

    if (tokenErr || !tokenRow?.user_id) {
      return { ok: false, status: 401, error: "Invalid or revoked Nexus Link Token." };
    }

    await adminClient
      .from("nexus_link_tokens")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", tokenRow.id);

    return {
      ok: true,
      supabase: adminClient,
      userId: tokenRow.user_id,
      authMode: "link_token",
    };
  }

  const ecosystemHeader =
    request.headers.get("x-ecosystem-key")?.trim() ??
    request.headers.get("x-nexus-pulse-key")?.trim() ??
    "";
  const expectedEcoKey =
    process.env.ECOSYSTEM_API_KEY?.trim() ??
    process.env.NEXUS_PULSE_KEY?.trim() ??
    "";
  const ecosystemUserId = process.env.ECOSYSTEM_USER_ID?.trim() ?? "";

  const candidateEcoKey = ecosystemHeader || bearerToken;
  if (candidateEcoKey && expectedEcoKey && safeCompare(candidateEcoKey, expectedEcoKey)) {
    if (!serviceRoleKey || !ecosystemUserId) {
      return {
        ok: false,
        status: 500,
        error: "Server ecosystem credentials (SUPABASE_SERVICE_ROLE_KEY / ECOSYSTEM_USER_ID) are incomplete.",
      };
    }
    const adminClient = createSupabaseClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    return {
      ok: true,
      supabase: adminClient,
      userId: ecosystemUserId,
      authMode: "ecosystem_key",
    };
  }

  if (bearerToken) {
    const tokenClient = createSupabaseClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${bearerToken}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const {
      data: { user },
      error,
    } = await tokenClient.auth.getUser(bearerToken);
    if (!error && user) {
      return {
        ok: true,
        supabase: tokenClient,
        userId: user.id,
        authMode: "jwt",
      };
    }
    return { ok: false, status: 401, error: "Invalid or expired Bearer token." };
  }

  const cookieClient = await createServerCookieClient();
  const {
    data: { user },
  } = await cookieClient.auth.getUser();
  if (user) {
    return {
      ok: true,
      supabase: cookieClient,
      userId: user.id,
      authMode: "cookie",
    };
  }

  return {
    ok: false,
    status: 401,
    error: "Unauthorized. Provide Nexus Link Token, Bearer JWT, session cookie, or valid ecosystem key.",
  };
}

/**
 * Enforces CSRF protection for cookie-authenticated state-changing requests.
 */
export function verifyCookieMutationOrigin(request: NextRequest): string | null {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return "Content-Type must be application/json.";
  }

  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return "Cross-origin cookie mutation is not allowed.";
  }

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site" && fetchSite !== "none") {
    return "Cross-site cookie mutation is not allowed.";
  }

  return null;
}
