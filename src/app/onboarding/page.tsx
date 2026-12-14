"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogOut, Compass, GraduationCap, CalendarRange } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { LanguageProvider, useLanguage } from "@/context/LanguageContext";
import {
  CURRENT_SEMESTER_STORAGE_PREFIX,
  LEGACY_CURRENT_SEMESTER_KEY,
  USER_PREFS_STORAGE_PREFIX,
  clampTargetGraduationSks,
  isMissingColumnError,
  userPrefsStorageKey,
  validateOnboardingInput,
  type OnboardingErrorCode,
  type UserPrefs,
} from "@/lib/user-prefs";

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

const inputClass =
  "w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40";

function OnboardingScreen() {
  const router = useRouter();
  const supabase = createClient();
  const { t } = useLanguage();

  const [checking, setChecking] = useState(true);
  const checkedRef = useRef(false);

  const [fullName, setFullName] = useState("");
  const [university, setUniversity] = useState("");
  const [program, setProgram] = useState("");
  const [targetSks, setTargetSks] = useState("144");
  const [academicYear, setAcademicYear] = useState("");
  const [semesterNumber, setSemesterNumber] = useState("1");
  const [semesterLabel, setSemesterLabel] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<OnboardingErrorCode[]>([]);

  useEffect(() => {
    if (checkedRef.current) return;
    checkedRef.current = true;

    let cancelled = false;

    async function check() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (cancelled) return;
      if (!user) {
        router.replace("/login");
        return;
      }

      const [profileRes, semestersRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("semesters").select("id").limit(1),
      ]);

      if (cancelled) return;

      const profile = profileRes.data as
        | {
            full_name?: string | null;
            university?: string | null;
            program?: string | null;
            target_graduation_sks?: number | null;
            onboarding_completed?: boolean | null;
          }
        | null;

      const hasSemester = Array.isArray(semestersRes.data) && semestersRes.data.length > 0;
      const alreadyOnboarded = profile?.onboarding_completed === true;

      if (hasSemester || alreadyOnboarded) {
        router.replace("/dashboard");
        return;
      }

      setFullName(
        (profile?.full_name ?? (user.user_metadata?.full_name as string | undefined) ?? "").trim()
      );
      setUniversity((profile?.university ?? "").trim());
      setProgram((profile?.program ?? "").trim());
      setTargetSks(String(clampTargetGraduationSks(profile?.target_graduation_sks, 144)));
      const now = new Date();
      setAcademicYear(`${now.getFullYear()}/${now.getFullYear() + 1}`);
      setChecking(false);
    }

    check().catch(() => {
      if (!cancelled) {
        setError(t.onboarding.errUnknown);
        setChecking(false);
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const errorMessageFor = (code: OnboardingErrorCode): string => {
    switch (code) {
      case "fullNameRequired":
        return t.onboarding.errFullNameRequired;
      case "targetSksInvalid":
        return t.onboarding.errTargetSksInvalid;
      case "academicYearRequired":
        return t.onboarding.errAcademicYearRequired;
      case "semesterNumberInvalid":
        return t.onboarding.errSemesterNumberInvalid;
      case "dateInvalid":
        return t.onboarding.errDateInvalid;
      case "endDateBeforeStart":
        return t.onboarding.errEndDateBeforeStart;
      default:
        return t.onboarding.errUnknown;
    }
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors([]);

    const parsedSks = clampTargetGraduationSks(targetSks, 144);
    const parsedSemesterNumber = Number(semesterNumber);

    const validation = validateOnboardingInput({
      fullName,
      targetGraduationSks: parsedSks,
      academicYear,
      semesterNumber: parsedSemesterNumber,
      startDate,
      endDate,
    });

    if (!validation.ok) {
      setFieldErrors(validation.errors);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError(t.onboarding.errNoSession);
      return;
    }

    setSaving(true);

    const cleanName = fullName.trim();
    const cleanUniversity = university.trim();
    const cleanProgram = program.trim();
    const cleanYear = academicYear.trim();
    const cleanLabel = semesterLabel.trim();

    // 1. Profile upsert (graceful fallback when schema patch V7 is not applied).
    const fullPayload = {
      id: user.id,
      full_name: cleanName,
      university: cleanUniversity || null,
      program: cleanProgram || null,
      target_graduation_sks: parsedSks,
      onboarding_completed: true,
    };

    let profileError: unknown = null;
    const fullRes = await supabase.from("profiles").upsert(fullPayload, { onConflict: "id" });
    if (fullRes.error && isMissingColumnError(fullRes.error)) {
      const fallbackRes = await supabase
        .from("profiles")
        .upsert(
          {
            id: user.id,
            full_name: cleanName,
            university: cleanUniversity || null,
          },
          { onConflict: "id" }
        );
      profileError = fallbackRes.error;
    } else {
      profileError = fullRes.error;
    }

    if (profileError) {
      setSaving(false);
      const message =
        profileError && typeof profileError === "object" && "message" in profileError
          ? String((profileError as { message?: unknown }).message)
          : t.onboarding.errUnknown;
      setError(`${t.onboarding.errProfileSave}: ${message}`);
      return;
    }

    // 2. Persist the full preference snapshot (including patch-only fields) locally
    //    so the UI works even before the remote schema patch lands.
    const prefs: UserPrefs = {
      fullName: cleanName,
      university: cleanUniversity,
      program: cleanProgram,
      targetGraduationSks: parsedSks,
      portals: [],
      onboardingCompleted: true,
    };
    try {
      window.localStorage.setItem(userPrefsStorageKey(user.id), JSON.stringify(prefs));
    } catch {
      // Storage may be unavailable (private mode / quota) — onboarding still proceeds.
    }

    // 3. Insert the first semester only when the account still has none.
    const { data: existing } = await supabase.from("semesters").select("id").limit(1);

    if (!Array.isArray(existing) || existing.length === 0) {
      const { data: inserted, error: semesterError } = await supabase
        .from("semesters")
        .insert({
          user_id: user.id,
          academic_year: cleanYear,
          semester_number: parsedSemesterNumber,
          label: cleanLabel || null,
          is_current: true,
          start_date: startDate || null,
          end_date: endDate || null,
        })
        .select("id")
        .maybeSingle();

      if (semesterError) {
        setSaving(false);
        setError(`${t.onboarding.errSemesterInsert}: ${semesterError.message}`);
        return;
      }

      if (inserted?.id) {
        try {
          window.localStorage.setItem(`${CURRENT_SEMESTER_STORAGE_PREFIX}${user.id}`, inserted.id);
        } catch {
          // Non-fatal: SemesterContext falls back to the is_current row.
        }
      }
    }

    setSaving(false);
    router.replace("/dashboard");
    router.refresh();
  }

  async function handleLogout() {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        window.localStorage.removeItem(`kh_focus_timer_${user.id}`);
        window.localStorage.removeItem(`${CURRENT_SEMESTER_STORAGE_PREFIX}${user.id}`);
        window.localStorage.removeItem(`${USER_PREFS_STORAGE_PREFIX}${user.id}`);
      }
      window.localStorage.removeItem(LEGACY_CURRENT_SEMESTER_KEY);
    } catch {
      // Storage may be unavailable — logout must proceed.
    }
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070B14] px-4">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-400">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500" />
          {t.common.loading}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070B14] px-4 py-10 text-slate-100">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-9 w-9 drop-shadow-md" />
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-white leading-tight">
                {t.onboarding.title}
              </h1>
              <p className="text-[11px] font-medium text-slate-400 mt-0.5">{t.onboarding.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B1120] px-2.5 py-1.5 text-[11px] font-medium text-rose-400 transition hover:border-rose-900/60 hover:bg-rose-950/30 hover:text-rose-300 cursor-pointer"
          >
            <LogOut size={13} />
            <span>{t.onboarding.switchAccountBtn}</span>
          </button>
        </div>

        <p className="mb-5 text-xs leading-relaxed text-slate-400">{t.onboarding.description}</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Academic profile */}
          <section className="rounded-xl border border-slate-800/90 bg-[#0F172A] p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.5),inset_0_1px_0_0_rgba(255,255,255,0.04)]">
            <div className="mb-4 flex items-center gap-2">
              <GraduationCap size={16} className="text-blue-400" />
              <div>
                <h2 className="text-sm font-semibold text-slate-100">{t.onboarding.profileSectionTitle}</h2>
                <p className="text-[11px] text-slate-400">{t.onboarding.profileSectionDesc}</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  {t.onboarding.fullNameLabel}
                </label>
                <input
                  className={inputClass}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t.onboarding.fullNamePlaceholder}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  {t.onboarding.universityLabel}
                </label>
                <input
                  className={inputClass}
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder={t.onboarding.universityPlaceholder}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  {t.onboarding.programLabel}
                </label>
                <input
                  className={inputClass}
                  value={program}
                  onChange={(e) => setProgram(e.target.value)}
                  placeholder={t.onboarding.programPlaceholder}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  {t.onboarding.targetSksLabel}
                </label>
                <input
                  type="number"
                  min={20}
                  max={300}
                  step={1}
                  className={inputClass}
                  value={targetSks}
                  onChange={(e) => setTargetSks(e.target.value)}
                />
                <p className="mt-1 text-[11px] text-slate-400">{t.onboarding.targetSksHint}</p>
              </div>
            </div>
          </section>

          {/* First semester */}
          <section className="rounded-xl border border-slate-800/90 bg-[#0F172A] p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.5),inset_0_1px_0_0_rgba(255,255,255,0.04)]">
            <div className="mb-4 flex items-center gap-2">
              <CalendarRange size={16} className="text-cyan-400" />
              <div>
                <h2 className="text-sm font-semibold text-slate-100">{t.onboarding.semesterSectionTitle}</h2>
                <p className="text-[11px] text-slate-400">{t.onboarding.semesterSectionDesc}</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  {t.onboarding.academicYearLabel}
                </label>
                <input
                  className={inputClass}
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  placeholder={t.onboarding.academicYearPlaceholder}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  {t.onboarding.semesterNumberLabel}
                </label>
                <input
                  type="number"
                  min={1}
                  max={14}
                  step={1}
                  className={inputClass}
                  value={semesterNumber}
                  onChange={(e) => setSemesterNumber(e.target.value)}
                  placeholder={t.onboarding.semesterNumberPlaceholder}
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  {t.onboarding.semesterLabelLabel}
                </label>
                <input
                  className={inputClass}
                  value={semesterLabel}
                  onChange={(e) => setSemesterLabel(e.target.value)}
                  placeholder={t.onboarding.semesterLabelPlaceholder}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  {t.onboarding.startDateLabel}{" "}
                  <span className="text-slate-400">{t.onboarding.optionalSuffix}</span>
                </label>
                <input
                  type="date"
                  className={inputClass}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  {t.onboarding.endDateLabel}{" "}
                  <span className="text-slate-400">{t.onboarding.optionalSuffix}</span>
                </label>
                <input
                  type="date"
                  className={inputClass}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
          </section>

          {fieldErrors.length > 0 && (
            <ul className="space-y-1 rounded-lg border border-rose-900/50 bg-rose-950/30 px-3 py-2">
              {fieldErrors.map((code) => (
                <li key={code} className="text-xs font-medium text-rose-300">
                  {errorMessageFor(code)}
                </li>
              ))}
            </ul>
          )}

          {error && (
            <p className="rounded-lg border border-rose-900/50 bg-rose-950/30 px-3 py-2 text-xs font-medium text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg border border-blue-500/40 bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
          >
            {saving ? t.onboarding.submittingBtn : t.onboarding.submitBtn}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
            <Compass size={12} />
            {t.onboarding.footer}
          </p>
        </form>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <LanguageProvider>
      <OnboardingScreen />
    </LanguageProvider>
  );
}
