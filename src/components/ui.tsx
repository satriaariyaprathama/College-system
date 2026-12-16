"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { splitTactileClasses } from "@/lib/tactile";

const emptySubscribe = () => () => {};

function useIsClientMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  const base =
    "inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500/60";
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
      className={`w-full min-w-0 max-w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40 ${
        props.className ?? ""
      }`}
    />
  );
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full min-w-0 max-w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40 ${
        props.className ?? ""
      }`}
    />
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`w-full min-w-0 max-w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40 ${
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

/**
 * Lightweight GPU-only pointer tracking for the tactile surface: writes
 * `--rx`/`--ry` (max ±3°) and `--mx`/`--my` spotlight coordinates through
 * requestAnimationFrame. CSS gates the effect to fine pointers + no-reduced-motion.
 *
 * Exported so bespoke tactile shells (e.g. `RoadmapSimulator` semester buttons)
 * can reuse the same handler set on their own wrapper element.
 */
export function useTactilePointer() {
  const frame = useRef<number | null>(null);

  // Vars are written to the outer wrapper (this el) so both the spotlight
  // ::after (on the wrapper) and the inner tilt layer (via inheritance) read them.
  const onPointerMove = useCallback((event: React.PointerEvent<HTMLElement>) => {
    const el = event.currentTarget;
    if (!el) return;
    const { clientX, clientY } = event;
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const nx = px / rect.width - 0.5;
      const ny = py / rect.height - 0.5;
      el.style.setProperty("--mx", `${px.toFixed(1)}px`);
      el.style.setProperty("--my", `${py.toFixed(1)}px`);
      el.style.setProperty("--ry", `${(nx * 6).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${(-ny * 6).toFixed(2)}deg`);
      el.style.setProperty("--ty", "-1px");
    });
  }, []);

  const onPointerLeave = useCallback((event: React.PointerEvent<HTMLElement>) => {
    const el = event.currentTarget;
    if (!el) return;
    if (frame.current !== null) {
      cancelAnimationFrame(frame.current);
      frame.current = null;
    }
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--ty", "0px");
  }, []);

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    []
  );

  return { handlers: { onPointerMove, onPointerLeave } };
}

/**
 * Tactile 3D surface wrapper for non-Card containers (KPI tiles, roadmap cards,
 * kanban cards...). Pure CSS transform + spotlight; no layout properties animate.
 */
export function TactileSurface({
  children,
  className = "",
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  const { handlers } = useTactilePointer();
  const { outerClassName, innerClassName } = splitTactileClasses(className);
  return (
    <div
      {...handlers}
      {...rest}
      className={`kh-tactile kh-spotlight kh-tactile-ready relative ${outerClassName}`}
    >
      <div className={`kh-tactile-layer h-full w-full min-w-0 ${innerClassName}`}>{children}</div>
    </div>
  );
}

export function Card({
  children,
  className = "",
  interactive = false,
}: {
  children: ReactNode;
  className?: string;
  /** Enables 3D tilt + cursor spotlight (desktop hover pointers only, GPU-composited). */
  interactive?: boolean;
}) {
  const { handlers } = useTactilePointer();

  if (!interactive) {
    return (
      <div
        className={`min-w-0 max-w-full overflow-hidden rounded-xl border border-slate-800/90 bg-[#0F172A] p-4 text-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.5),inset_0_1px_0_0_rgba(255,255,255,0.04)] ${className}`}
      >
        {children}
      </div>
    );
  }

  const { outerClassName, innerClassName } = splitTactileClasses(className);

  return (
    <div
      {...handlers}
      className={`kh-tactile kh-spotlight kh-tactile-ready relative min-w-0 max-w-full overflow-hidden rounded-xl border border-slate-800/90 bg-[#0F172A] p-4 text-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.5),inset_0_1px_0_0_rgba(255,255,255,0.04)] ${outerClassName}`}
    >
      <div className={`kh-tactile-layer h-full w-full min-w-0 ${innerClassName}`}>{children}</div>
    </div>
  );
}

export interface SegmentedTabOption<T extends string> {
  id: T;
  label: string;
  mobileLabel?: string;
  icon?: ReactNode;
}

/**
 * Interactive segmented control with a GPU-animated sliding pill that glides
 * horizontally and across mobile multi-row grids (`offsetLeft/Top/Width/Height`)
 * via direct DOM styles (zero re-render churn, zero layout thrash).
 */
export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  variant = "primary",
  size = "md",
  className = "",
  buttonClassName = "",
  ariaLabel,
}: {
  options: readonly SegmentedTabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  variant?: "primary" | "subtle";
  size?: "sm" | "md";
  className?: string;
  buttonClassName?: string;
  ariaLabel?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasMeasuredRef = useRef(false);

  const syncPill = useCallback(
    (animate: boolean) => {
      const pill = pillRef.current;
      const activeBtn = btnRefs.current[value];
      if (!pill || !activeBtn) return;
      const shouldAnimate = animate && hasMeasuredRef.current;
      pill.style.transition = shouldAnimate
        ? "transform 240ms cubic-bezier(0.16, 1, 0.3, 1), width 240ms cubic-bezier(0.16, 1, 0.3, 1), height 240ms cubic-bezier(0.16, 1, 0.3, 1), opacity 150ms ease"
        : "none";
      pill.style.width = `${activeBtn.offsetWidth}px`;
      pill.style.height = `${activeBtn.offsetHeight}px`;
      pill.style.transform = `translate3d(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px, 0)`;
      pill.style.opacity = "1";
      hasMeasuredRef.current = true;
    },
    [value]
  );

  useLayoutEffect(() => {
    syncPill(true);
  }, [syncPill, options.length]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => syncPill(false));
    observer.observe(container);
    return () => observer.disconnect();
  }, [syncPill]);

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const currentIndex = options.findIndex((o) => o.id === value);
    if (currentIndex < 0) return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex = (currentIndex + step + options.length) % options.length;
    const nextOption = options[nextIndex];
    onChange(nextOption.id);
    btnRefs.current[nextOption.id]?.focus();
  }

  const pillTone =
    variant === "primary"
      ? "bg-blue-600 border border-blue-400/40 shadow-[0_2px_14px_-2px_rgba(37,99,235,0.65)]"
      : "bg-slate-800 border border-slate-700/80 shadow-xs";

  const paddingClass = size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-2.5 sm:px-3.5 py-2 sm:py-1.5 text-xs sm:text-sm";

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={`relative rounded-xl border border-slate-800 bg-slate-900/90 p-1 font-medium ${className}`}
    >
      <span
        ref={pillRef}
        aria-hidden="true"
        className={`kh-pill-slider pointer-events-none absolute left-0 top-0 rounded-lg opacity-0 ${pillTone}`}
      />
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              btnRefs.current[opt.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.id)}
            className={`group relative z-10 flex items-center justify-center gap-1.5 rounded-lg truncate transition-[color,transform] duration-150 active:scale-[0.97] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${paddingClass} ${
              active
                ? "text-white font-semibold"
                : "text-slate-400 hover:text-slate-100"
            } ${buttonClassName}`}
          >
            {opt.icon ? (
              <span
                className={`shrink-0 transition-transform duration-200 ${
                  active
                    ? "scale-105"
                    : "group-hover:scale-110 group-hover:-rotate-6"
                }`}
              >
                {opt.icon}
              </span>
            ) : null}
            {opt.mobileLabel ? (
              <>
                <span className="sm:hidden truncate">{opt.mobileLabel}</span>
                <span className="hidden sm:inline truncate">{opt.label}</span>
              </>
            ) : (
              <span className="truncate">{opt.label}</span>
            )}
          </button>
        );
      })}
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
  const mounted = useIsClientMounted();

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-xs p-0 sm:p-4 kh-backdrop-in overscroll-contain"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="kh-modal-in w-full max-w-lg rounded-t-2xl sm:rounded-2xl border-t sm:border border-slate-800 bg-[#0F172A] p-4 sm:p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-5 text-slate-100 shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-slate-700 sm:hidden" />
        <div className="mb-3.5 flex shrink-0 items-center justify-between border-b border-slate-800/80 pb-3">
          <h2 className="text-sm sm:text-base font-bold text-slate-100">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500/60"
            aria-label={t.common.close}
          >
            <X size={16} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain pr-0.5">{children}</div>
      </div>
    </div>,
    document.body
  );
}

/**
 * Right-side tactical drawer. Full-height panel, full-width on mobile,
 * `max-w-lg` on larger screens, closes on backdrop click and Escape.
 */
export function SlideOver({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { t } = useLanguage();
  const mounted = useIsClientMounted();

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex justify-end bg-slate-950/75 backdrop-blur-xs kh-backdrop-in overscroll-contain"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="kh-drawer-in flex h-dvh w-full max-w-full flex-col border-l border-slate-800 bg-[#0F172A] text-slate-100 shadow-2xl sm:max-w-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-800/80 px-4 py-3.5 sm:px-5">
          <h2 className="min-w-0 break-words text-sm font-bold text-slate-100 sm:text-base">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500/60"
            aria-label={t.common.close}
          >
            <X size={16} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-4 py-4 sm:px-5">{children}</div>
        {footer ? (
          <div className="shrink-0 border-t border-slate-800/80 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">{footer}</div>
        ) : null}
      </div>
    </div>,
    document.body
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
          className="fixed bottom-20 right-4 z-[90] flex max-w-sm flex-col gap-2 md:bottom-5"
        >
          {toasts.map((toastItem) => (
            <div
              key={toastItem.id}
              className={`kh-toast-in flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs shadow-2xl backdrop-blur ${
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
