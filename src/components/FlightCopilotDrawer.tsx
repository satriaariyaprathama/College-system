"use client";

import { useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { FlightAiWorkspace } from "@/components/FlightAiWorkspace";

export interface FlightCopilotDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function FlightCopilotDrawer({ open, onClose }: FlightCopilotDrawerProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex justify-end bg-slate-950/70 backdrop-blur-xs kh-backdrop-in"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.ai.copilot.drawerTitle}
        className="kh-drawer-in flex h-dvh w-full max-w-full flex-col border-l border-slate-800 bg-[#0B1120] text-slate-100 shadow-2xl sm:max-w-md"
        onClick={(event) => event.stopPropagation()}
      >
        <FlightAiWorkspace variant="drawer" active={open} onClose={onClose} />
      </div>
    </div>
  );
}
