"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/context/LanguageContext";

export type AuthMode = "login" | "signup";

function BrandLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <Image
      src="/icon.svg?v=5"
      alt="Kuliah Hub"
      width={32}
      height={32}
      unoptimized
      className={`${className} shrink-0 rounded-lg shadow-xs object-contain`}
    />
  );
}

export function AuthScreen({ initialMode }: { initialMode: AuthMode }) {
  const router = useRouter();
  const supabase = createClient();
  const { t } = useLanguage();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function switchMode(next: AuthMode) {
    if (next === mode) return;
    setMode(next);
    setError(null);
    setNotice(null);
    router.push(next === "signup" ? "/signup" : "/login");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);

    if (mode === "login") {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) setError(signInError.message);
      else {
        router.push("/dashboard");
        router.refresh();
      }
    } else {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName.trim() },
          ...(typeof window !== "undefined"
            ? { emailRedirectTo: `${window.location.origin}/onboarding` }
            : {}),
        },
      });

      if (signUpError) {
        setError(signUpError.message);
      } else if (data.session) {
        // Email confirmation disabled: the session is live, calibrate now.
        router.push("/onboarding");
        router.refresh();
      } else {
        setNotice(t.signupPage?.emailConfirmNotice ?? t.loginPage.signupNotice);
      }
    }
    setLoading(false);
  }

  const isSignup = mode === "signup";
  const subtitle = isSignup ? t.signupPage?.subtitle ?? t.loginPage.subtitle : t.loginPage.subtitle;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#070B14] text-slate-100 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex items-center justify-center">
            <BrandLogo className="h-8 w-8 drop-shadow-md" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">Kuliah Hub</h1>
          <p className="mt-1 text-xs text-slate-400 font-medium">{subtitle}</p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0F172A] p-6 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.5),inset_0_1px_0_0_rgba(255,255,255,0.04)] text-slate-100">
          <div className="mb-5 flex rounded-lg bg-[#0B1120] border border-slate-800 p-1 text-sm">
            <button
              className={`flex-1 rounded-md py-1.5 font-medium transition cursor-pointer outline-none focus:outline-none ${
                mode === "login" ? "bg-blue-600 text-white shadow-xs font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
              onClick={() => switchMode("login")}
              type="button"
            >
              {t.loginPage.signInTab}
            </button>
            <button
              className={`flex-1 rounded-md py-1.5 font-medium transition cursor-pointer outline-none focus:outline-none ${
                mode === "signup" ? "bg-blue-600 text-white shadow-xs font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
              onClick={() => switchMode("signup")}
              type="button"
            >
              {t.loginPage.registerTab}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {isSignup && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">{t.loginPage.fullNameLabel}</label>
                <input
                  className="w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t.loginPage.fullNamePlaceholder}
                  required
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">{t.loginPage.emailLabel}</label>
              <input
                type="email"
                className="w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.loginPage.emailPlaceholder}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">{t.loginPage.passwordLabel}</label>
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
              {loading ? t.common.processing : isSignup ? t.loginPage.createAccountBtn : t.loginPage.signInBtn}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-400">
            {isSignup ? (
              <>
                {t.signupPage?.switchToLoginPrefix ?? ""}
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="font-semibold text-blue-400 hover:text-blue-300 transition cursor-pointer"
                >
                  {t.signupPage?.switchToLogin ?? t.loginPage.signInTab}
                </button>
              </>
            ) : (
              <>
                {t.loginPage.switchToSignupPrefix ?? ""}
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className="font-semibold text-blue-400 hover:text-blue-300 transition cursor-pointer"
                >
                  {t.loginPage.switchToSignup ?? t.loginPage.registerTab}
                </button>
              </>
            )}
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">{t.loginPage.footer}</p>
      </div>
    </div>
  );
}
