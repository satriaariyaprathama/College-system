"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  GraduationCap,
  CheckSquare,
  FolderKanban,
  ClipboardList,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Compass,
} from "lucide-react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";

// 5 Core Navigation Pillars
const MAIN_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/academics", label: "Academics", icon: GraduationCap },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/review", label: "Plan & Review", icon: ClipboardList },
];

// 4 Essential Tabs for Mobile Bottom Bar
const MOBILE_BOTTOM_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/academics", label: "Academics", icon: GraduationCap },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/review", label: "Plan & Review", icon: ClipboardList },
];

const PORTAL_LINKS = [
  { href: "https://portal.uad.ac.id", label: "Portal UAD" },
  { href: "https://simeru.uad.ac.id", label: "SIMERU UAD" },
  { href: "https://elearning.uad.ac.id", label: "E-Learning UAD" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { semesters, currentSemesterId, setCurrentSemesterId } = useSemesters();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#070B14] text-slate-100">
      {/* Desktop sidebar (Deep Oxford Navy #0B1120) */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:h-screen md:overflow-y-auto border-r border-slate-800/80 bg-[#0B1120] px-3.5 py-5 select-none">
        <div className="mb-4 px-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 font-bold text-white text-xs ring-1 ring-blue-400/30">
              KH
            </span>
            <div>
              <p className="text-sm font-bold tracking-tight text-white leading-none">
                Kuliah Hub
              </p>
              <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                Executive Flight Deck
              </p>
            </div>
          </div>
        </div>

        <SemesterSelect
          semesters={semesters}
          value={currentSemesterId}
          onChange={setCurrentSemesterId}
        />

        {/* 5 Navigation Pillars */}
        <nav className="mt-4 flex-1 space-y-1">
          {MAIN_NAV.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40 ${
                  active
                    ? "bg-blue-600/15 text-white border border-blue-500/30 font-semibold shadow-2xs"
                    : "border border-transparent text-slate-400 hover:bg-slate-900/80 hover:text-slate-200"
                }`}
              >
                <Icon size={17} className={active ? "text-blue-400" : "text-slate-400"} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* University Portals */}
        <div className="border-t border-slate-800/80 pt-3 pb-2">
          <div className="mb-1.5 flex items-center gap-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Compass size={12} />
            <span>University Portals</span>
          </div>
          <div className="space-y-0.5">
            {PORTAL_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-slate-400 hover:bg-slate-900/80 hover:text-blue-400 transition outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40"
              >
                <span>{link.label}</span>
                <ExternalLink size={12} className="text-slate-600" />
              </a>
            ))}
          </div>
        </div>

        {/* Settings & Logout */}
        <div className="space-y-0.5 border-t border-slate-800/80 pt-2">
          <Link
            href="/settings"
            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40 ${
              pathname === "/settings"
                ? "bg-blue-600/15 text-white border border-blue-500/30 font-semibold"
                : "border border-transparent text-slate-400 hover:bg-slate-900/80 hover:text-slate-200"
            }`}
          >
            <Settings size={16} />
            Settings
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-rose-400 transition hover:bg-rose-950/40 hover:text-rose-300 outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40 cursor-pointer"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-slate-800 bg-[#0B1120]/95 backdrop-blur px-4 py-3 text-slate-100 md:hidden">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded bg-blue-600 font-bold text-white text-[10px] ring-1 ring-blue-400/30">
            KH
          </span>
          <div>
            <p className="text-sm font-bold text-white leading-none">Kuliah Hub</p>
            <p className="text-[9px] text-slate-400">Executive Flight Deck</p>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-900 hover:text-white transition outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Drawer (Executive Oxford Navy) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="absolute right-0 top-0 h-full w-72 space-y-4 border-l border-slate-800 bg-[#0B1120]/95 backdrop-blur p-5 pt-16 text-slate-100 shadow-2xl flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4 overflow-y-auto">
              <SemesterSelect
                semesters={semesters}
                value={currentSemesterId}
                onChange={setCurrentSemesterId}
              />

              <div>
                <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Main Navigation
                </p>
                <div className="space-y-1">
                  {MAIN_NAV.map((item) => {
                    const active =
                      pathname === item.href ||
                      pathname.startsWith(item.href + "/");
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40 ${
                          active
                            ? "bg-blue-600/15 text-white border border-blue-500/30 font-semibold shadow-2xs"
                            : "border border-transparent text-slate-400 hover:bg-slate-900/80 hover:text-slate-200"
                        }`}
                      >
                        <Icon size={17} className={active ? "text-blue-400" : "text-slate-400"} />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-800/80 pt-3">
                <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1.5">
                  <Compass size={12} /> University Portals
                </p>
                <div className="space-y-0.5">
                  {PORTAL_LINKS.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-slate-400 hover:bg-slate-900/80 hover:text-blue-400 transition outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40"
                    >
                      <span>{link.label}</span>
                      <ExternalLink size={12} className="text-slate-600" />
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800/80 pt-3 space-y-1">
              <Link
                href="/settings"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40 ${
                  pathname === "/settings"
                    ? "bg-blue-600/15 text-white border border-blue-500/30 font-semibold"
                    : "border border-transparent text-slate-400 hover:bg-slate-900/80 hover:text-slate-200"
                }`}
              >
                <Settings size={17} />
                Settings
              </Link>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40 cursor-pointer"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="min-w-0 flex-1 h-screen overflow-y-auto bg-[#070B14] px-4 pb-24 pt-16 md:px-8 md:py-7">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>

      {/* Mobile bottom nav: 4 essential tabs + More */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-[#0B1120]/95 backdrop-blur text-slate-100 md:hidden">
        <div className="grid grid-cols-5 py-1">
          {MOBILE_BOTTOM_NAV.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center py-1 text-[10px] font-medium transition outline-none focus:outline-none ${
                  active ? "text-blue-400 font-semibold" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon size={18} />
                <span className="mt-0.5">{item.label}</span>
              </Link>
            );
          })}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center py-1 text-[10px] font-medium text-slate-400 hover:text-slate-200 outline-none focus:outline-none"
          >
            <Menu size={18} />
            <span className="mt-0.5">More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

function SemesterSelect({
  semesters,
  value,
  onChange,
}: {
  semesters: {
    id: string;
    academic_year: string;
    semester_number: number;
    label: string | null;
  }[];
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  return (
    <select
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || null)}
      className="w-full rounded-lg border border-slate-800 bg-[#070B14] px-2.5 py-1.5 text-xs font-medium text-slate-200 shadow-2xs focus:border-blue-500 outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40"
    >
      <option value="">All Semesters</option>
      {semesters.map((s) => (
        <option key={s.id} value={s.id}>
          {s.label || `${s.academic_year} · Semester ${s.semester_number}`}
        </option>
      ))}
    </select>
  );
}
