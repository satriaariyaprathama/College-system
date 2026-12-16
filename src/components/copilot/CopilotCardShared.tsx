"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { useLanguage } from "@/context/LanguageContext";

export type CardTone = "blue" | "emerald" | "amber" | "violet";

export function CardShell({
  title,
  children,
  tone = "blue",
}: {
  title: string;
  children: ReactNode;
  tone?: CardTone;
}) {
  const tones: Record<CardTone, string> = {
    blue: "border-blue-500/30 bg-blue-950/15",
    emerald: "border-emerald-500/30 bg-emerald-950/15",
    amber: "border-amber-500/30 bg-amber-950/20",
    violet: "border-violet-500/30 bg-violet-950/15",
  };
  return (
    <div className={`rounded-xl border p-3 space-y-2 ${tones[tone]}`}>
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">{title}</p>
      {children}
    </div>
  );
}

export function CardActionFooter({
  href,
  linkLabel,
  linkColorClass = "text-blue-300",
  linkIcon,
  onNavigate,
  saved,
  saving,
  disabled,
  saveLabel,
  saveIcon,
  onSave,
}: {
  href?: string;
  linkLabel?: string;
  linkColorClass?: string;
  linkIcon?: ReactNode;
  onNavigate?: () => void;
  saved: boolean;
  saving: boolean;
  disabled?: boolean;
  saveLabel: string;
  saveIcon?: ReactNode;
  onSave: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
      {href && linkLabel ? (
        <Link
          href={href}
          onClick={() => onNavigate?.()}
          className={`inline-flex items-center gap-1 text-[10px] font-medium hover:underline ${linkColorClass}`}
        >
          {linkIcon}
          {linkLabel}
        </Link>
      ) : (
        <span />
      )}
      {saved ? (
        <Badge color="emerald" className="kh-save-pulse">
          <CheckCircle2 size={11} className="mr-1" /> {t.ai.copilot.savedTaskBadge}
        </Badge>
      ) : (
        <Button onClick={onSave} disabled={saving || disabled} className="!text-[11px] !py-1">
          {saving ? <Loader2 size={12} className="animate-spin" /> : saveIcon ?? <CheckCircle2 size={12} />}
          {saveLabel}
        </Button>
      )}
    </div>
  );
}
