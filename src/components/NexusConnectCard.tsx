"use client";

import { useEffect, useState } from "react";
import { Check, Copy, KeyRound, Link2, Plus, Trash2 } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { Button, Card, Input, useToast } from "@/components/ui";

interface NexusTokenRow {
  id: string;
  label: string;
  token_prefix: string;
  last_used_at: string | null;
  created_at: string;
}

export function NexusConnectCard() {
  const { lang } = useLanguage();
  const toast = useToast();
  const isId = lang === "id";

  const [tokens, setTokens] = useState<NexusTokenRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [label, setLabel] = useState("Nexus OS");
  const [creating, setCreating] = useState(false);
  const [oneTimeToken, setOneTimeToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/nexus-tokens", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && Array.isArray(d.tokens)) setTokens(d.tokens);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleGenerate() {
    if (!label.trim() || creating) return;
    setCreating(true);
    try {
      const res = await fetch("/api/nexus-tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: label.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        toast.error(data?.error || "Failed to generate token");
        return;
      }
      setOneTimeToken(data.rawToken);
      setCopied(false);
      setTokens((prev) => [data.token, ...prev]);
      toast.success(
        isId ? "Nexus Link Token dibuat (tampil sekali)." : "Nexus Link Token created (shown once)."
      );
    } catch {
      toast.error("Network error generating token.");
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(id: string) {
    try {
      const res = await fetch(`/api/nexus-tokens?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Failed to revoke token.");
        return;
      }
      setTokens((prev) => prev.filter((t) => t.id !== id));
      toast.info(isId ? "Token dicabut." : "Token revoked.");
    } catch {
      toast.error("Network error revoking token.");
    }
  }

  async function handleCopy() {
    if (!oneTimeToken) return;
    try {
      await navigator.clipboard.writeText(oneTimeToken);
      setCopied(true);
    } catch {
      toast.error(isId ? "Salin manual dari kotak token." : "Copy manually from box.");
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-400">
            <Link2 size={16} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100">Nexus OS · Link Token</h2>
            <p className="text-xs text-slate-400">
              {isId
                ? "Tautkan Kuliah Hub ke Nexus OS dengan Per-User Link Token (SHA-256 Zero-Reveal)."
                : "Connect Kuliah Hub to Nexus OS via a personal Link Token (SHA-256 Zero-Reveal)."}
            </p>
          </div>
        </div>
      </div>

      {oneTimeToken && (
        <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/25 p-3 space-y-2">
          <p className="text-[11px] font-semibold text-emerald-300">
            {isId
              ? "Salin token sekarang — tidak akan ditampilkan kembali:"
              : "Copy token now — it will never be displayed again:"}
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded bg-slate-950/80 px-2.5 py-1.5 font-mono text-xs text-slate-100">
              {oneTimeToken}
            </code>
            <Button type="button" variant="secondary" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? (isId ? "Tersalin" : "Copied") : isId ? "Salin" : "Copy"}
            </Button>
          </div>
        </div>
      )}

      <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800/80 bg-[#0B1120]">
        {loading ? (
          <div className="px-3 py-3 text-xs text-slate-500">
            {isId ? "Memuat token..." : "Loading tokens..."}
          </div>
        ) : tokens.length === 0 ? (
          <div className="px-3 py-3 text-xs text-slate-500">
            {isId ? "Belum ada Link Token aktif." : "No active Link Tokens yet."}
          </div>
        ) : (
          tokens.map((tok) => (
            <div key={tok.id} className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <KeyRound size={13} className="text-slate-500 shrink-0" />
                <span className="font-medium text-slate-200 truncate">{tok.label}</span>
                <code className="font-mono text-[11px] text-slate-400">
                  {tok.token_prefix}••••••
                </code>
              </div>
              <button
                type="button"
                onClick={() => void handleRevoke(tok.id)}
                className="p-1 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                title={isId ? "Cabut" : "Revoke"}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="flex items-center gap-2">
        <Input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Nexus OS"
          maxLength={60}
          className="flex-1"
        />
        <Button type="button" onClick={() => void handleGenerate()} disabled={creating || !label.trim()}>
          <Plus size={14} /> {isId ? "Buat Token" : "Generate Token"}
        </Button>
      </div>
    </Card>
  );
}
