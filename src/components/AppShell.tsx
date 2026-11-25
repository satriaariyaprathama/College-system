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
} from "lucide-react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { useLanguage } from "@/context/LanguageContext";
import { useUserPrefs } from "@/context/UserPrefsContext";

function BrandLogo({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <Image
      src="/icon.svg"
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
  const { semesters, currentSemesterId, setCurrentSemesterId } = useSemesters();
  const { t } = useLanguage();
  const { prefs } = useUserPrefs();

  // 6 Core Navigation Pillars
  const mainNav = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/academics", label: t.nav.academics, icon: GraduationCap },
    { href: "/learning", label: t.nav.learning, icon: BookOpenCheck },
    { href: "/tasks", label: t.nav.tasks, icon: CheckSquare },
    { href: "/projects", label: t.nav.projects, icon: FolderKanban },
    { href: "/review", label: t.nav.review, icon: ClipboardList },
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
        <div className="mb-4 rounded-xl border border-slate-800/80 bg-[#070B14]/75 p-2">
          <p className="mb-1 px-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
            {t.common.activeTermLabel}
          </p>
          <SemesterSelect
            semesters={semesters}
            value={currentSemesterId}
            onChange={setCurrentSemesterId}
            allSemestersLabel={t.common.allSemesters}
          />
        </div>

        {/* Primary Navigation Section */}
        <div>
          <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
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
                  className={`relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/50 ${
                    active
                      ? "bg-blue-600/15 text-white border border-blue-500/30 font-semibold shadow-2xs"
                      : "border border-transparent text-slate-400 hover:bg-slate-900/80 hover:text-slate-200"
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-blue-400" />
                  )}
                  <Icon
                    size={16}
                    className={`shrink-0 ${active ? "text-blue-400" : "text-slate-400"}`}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Campus Portals (Optional — rendered only when user configured portals in Settings) */}
        {prefs.portals.length > 0 && (
          <div className="mt-4 border-t border-slate-800/70 pt-3.5">
            <div className="mb-1.5 flex items-center gap-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <Compass size={11} />
              <span>{t.common.universityPortals}</span>
            </div>
            <div className="space-y-0.5">
              {prefs.portals.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:bg-slate-900/80 hover:text-blue-400 transition outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/50"
                >
                  <span className="truncate">{link.label}</span>
                  <ExternalLink size={11} className="text-slate-600 shrink-0" />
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
            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/50 ${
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
            className="max-w-[145px] truncate rounded-lg border border-slate-800 bg-slate-900/90 px-2 py-1 text-[11px] font-medium text-slate-200 outline-none focus:outline-none focus:border-blue-500 cursor-pointer"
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
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="absolute right-0 top-0 h-full w-72 border-l border-slate-800 bg-[#0B1120] p-4 pt-5 text-slate-100 shadow-2xl flex flex-col justify-between"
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
                <p className="mb-1 px-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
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
                <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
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
                        className={`relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition ${
                          active
                            ? "bg-blue-600/15 text-white border border-blue-500/30 font-semibold"
                            : "border border-transparent text-slate-400 hover:bg-slate-900/80 hover:text-slate-200"
                        }`}
                      >
                        {active && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-blue-400" />
                        )}
                        <Icon size={16} className={`shrink-0 ${active ? "text-blue-400" : "text-slate-400"}`} />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>

              {/* Campus Portals (Optional) */}
              {prefs.portals.length > 0 && (
                <div className="border-t border-slate-800/70 pt-3">
                  <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                    <Compass size={11} /> {t.common.universityPortals}
                  </p>
                  <div className="space-y-0.5">
                    {prefs.portals.map((link) => (
                      <a
                        key={link.id}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-slate-400 hover:bg-slate-900/80 hover:text-blue-400 transition outline-none focus:outline-none"
                      >
                        <span className="truncate">{link.label}</span>
                        <ExternalLink size={12} className="text-slate-600 shrink-0" />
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
        </div>
      )}

      {/* Main content */}
      <main className="min-w-0 w-full max-w-full flex-1 h-dvh overflow-y-auto overflow-x-hidden bg-[#070B14] px-3.5 pb-24 pt-16 sm:px-6 md:px-8 md:py-7 max-md:no-scrollbar">
        <div className="mx-auto w-full max-w-6xl min-w-0">{children}</div>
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
                className={`relative flex flex-col items-center justify-center py-1.5 text-[10px] transition outline-none focus:outline-none ${
                  active ? "text-blue-400 font-semibold" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {active && (
                  <span className="absolute top-0 inset-x-2 h-0.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                )}
                <Icon size={17} />
                <span className="mt-0.5 truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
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
      className="w-full rounded-lg border border-slate-800/90 bg-[#0B1120] px-2 py-1.5 text-xs font-medium text-slate-200 shadow-2xs focus:border-blue-500 outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/50 cursor-pointer"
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
