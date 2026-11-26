"use client";

import { createContext, ReactNode, useCallback, useContext, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  const base =
    "inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition disabled:opacity-50 disabled:pointer-events-none cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500/60";
  const variants: Record<string, string> = {
    primary:
      "bg-blue-600 text-white hover:bg-blue-500 border border-blue-500/40 shadow-xs",
    secondary:
      "bg-slate-800/90 text-slate-200 border border-slate-700 hover:bg-slate-700 hover:text-white",
    ghost: "text-slate-400 hover:bg-slate-800/70 hover:text-slate-100",
    danger:
      "bg-rose-950/60 text-rose-300 border border-rose-500/30 hover:bg-rose-900/70",
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40 ${
        props.className ?? ""
      }`}
    />
  );
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40 ${
        props.className ?? ""
      }`}
    />
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40 ${
        props.className ?? ""
      }`}
    />
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-slate-300">{label}</label>
      {children}
    </div>
  );
}

export function Badge({
  children,
  color = "zinc",
  className = "",
}: {
  children: ReactNode;
  color?: string;
  className?: string;
}) {
  const colors: Record<string, string> = {
    zinc: "bg-slate-800 text-slate-300 border border-slate-700",
    slate: "bg-slate-800 text-slate-300 border border-slate-700",
    indigo: "bg-blue-950/70 text-blue-300 border border-blue-500/30",
    blue: "bg-blue-950/70 text-blue-300 border border-blue-500/30",
    amber: "bg-amber-950/70 text-amber-300 border border-amber-500/30",
    red: "bg-rose-950/70 text-rose-300 border border-rose-500/30",
    rose: "bg-rose-950/70 text-rose-300 border border-rose-500/30",
    emerald: "bg-emerald-950/70 text-emerald-300 border border-emerald-500/30",
    sky: "bg-sky-950/70 text-sky-300 border border-sky-500/30",
  };
  return (
    <span
      className={`inline-flex items-center shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${
        colors[color] ?? colors.zinc
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`min-w-0 max-w-full overflow-hidden rounded-xl border border-slate-800/90 bg-[#0F172A] p-4 text-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.5),inset_0_1px_0_0_rgba(255,255,255,0.04)] ${className}`}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 sm:mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-100 leading-snug">{title}</h1>
        {description && <p className="mt-0.5 text-xs sm:text-sm text-slate-400 leading-relaxed">{description}</p>}
      </div>
      {action && <div className="shrink-0 flex items-center">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl border-t sm:border border-slate-800 bg-[#0F172A] p-4 sm:p-5 pb-6 sm:pb-5 text-slate-100 shadow-2xl max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-slate-700 sm:hidden" />
        <div className="mb-3.5 flex shrink-0 items-center justify-between border-b border-slate-800/80 pb-3">
          <h2 className="text-sm sm:text-base font-bold text-slate-100">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500/60"
            aria-label={t.common.close}
          >
            <X size={16} />
          </button>
        </div>
        <div className="overflow-y-auto pr-0.5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = "danger",
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "primary";
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const resolvedConfirm = confirmLabel ?? t.common.delete;
  const resolvedCancel = cancelLabel ?? t.common.cancel;

  async function handleConfirm() {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      onClose();
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-rose-500/25 bg-rose-950/30 p-3 text-xs text-rose-200">
          <AlertTriangle size={18} className="text-rose-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{description}</p>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            {resolvedCancel}
          </Button>
          <Button type="button" variant={variant} onClick={handleConfirm} disabled={busy}>
            {busy ? t.common.processing : resolvedConfirm}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function EmptyState({
  text,
  title,
  icon,
  action,
  className = "",
}: {
  text: string;
  title?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 px-4 py-8 text-center ${className}`}
    >
      {icon && <div className="mb-2.5 text-blue-400">{icon}</div>}
      {title && <p className="text-xs font-bold text-slate-200 mb-1">{title}</p>}
      <p className="max-w-md text-xs sm:text-sm text-slate-400 leading-relaxed">{text}</p>
      {action && <div className="mt-3.5">{action}</div>}
    </div>
  );
}

// ========== EXECUTIVE TOAST NOTIFICATION SYSTEM ==========

type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastCtx {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastCtx | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const push = useCallback((message: string, tone: ToastTone) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const api: ToastCtx = {
    success: (m) => push(m, "success"),
    error: (m) => push(m, "error"),
    info: (m) => push(m, "info"),
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-20 right-4 z-[60] flex max-w-sm flex-col gap-2 md:bottom-5"
        >
          {toasts.map((toastItem) => (
            <div
              key={toastItem.id}
              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs shadow-2xl backdrop-blur ${
                toastItem.tone === "error"
                  ? "border-rose-500/40 bg-rose-950/90 text-rose-100"
                  : toastItem.tone === "success"
                  ? "border-emerald-500/40 bg-emerald-950/90 text-emerald-100"
                  : "border-blue-500/40 bg-[#0F172A]/95 text-slate-100"
              }`}
            >
              {toastItem.tone === "error" ? (
                <AlertTriangle size={15} className="text-rose-400 shrink-0 mt-0.5" />
              ) : toastItem.tone === "success" ? (
                <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Info size={15} className="text-blue-400 shrink-0 mt-0.5" />
              )}
              <span className="flex-1 leading-snug font-medium">{toastItem.message}</span>
              <button
                onClick={() => dismiss(toastItem.id)}
                className="text-slate-400 hover:text-white transition cursor-pointer"
                aria-label={t.common.dismissNotification}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastCtx {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      success: (m) => console.log(m),
      error: (m) => console.error(m),
      info: (m) => console.info(m),
    };
  }
  return ctx;
}
