"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  GraduationCap,
  BookOpenCheck,
  CheckSquare,
  FolderKanban,
  ClipboardList,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Compass,
  Globe,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const emptySubscribe = () => () => {};
import { createClient } from "@/lib/supabase/client";
import { getAiConfig, setAiActiveUserId } from "@/lib/aiService";
import { AcademicAiLogo } from "@/components/AcademicAiLogo";
import { FlightCopilotDrawer } from "@/components/FlightCopilotDrawer";
import {
  AI_CHAT_STORAGE_PREFIX,
  AI_SESSIONS_STORAGE_PREFIX,
} from "@/components/FlightAiWorkspace";
import { useSemesters } from "@/components/SemesterContext";
import { useLanguage } from "@/context/LanguageContext";
import { useUserPrefs } from "@/context/UserPrefsContext";
import { sanitizeUrl } from "@/lib/utils";
import {
  LEGACY_CURRENT_SEMESTER_KEY,
  currentSemesterStorageKey,
} from "@/lib/user-prefs";

function BrandLogo({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <Image
      src="/icon.svg?v=5"
      alt="Kuliah Hub"
      width={size}
      height={size}
      unoptimized
      className={`shrink-0 rounded-lg shadow-xs object-contain ${className}`}
    />
  );
}

function FlagId() {
  return (
    <svg
      viewBox="0 0 16 12"
      className="h-2.5 w-3.5 shrink-0 overflow-hidden rounded-[2px] border border-slate-700/70"
      aria-hidden="true"
    >
      <rect width="16" height="6" fill="#DC2626" />
      <rect y="6" width="16" height="6" fill="#F8FAFC" />
    </svg>
  );
}

function FlagEn() {
  return (
    <svg
      viewBox="0 0 16 12"
      className="h-2.5 w-3.5 shrink-0 overflow-hidden rounded-[2px] border border-slate-700/70"
      aria-hidden="true"
    >
      <rect width="16" height="12" fill="#012169" />
      <path d="M0 0L16 12M16 0L0 12" stroke="#FFFFFF" strokeWidth="2.2" />
      <path d="M0 0L16 12M16 0L0 12" stroke="#C8102E" strokeWidth="1.1" />
      <path d="M8 0V12M0 6H16" stroke="#FFFFFF" strokeWidth="3.4" />
      <path d="M8 0V12M0 6H16" stroke="#C8102E" strokeWidth="2" />
    </svg>
  );
}

function LanguageSwitchRow() {
  const { lang, setLang, t } = useLanguage();

  return (
    <div className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-slate-400">
      <div className="flex items-center gap-2.5 min-w-0">
        <Globe size={16} className="shrink-0 text-slate-400" />
        <span className="font-medium truncate">{t.common.languageLabel}</span>
      </div>

      <div
        role="group"
        aria-label={t.common.languageSwitch}
        className="inline-flex items-center gap-0.5 rounded-md border border-slate-800 bg-[#070B14] p-0.5 shrink-0"
      >
        <button
          type="button"
          onClick={() => setLang("id")}
          data-testid="lang-switch-id"
          aria-pressed={lang === "id"}
          className={`flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
            lang === "id"
              ? "bg-blue-600/25 text-blue-300 border border-blue-500/40"
              : "text-slate-400 hover:text-slate-200 border border-transparent"
          }`}
        >
          <FlagId />
          <span>ID</span>
        </button>
        <button
          type="button"
          onClick={() => setLang("en")}
          data-testid="lang-switch-en"
          aria-pressed={lang === "en"}
          className={`flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
            lang === "en"
              ? "bg-blue-600/25 text-blue-300 border border-blue-500/40"
              : "text-slate-400 hover:text-slate-200 border border-transparent"
          }`}
        >
          <FlagEn />
          <span>EN</span>
        </button>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotPing, setCopilotPing] = useState(false);
  const { semesters, currentSemesterId, setCurrentSemesterId, loading: semestersLoading } = useSemesters();
  const { t } = useLanguage();
  const { prefs, loaded: prefsLoaded } = useUserPrefs();
  const drawerMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  // Non-trapping onboarding guard: only brand-new accounts (zero semesters AND
  // no onboarding flag) are pushed to /onboarding. Legacy users with semesters
  // are never redirected, whether or not schema patch V7 is applied remotely.
  useEffect(() => {
    if (!prefsLoaded || semestersLoading) return;
    if (semesters.length === 0 && !prefs.onboardingCompleted) {
      router.replace("/onboarding");
    }
  }, [prefsLoaded, semestersLoading, semesters.length, prefs.onboardingCompleted, router]);

  // Bind the BYOK resolver to the signed-in user so every legacy AI caller reads
  // the correct userId-scoped bucket without threading the id through props.
  useEffect(() => {
    let cancelled = false;
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (cancelled) return;
        const id = data.user?.id ?? null;
        setAiActiveUserId(id);
        // Touch the config once so any legacy unscoped key is migrated eagerly.
        if (id) getAiConfig(id);
      })
      .catch(() => setAiActiveUserId(null));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Global Cmd/Ctrl + K shortcut for the Flight Copilot drawer.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCopilotPing(true);
        setCopilotOpen((prev) => !prev);
        window.setTimeout(() => setCopilotPing(false), 650);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // 7 Core Navigation Pillars (including Dedicated Flight AI Hub)
  const mainNav = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/academics", label: t.nav.academics, icon: GraduationCap },
    { href: "/learning", label: t.nav.learning, icon: BookOpenCheck },
    { href: "/tasks", label: t.nav.tasks, icon: CheckSquare },
    { href: "/projects", label: t.nav.projects, icon: FolderKanban },
    { href: "/review", label: t.nav.review, icon: ClipboardList },
    { href: "/ai", label: t.nav.aiHub, icon: Sparkles },
  ];

  // 6 Direct Tabs for Mobile Bottom Bar Dock
  const mobileBottomNav = [
    { href: "/dashboard", label: t.nav.mobileHome, icon: LayoutDashboard },
    { href: "/academics", label: t.nav.mobileCourses, icon: GraduationCap },
    { href: "/learning", label: t.nav.mobileStudy, icon: BookOpenCheck },
    { href: "/tasks", label: t.nav.mobileTasks, icon: CheckSquare },
    { href: "/projects", label: t.nav.mobileProjects, icon: FolderKanban },
    { href: "/review", label: t.nav.mobileReview, icon: ClipboardList },
  ];

  async function handleLogout() {
    setAiActiveUserId(null);
    // Drop the per-user focus timer snapshot and active-semester selection so a
    // shared device never resumes a previous user's session.
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        window.localStorage.removeItem(`kh_focus_timer_${user.id}`);
        window.localStorage.removeItem(`${AI_CHAT_STORAGE_PREFIX}${user.id}`);
        window.localStorage.removeItem(`${AI_SESSIONS_STORAGE_PREFIX}${user.id}`);
        window.localStorage.removeItem(currentSemesterStorageKey(user.id));
      }
      window.localStorage.removeItem(LEGACY_CURRENT_SEMESTER_KEY);
    } catch {
      // Storage may be unavailable (private mode / quota) — logout must proceed.
    }
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#070B14] text-slate-100">
      {/* Desktop sidebar (Deep Oxford Navy #0B1120) */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:h-dvh md:overflow-y-auto border-r border-slate-800/80 bg-[#0B1120] px-3.5 py-4 select-none [scrollbar-width:thin] [scrollbar-color:#1e293b_transparent]">
        {/* Brand Header */}
        <div className="mb-3.5 px-1.5">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={32} className="drop-shadow-sm" />
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight text-white leading-none">
                Kuliah Hub
              </p>
              <p className="text-[10px] text-slate-400 font-medium mt-1 truncate">
                {t.nav.brandSubtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Active Semester Context Selector */}
        <div className="mb-4 rounded-xl border border-slate-800/80 bg-[#070B14]/75 p-2 transition-colors hover:border-blue-500/35">
          <div className="mb-1 flex items-center justify-between px-1">
            <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
              {t.common.activeTermLabel}
            </p>
            <span
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                currentSemesterId
                  ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]"
                  : "bg-slate-600"
              }`}
            />
          </div>
          <SemesterSelect
            semesters={semesters}
            value={currentSemesterId}
            onChange={setCurrentSemesterId}
            allSemestersLabel={t.common.allSemesters}
          />
        </div>

        {/* Primary Navigation Section */}
        <div>
          <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {t.common.navSectionLabel}
          </p>
          <nav className="space-y-0.5">
            {mainNav.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(item.href + "/");
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group kh-nav-item flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium active:scale-[0.985] outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/50 ${
                    active
                      ? "bg-blue-600/15 text-white border border-blue-500/35 font-semibold shadow-2xs"
                      : "border border-transparent text-slate-400 hover:border-slate-800/80 hover:bg-slate-900/70 hover:text-slate-100"
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,0.85)]" />
                  )}
                  <Icon
                    size={16}
                    className={`shrink-0 transition-transform duration-200 ${
                      active
                        ? "scale-105 text-blue-400"
                        : "text-slate-400 group-hover:scale-110 group-hover:text-blue-300"
                    }`}
                  />
                  <span className="min-w-0 flex-1 truncate transition-transform duration-150 group-hover:translate-x-0.5">
                    {item.label}
                  </span>
                  {!active && (
                    <ChevronRight
                      size={13}
                      className="shrink-0 -translate-x-1 text-slate-500 opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:text-blue-300 group-hover:opacity-80"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Campus Portals (Optional — rendered only when user configured portals in Settings) */}
        {prefs.portals.length > 0 && (
          <div className="mt-4 border-t border-slate-800/70 pt-3.5">
            <div className="mb-1.5 flex items-center gap-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <Compass size={11} />
              <span>{t.common.universityPortals}</span>
            </div>
            <div className="space-y-0.5">
              {prefs.portals.map((link) => (
                <a
                  key={link.id}
                  href={sanitizeUrl(link.url) ?? "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:bg-slate-900/80 hover:text-blue-400 transition outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/50"
                >
                  <span className="truncate">{link.label}</span>
                  <ExternalLink size={11} className="text-slate-400 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Flexible Spacer */}
        <div className="flex-1 min-h-4" />

        {/* Bottom Preferences & Account Dock */}
        <div className="border-t border-slate-800/80 pt-2.5 space-y-0.5">
          <Link
            href="/settings"
            className={`group kh-nav-item flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium active:scale-[0.985] outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/50 ${
              pathname === "/settings"
                ? "bg-blue-600/15 text-white border border-blue-500/35 font-semibold"
                : "border border-transparent text-slate-400 hover:border-slate-800/80 hover:bg-slate-900/70 hover:text-slate-100"
            }`}
          >
            {pathname === "/settings" && (
              <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,0.85)]" />
            )}
            <Settings
              size={16}
              className={`shrink-0 transition-transform duration-200 ${
                pathname === "/settings"
                  ? "text-blue-400"
                  : "group-hover:rotate-45 group-hover:text-blue-300"
              }`}
            />
            <span className="truncate transition-transform duration-150 group-hover:translate-x-0.5">
              {t.common.settings}
            </span>
          </Link>

          <LanguageSwitchRow />

          <div className="pt-1 mt-1 border-t border-slate-800/60">
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-rose-400 transition hover:bg-rose-950/40 hover:text-rose-300 outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/50 cursor-pointer"
            >
              <LogOut size={16} />
              <span>{t.common.logout}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-slate-800 bg-[#0B1120]/95 backdrop-blur px-3.5 py-2.5 text-slate-100 md:hidden">
        <div className="flex items-center gap-2 min-w-0">
          <BrandLogo size={28} className="drop-shadow-sm" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-white leading-none truncate">Kuliah Hub</p>
            <p className="text-[9px] text-slate-400 truncate mt-0.5">{t.nav.mobileSubtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={currentSemesterId ?? ""}
            onChange={(e) => setCurrentSemesterId(e.target.value || null)}
            className="max-w-[145px] sm:max-w-[175px] truncate rounded-lg border border-slate-800 bg-slate-900/90 px-2 py-1 text-[11px] font-medium text-slate-200 outline-none focus:outline-none focus:border-blue-500 cursor-pointer"
            aria-label="Active Semester"
          >
            <option value="">{t.common.allSemesters}</option>
            {semesters.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label || `${s.academic_year} · Smt ${s.semester_number}`}
              </option>
            ))}
          </select>

          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-900 hover:text-white transition outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/50 cursor-pointer"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen &&
        drawerMounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs overscroll-contain md:hidden"
            onClick={() => setMobileMenuOpen(false)}
            role="presentation"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              className="absolute right-0 top-0 h-dvh w-72 max-w-[85vw] border-l border-slate-800 bg-[#0B1120] p-4 pt-5 pb-[max(1rem,env(safe-area-inset-bottom))] text-slate-100 shadow-2xl flex flex-col justify-between overscroll-contain"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="space-y-4 overflow-y-auto pr-0.5">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2.5">
                  <BrandLogo size={26} />
                  <div>
                    <p className="text-xs font-bold tracking-tight text-white leading-none">
                      Kuliah Hub
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{t.common.menuAndPortals}</p>
                  </div>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer"
                  aria-label="Close menu"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Active Semester Selector in Drawer */}
              <div className="rounded-xl border border-slate-800/80 bg-[#070B14]/75 p-2">
                <p className="mb-1 px-1 text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                  {t.common.activeTermLabel}
                </p>
                <SemesterSelect
                  semesters={semesters}
                  value={currentSemesterId}
                  onChange={setCurrentSemesterId}
                  allSemestersLabel={t.common.allSemesters}
                />
              </div>

              {/* Primary Navigation in Drawer */}
              <div>
                <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {t.common.navSectionLabel}
                </p>
                <nav className="space-y-0.5">
                  {mainNav.map((item) => {
                    const active =
                      pathname === item.href || pathname.startsWith(item.href + "/");
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`group kh-nav-item flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium active:scale-[0.985] ${
                          active
                            ? "bg-blue-600/15 text-white border border-blue-500/35 font-semibold"
                            : "border border-transparent text-slate-400 hover:bg-slate-900/70 hover:text-slate-100"
                        }`}
                      >
                        {active && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,0.85)]" />
                        )}
                        <Icon
                          size={16}
                          className={`shrink-0 transition-transform duration-200 ${
                            active
                              ? "text-blue-400"
                              : "text-slate-400 group-hover:scale-110 group-hover:text-blue-300"
                          }`}
                        />
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>

              {/* Campus Portals (Optional) */}
              {prefs.portals.length > 0 && (
                <div className="border-t border-slate-800/70 pt-3">
                  <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                    <Compass size={11} /> {t.common.universityPortals}
                  </p>
                  <div className="space-y-0.5">
                    {prefs.portals.map((link) => (
                      <a
                        key={link.id}
                        href={sanitizeUrl(link.url) ?? "#"}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-slate-400 hover:bg-slate-900/80 hover:text-blue-400 transition outline-none focus:outline-none"
                      >
                        <span className="truncate">{link.label}</span>
                        <ExternalLink size={12} className="text-slate-400 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-800/80 pt-2.5 mt-3 space-y-0.5 shrink-0">
              <Link
                href="/settings"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition outline-none focus:outline-none ${
                  pathname === "/settings"
                    ? "bg-blue-600/15 text-white border border-blue-500/30 font-semibold"
                    : "border border-transparent text-slate-400 hover:bg-slate-900/80 hover:text-slate-200"
                }`}
              >
                <Settings size={16} />
                <span>{t.common.settings}</span>
              </Link>

              <LanguageSwitchRow />

              <div className="pt-1 mt-1 border-t border-slate-800/60">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition outline-none focus:outline-none cursor-pointer"
                >
                  <LogOut size={16} />
                  <span>{t.common.logout}</span>
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Main content */}
      <main className="min-w-0 w-full max-w-full flex-1 h-dvh overflow-y-auto overflow-x-hidden bg-[#070B14] px-3.5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-16 sm:px-6 md:px-8 md:py-7 max-md:no-scrollbar">
        <div key={pathname} className="kh-tab-enter mx-auto w-full max-w-6xl min-w-0">
          {children}
        </div>
      </main>

      {/* Mobile bottom nav: 6 direct pillars */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800/90 bg-[#0B1120]/95 backdrop-blur text-slate-100 pb-[max(0.35rem,env(safe-area-inset-bottom))] md:hidden">
        <div className="grid grid-cols-6 pt-1">
          {mobileBottomNav.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group relative flex min-w-0 flex-col items-center justify-center px-0.5 py-1.5 text-[10px] transition active:scale-90 outline-none focus:outline-none ${
                  active ? "text-blue-400 font-semibold" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {active && (
                  <span className="absolute top-0 inset-x-2 h-0.5 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.95)]" />
                )}
                <Icon
                  size={17}
                  className={`shrink-0 transition-transform duration-200 ${
                    active ? "-translate-y-0.5 scale-105" : "group-hover:scale-105"
                  }`}
                />
                <span className="mt-0.5 block w-full truncate text-center leading-tight">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Global Floating Interactive AI Assistant Logo (every page except /ai full workspace) */}
      {!copilotOpen && pathname !== "/ai" && !pathname.startsWith("/ai/") && (
        <button
          type="button"
          onClick={() => setCopilotOpen(true)}
          data-testid="flight-copilot-trigger"
          aria-label={t.ai.copilot.floatingCopilotAria}
          className={`group fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 md:bottom-6 md:right-6 z-40 flex h-14 w-14 items-center justify-center rounded-2xl border bg-[#0B1120]/90 backdrop-blur-md shadow-[0_12px_32px_-8px_rgba(37,99,235,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:border-cyan-400/60 hover:shadow-[0_16px_38px_-6px_rgba(56,189,248,0.5)] active:scale-95 outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 cursor-pointer ${
            copilotPing
              ? "kh-save-pulse border-cyan-400/80"
              : "border-blue-500/40"
          }`}
        >
          <AcademicAiLogo size={42} interactive floating />
          <span className="kh-beacon absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
          <span className="pointer-events-none absolute right-full mr-3 hidden items-center gap-2 whitespace-nowrap rounded-xl border border-slate-700/90 bg-[#0B1120]/95 px-2.5 py-1.5 text-[11px] font-semibold text-slate-100 opacity-0 shadow-xl backdrop-blur transition-all duration-150 translate-x-1 group-hover:translate-x-0 group-hover:opacity-100 md:inline-flex">
            <span>{t.ai.copilot.openDrawerBtn}</span>
            <kbd className="rounded border border-slate-700 bg-[#070B14] px-1 py-0.5 font-mono text-[9px] text-slate-400">
              {t.ai.copilot.shortcutHint}
            </kbd>
          </span>
        </button>
      )}

      <FlightCopilotDrawer open={copilotOpen} onClose={() => setCopilotOpen(false)} />
    </div>
  );
}

function SemesterSelect({
  semesters,
  value,
  onChange,
  allSemestersLabel,
}: {
  semesters: {
    id: string;
    academic_year: string;
    semester_number: number;
    label: string | null;
  }[];
  value: string | null;
  onChange: (id: string | null) => void;
  allSemestersLabel: string;
}) {
  return (
    <select
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || null)}
      className="w-full rounded-lg border border-slate-800/90 bg-[#0B1120] px-2 py-1.5 text-xs font-medium text-slate-200 shadow-2xs transition hover:border-slate-700 focus:border-blue-500 outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/50 cursor-pointer"
    >
      <option value="">{allSemestersLabel}</option>
      {semesters.map((s) => (
        <option key={s.id} value={s.id}>
          {s.label || `${s.academic_year} · Semester ${s.semester_number}`}
        </option>
      ))}
    </select>
  );
}
