import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createClient as createServerCookieClient } from "@/lib/supabase/server";

export const ECOSYSTEM_CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-ecosystem-key",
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

export type ApiAuthContext =
  | {
      ok: true;
      supabase: SupabaseClient;
      userId: string;
      authMode: "jwt" | "ecosystem_key" | "cookie";
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

/**
 * Dual-path authentication for Ecosystem APIs:
 * 1) Authorization: Bearer <JWT> (or Bearer <ECOSYSTEM_API_KEY>)
 * 2) x-ecosystem-key header paired with server-only SUPABASE_SERVICE_ROLE_KEY + ECOSYSTEM_USER_ID
 * 3) Authenticated browser session cookies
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
  const ecosystemHeader = request.headers.get("x-ecosystem-key")?.trim() ?? "";

  const expectedEcoKey = process.env.ECOSYSTEM_API_KEY?.trim() ?? "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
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
    error: "Unauthorized. Provide Bearer JWT, session cookie, or valid x-ecosystem-key.",
  };
}

/**
 * Enforces CSRF protection for cookie-authenticated state-changing requests.
 * Requires JSON Content-Type and same-origin Origin header (when sent by browser).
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
