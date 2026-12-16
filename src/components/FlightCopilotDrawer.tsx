"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "@/context/LanguageContext";
import { FlightAiWorkspace } from "@/components/FlightAiWorkspace";

const emptySubscribe = () => () => {};

export interface FlightCopilotDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function FlightCopilotDrawer({ open, onClose }: FlightCopilotDrawerProps) {
  const { t } = useLanguage();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex justify-end bg-slate-950/70 backdrop-blur-xs kh-backdrop-in overscroll-contain"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.ai.copilot.drawerTitle}
        className="kh-drawer-in flex h-dvh w-full max-w-full flex-col border-l border-slate-800 bg-[#0B1120] text-slate-100 shadow-2xl sm:max-w-md overscroll-contain"
        onClick={(event) => event.stopPropagation()}
      >
        <FlightAiWorkspace variant="drawer" active={open} onClose={onClose} />
      </div>
    </div>,
    document.body
  );
}
