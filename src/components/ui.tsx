"use client";

import { ReactNode } from "react";

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  const base =
    "inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition disabled:opacity-50 disabled:pointer-events-none cursor-pointer";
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
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl border-t sm:border border-slate-800 bg-[#0F172A] p-4 sm:p-5 pb-6 sm:pb-5 text-slate-100 shadow-2xl max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle Indicator */}
        <div className="mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-slate-700 sm:hidden" />
        <div className="mb-3.5 flex shrink-0 items-center justify-between border-b border-slate-800/80 pb-3">
          <h2 className="text-sm sm:text-base font-bold text-slate-100">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="overflow-y-auto pr-0.5">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-dashed border-slate-800 bg-slate-900/40 py-8 text-center text-sm text-slate-400">
      {text}
    </p>
  );
}
