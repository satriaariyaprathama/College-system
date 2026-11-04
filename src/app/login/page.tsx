"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function BrandLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Kuliah Hub Logo"
    >
      <defs>
        <linearGradient id="loginBgGrad" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#070B14" />
        </linearGradient>
        <linearGradient id="loginBorderGrad" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#1E293B" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id="loginWingGrad" x1="256" y1="180" x2="256" y2="345" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id="loginBaseGrad" x1="256" y1="308" x2="256" y2="424" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id="loginGemGrad" x1="256" y1="56" x2="256" y2="172" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <radialGradient id="loginTopGlow" cx="256" cy="120" r="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#070B14" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="512" height="512" rx="116" fill="url(#loginBgGrad)" />
      <circle cx="256" cy="120" r="180" fill="url(#loginTopGlow)" />
      <rect x="14" y="14" width="484" height="484" rx="104" fill="none" stroke="url(#loginBorderGrad)" strokeWidth="6" />
      <path d="M148 392 L256 310 L364 392 L328 424 L256 368 L184 424 Z" fill="url(#loginBaseGrad)" />
      <path d="M98 308 L256 184 L414 308 L368 346 L256 258 L144 346 Z" fill="url(#loginWingGrad)" />
      <path d="M256 54 L281 95 L322 114 L281 133 L256 174 L231 133 L190 114 L231 95 Z" fill="url(#loginGemGrad)" />
      <circle cx="256" cy="114" r="10" fill="#ECFDF5" />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
      else {
        router.push("/dashboard");
        router.refresh();
      }
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) setError(error.message);
      else setNotice("Account created. Please check your email for confirmation, then log in.");
    }
    setLoading(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#070B14] text-slate-100 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex items-center justify-center">
            <BrandLogo className="h-8 w-8 drop-shadow-md" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">Kuliah Hub</h1>
          <p className="mt-1 text-xs text-slate-400 font-medium">Executive Academic Flight Deck</p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0F172A] p-6 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.5),inset_0_1px_0_0_rgba(255,255,255,0.04)] text-slate-100">
          <div className="mb-5 flex rounded-lg bg-[#0B1120] border border-slate-800 p-1 text-sm">
            <button
              className={`flex-1 rounded-md py-1.5 font-medium transition cursor-pointer outline-none focus:outline-none ${
                mode === "login" ? "bg-blue-600 text-white shadow-xs font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
              onClick={() => setMode("login")}
              type="button"
            >
              Sign In
            </button>
            <button
              className={`flex-1 rounded-md py-1.5 font-medium transition cursor-pointer outline-none focus:outline-none ${
                mode === "signup" ? "bg-blue-600 text-white shadow-xs font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
              onClick={() => setMode("signup")}
              type="button"
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === "signup" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Full Name</label>
                <input
                  className="w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. John Doe"
                  required
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Email Address</label>
              <input
                type="email"
                className="w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@webmail.uad.ac.id"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Password</label>
              <input
                type="password"
                className="w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>

            {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}
            {notice && <p className="text-xs text-emerald-400 font-medium">{notice}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 py-2 text-sm font-medium text-white transition hover:bg-blue-500 border border-blue-500/40 shadow-xs disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Processing..." : mode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Executive academic flight deck & personal college management system.
        </p>
      </div>
    </div>
  );
}
