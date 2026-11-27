import { createHash, randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { corsJson, corsOptions, resolveApiContext, verifyCookieMutationOrigin } from "@/lib/api-auth";

export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(request: NextRequest) {
  const auth = await resolveApiContext(request);
  if (!auth.ok) {
    return corsJson({ success: false, error: auth.error }, auth.status);
  }
  if (auth.authMode === "link_token") {
    return corsJson({ success: false, error: "Session auth required to manage tokens." }, 403);
  }

  const { data, error } = await auth.supabase
    .from("nexus_link_tokens")
    .select("id, label, token_prefix, last_used_at, created_at")
    .eq("user_id", auth.userId)
    .is("revoked_at", null)
    .order("created_at", { ascending: false });

  if (error) {
    return corsJson({ success: false, error: error.message }, 500);
  }

  return corsJson({ success: true, tokens: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await resolveApiContext(request);
  if (!auth.ok) {
    return corsJson({ success: false, error: auth.error }, auth.status);
  }
  if (auth.authMode === "link_token") {
    return corsJson({ success: false, error: "Session auth required to mint tokens." }, 403);
  }
  if (auth.authMode === "cookie") {
    const csrfErr = verifyCookieMutationOrigin(request);
    if (csrfErr) return corsJson({ success: false, error: csrfErr }, 403);
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const label =
    typeof body.label === "string" && body.label.trim()
      ? body.label.trim().slice(0, 60)
      : "Nexus OS";

  const rawToken = `nx_col_${randomBytes(24).toString("hex")}`;
  const tokenPrefix = rawToken.slice(0, 10);
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");

  const { data, error } = await auth.supabase
    .from("nexus_link_tokens")
    .insert({
      user_id: auth.userId,
      label,
      token_hash: tokenHash,
      token_prefix: tokenPrefix,
    })
    .select("id, label, token_prefix, last_used_at, created_at")
    .single();

  if (error) {
    return corsJson({ success: false, error: error.message }, 500);
  }

  return corsJson({ success: true, rawToken, token: data }, 201);
}

export async function DELETE(request: NextRequest) {
  const auth = await resolveApiContext(request);
  if (!auth.ok) {
    return corsJson({ success: false, error: auth.error }, auth.status);
  }
  if (auth.authMode === "link_token") {
    return corsJson({ success: false, error: "Session auth required to revoke tokens." }, 403);
  }
  if (auth.authMode === "cookie") {
    const csrfErr = verifyCookieMutationOrigin(request);
    if (csrfErr) return corsJson({ success: false, error: csrfErr }, 403);
  }

  const tokenId = request.nextUrl.searchParams.get("id")?.trim() ?? "";
  if (!tokenId) {
    return corsJson({ success: false, error: "Token id is required." }, 400);
  }

  const { error } = await auth.supabase
    .from("nexus_link_tokens")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", tokenId)
    .eq("user_id", auth.userId);

  if (error) {
    return corsJson({ success: false, error: error.message }, 500);
  }

  return corsJson({ success: true });
}
