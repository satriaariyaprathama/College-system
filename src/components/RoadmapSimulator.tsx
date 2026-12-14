"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/context/LanguageContext";
import { Badge, Button, Card, useTactilePointer, useToast } from "@/components/ui";
import {
  DEFAULT_SEMESTER_SKS,
  calculateCoursesGpa,
  evaluateSksWorkload,
  persistRoadmapConfig,
  resolveSemesterTargetGpa,
  type WorkloadEvaluation,
} from "@/lib/gpa";
import {
  SIM_GRADE_OPTIONS,
  SIM_SEMESTER_NUMBERS,
  buildSemesterTrajectory,
  clampSemesterSks,
  normalizeTargetGpaInput,
  projectTotalSks,
  simulateCourseGradesGpa,
} from "@/lib/simulator";
import type { Course } from "@/lib/types";
import { CloudUpload, Loader2, Save, Wand2 } from "lucide-react";

const WORKLOAD_STYLES: Record<WorkloadEvaluation["badgeColor"], string> = {
  emerald: "border-emerald-500/30 bg-emerald-950/50 text-emerald-300",
  indigo: "border-blue-500/30 bg-blue-950/50 text-blue-300",
  amber: "border-amber-500/30 bg-amber-950/50 text-amber-300",
  red: "border-rose-500/30 bg-rose-950/50 text-rose-300",
  zinc: "border-slate-700 bg-slate-800/70 text-slate-300",
};

export interface RoadmapSimulatorProps {
  userId: string;
  activeSemesterNumber: number;
  targetGraduationSks: number;
  courses: Course[];
  initialSks: Record<number, number>;
  initialIpk: Record<number, string>;
}

export function RoadmapSimulator({
  userId,
  activeSemesterNumber,
  targetGraduationSks,
  courses,
  initialSks,
  initialIpk,
}: RoadmapSimulatorProps) {
  const supabase = createClient();
  const toast = useToast();
  const { handlers: tactileHandlers } = useTactilePointer();
  const { lang, t } = useLanguage();
  const copy = t.review.semester;

  const [sksMap, setSksMap] = useState<Record<number, number>>({
    ...DEFAULT_SEMESTER_SKS,
    ...initialSks,
  });
  const [ipkMap, setIpkMap] = useState<Record<number, string>>({ ...initialIpk });
  const [selected, setSelected] = useState<number>(activeSemesterNumber);
  const [gradeOverrides, setGradeOverrides] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<string>(() =>
    JSON.stringify({ sks: initialSks, ipk: initialIpk })
  );

  useEffect(() => {
    setSksMap({ ...DEFAULT_SEMESTER_SKS, ...initialSks });
    setIpkMap({ ...initialIpk });
    setLastSaved(JSON.stringify({ sks: initialSks, ipk: initialIpk }));
  }, [initialSks, initialIpk]);

  useEffect(() => {
    setSelected(activeSemesterNumber);
  }, [activeSemesterNumber]);

  const activeSks = useMemo(
    () => courses.reduce((sum, course) => sum + (course.credits || 0), 0),
    [courses]
  );
  const catalogGpa = useMemo(() => calculateCoursesGpa(courses), [courses]);

  const simulatedGrades = useMemo(
    () => simulateCourseGradesGpa(courses, gradeOverrides),
    [courses, gradeOverrides]
  );

  const effectiveActiveGpa =
    courses.length > 0
      ? Object.keys(gradeOverrides).length > 0
        ? simulatedGrades.gpa
        : catalogGpa.gpa
      : undefined;

  const trajectory = useMemo(
    () =>
      buildSemesterTrajectory({
        sksMap,
        targetIpkMap: ipkMap,
        activeSemesterNumber,
        activeCoursesGpa: effectiveActiveGpa,
        activeSks,
      }),
    [sksMap, ipkMap, activeSemesterNumber, effectiveActiveGpa, activeSks]
  );

  const projectedIpk = trajectory[trajectory.length - 1]?.cumulativeIpkFormatted ?? "0.00";
  const cumulativeSks = trajectory[trajectory.length - 1]?.cumulativeSks ?? 0;
  const totalPlannedSks = useMemo(() => projectTotalSks(sksMap), [sksMap]);
  const sksProgressPct = Math.min(
    100,
    Math.round((Math.min(cumulativeSks, targetGraduationSks) / Math.max(1, targetGraduationSks)) * 100)
  );

  const dirty = useMemo(
    () => JSON.stringify({ sks: sksMap, ipk: ipkMap }) !== lastSaved,
    [sksMap, ipkMap, lastSaved]
  );

  const selectedSks = sksMap[selected] ?? DEFAULT_SEMESTER_SKS[selected] ?? 20;
  const selectedIps = resolveSemesterTargetGpa(
    selected,
    ipkMap,
    selected === activeSemesterNumber ? effectiveActiveGpa : undefined
  ).formatted;
  const selectedWorkload = evaluateSksWorkload(
    selected === activeSemesterNumber && activeSks > 0 ? activeSks : selectedSks,
    selected,
    lang
  );

  function setSemesterSks(semester: number, value: number) {
    const clamped = clampSemesterSks(value);
    setSksMap((prev) => ({ ...prev, [semester]: clamped }));
  }

  function setSemesterIpk(semester: number, value: string) {
    setIpkMap((prev) => ({ ...prev, [semester]: value }));
  }

  function gradeValueFor(course: Course): string {
    const override = gradeOverrides[course.id];
    if (override) return override;
    const existing = course.target_grade ?? "";
    return (SIM_GRADE_OPTIONS as readonly string[]).includes(existing) ? existing : "A";
  }

  function applyPreset(preset: "balanced" | "fast" | "reset") {
    if (preset === "reset") {
      setSksMap({ ...DEFAULT_SEMESTER_SKS });
      setIpkMap({});
      return;
    }
    if (preset === "balanced") {
      const next: Record<number, number> = {};
      for (const semester of SIM_SEMESTER_NUMBERS) next[semester] = 20;
      setSksMap(next);
      return;
    }
    const nextSks: Record<number, number> = {};
    const nextIpk: Record<number, string> = { ...ipkMap };
    for (const semester of SIM_SEMESTER_NUMBERS) {
      nextSks[semester] = semester <= 6 ? 22 : semester === 7 ? 16 : 12;
      nextIpk[semester] = "3.90";
    }
    setSksMap(nextSks);
    setIpkMap(nextIpk);
  }

  function applySimulatedGradeToTarget() {
    if (!simulatedGrades.formatted || simulatedGrades.gpa <= 0) return;
    setIpkMap((prev) => ({
      ...prev,
      [activeSemesterNumber]: simulatedGrades.formatted,
    }));
    toast.success(copy.simApplyToast);
  }

  async function handleSave() {
    if (!userId) return;
    setSaving(true);
    const res = await persistRoadmapConfig(supabase, userId, { sks: sksMap, ipk: ipkMap });
    setSaving(false);
    if (!res.ok) {
      toast.error(`${copy.simSaveErrToast}: ${res.error ?? ""}`);
      return;
    }
    setLastSaved(JSON.stringify({ sks: sksMap, ipk: ipkMap }));
    toast.success(copy.simSavedToast);
  }

  // ---- SVG chart geometry -------------------------------------------------
  const chart = { w: 680, h: 190, padX: 28, padTop: 16, padBottom: 26 };
  const innerW = chart.w - chart.padX * 2;
  const innerH = chart.h - chart.padTop - chart.padBottom;
  const xFor = (index: number) =>
    chart.padX + (innerW * index) / Math.max(1, trajectory.length - 1);
  const yFor = (gpa: number) =>
    chart.padTop + innerH - (Math.min(4, Math.max(0, gpa)) / 4) * innerH;
  const ipsPath = trajectory
    .map((point, index) => `${index === 0 ? "M" : "L"} ${xFor(index)} ${yFor(point.ips)}`)
    .join(" ");
  const ipkPath = trajectory
    .map(
      (point, index) => `${index === 0 ? "M" : "L"} ${xFor(index)} ${yFor(point.cumulativeIpk)}`
    )
    .join(" ");

  return (
    <div className="space-y-4">
      {/* Header metrics */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-300">
            {copy.simProjectedIpk(projectedIpk)}
          </span>
          <span className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-300">
            {copy.targetSksLabel(totalPlannedSks, targetGraduationSks)}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              dirty
                ? "border border-amber-500/40 bg-amber-950/40 text-amber-300"
                : "border border-emerald-500/40 bg-emerald-950/40 text-emerald-300"
            }`}
          >
            {dirty ? copy.simUnsavedBadge : copy.simSavedBadge}
          </span>
        </div>
        <Button
          onClick={handleSave}
          disabled={saving || !dirty}
          className="w-full sm:w-auto sm:ml-auto !text-xs !py-2 sm:!py-1.5"
        >
          {saving ? <Loader2 size={13} className="animate-spin" /> : <CloudUpload size={13} />}
          {saving ? copy.simSavingBtn : copy.simSaveBtn}
        </Button>
      </div>

      {/* 8-semester trajectory strip */}
      <div className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-2 -mx-1 px-1 no-scrollbar sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-4 xl:grid-cols-8">
        {SIM_SEMESTER_NUMBERS.map((num) => {
          const isActive = num === activeSemesterNumber;
          const isPast = num < activeSemesterNumber;
          const isSelected = num === selected;
          const targetSks = sksMap[num] ?? DEFAULT_SEMESTER_SKS[num] ?? 20;
          const smtSks = isActive && activeSks > 0 ? activeSks : targetSks;
          const point = trajectory[num - 1];
          return (
            <button
              type="button"
              key={num}
              onClick={() => setSelected(num)}
              {...tactileHandlers}
              className={`kh-tactile kh-spotlight kh-tactile-ready relative overflow-hidden min-w-[44vw] shrink-0 snap-start sm:min-w-0 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                isSelected
                  ? "border-blue-400 bg-blue-950/40 ring-1 ring-blue-400/40"
                  : isActive
                  ? "border-blue-500/60 bg-blue-950/25 hover:border-blue-400"
                  : isPast
                  ? "border-emerald-500/30 bg-emerald-950/20 hover:border-emerald-500/50"
                  : "border-slate-800 bg-[#0F172A] hover:border-slate-700"
              }`}
              aria-pressed={isSelected}
            >
              <div className="kh-tactile-layer flex h-full w-full min-w-0 flex-col justify-between">
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="text-[11px] font-black uppercase text-slate-200">
                  {t.common.semesterLabel} {num}
                </span>
                {isActive ? (
                  <span className="rounded-full bg-blue-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
                    {copy.statusActive}
                  </span>
                ) : isPast ? (
                  <span className="rounded bg-emerald-950/70 px-1 py-0.5 text-[9px] font-semibold text-emerald-300">
                    {copy.statusDone}
                  </span>
                ) : (
                  <span className="rounded bg-slate-800 px-1 py-0.5 text-[9px] font-medium text-slate-400">
                    {copy.statusPlan}
                  </span>
                )}
              </div>
              <p className="text-lg font-black leading-none tracking-tight text-slate-100">
                {smtSks}{" "}
                <span className="text-[10px] font-normal text-slate-400">{t.common.sks}</span>
              </p>
              <p className="mt-1 truncate text-[10px] text-slate-400">
                {copy.cumulLabel(point?.cumulativeSks ?? 0, targetGraduationSks)}
              </p>
              <div className="mt-2 flex items-center justify-between border-t border-slate-800 pt-1.5 text-[9px] text-slate-400">
                <span className="truncate font-mono tabular-nums">
                  IPS {point?.ipsFormatted ?? "0.00"}
                </span>
                <span className="truncate font-mono tabular-nums text-emerald-300">
                  IPK {point?.cumulativeIpkFormatted ?? "0.00"}
                </span>
              </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Live trajectory chart + SKS progress */}
      <Card className="!p-3.5 sm:!p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              {copy.simTrajectoryTitle}
            </h3>
            <p className="text-[11px] text-slate-400">{copy.simTrajectoryDesc}</p>
          </div>
          <div className="flex items-center gap-3 text-[10px] font-semibold">
            <span className="inline-flex items-center gap-1 text-blue-300">
              <span className="h-1.5 w-4 rounded-full bg-blue-400" /> {copy.simIpsLegend}
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <span className="h-1.5 w-4 rounded-full bg-emerald-400" /> {copy.simIpkLegend}
            </span>
          </div>
        </div>

        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${chart.w} ${chart.h}`}
            className="h-auto w-full"
            role="img"
            aria-label={copy.simTrajectoryTitle}
          >
            {[0, 1, 2, 3, 4].map((value) => (
              <g key={value}>
                <line
                  x1={chart.padX}
                  x2={chart.w - chart.padX}
                  y1={yFor(value)}
                  y2={yFor(value)}
                  stroke="rgba(148,163,184,0.14)"
                  strokeWidth={1}
                />
                <text
                  x={chart.padX - 8}
                  y={yFor(value) + 3}
                  textAnchor="end"
                  fontSize={9}
                  fill="#64748b"
                >
                  {value.toFixed(1)}
                </text>
              </g>
            ))}

            <line
              x1={xFor(selected - 1)}
              x2={xFor(selected - 1)}
              y1={chart.padTop}
              y2={chart.padTop + innerH}
              stroke="rgba(59,130,246,0.35)"
              strokeWidth={10}
            />

            <path d={ipsPath} fill="none" stroke="#3b82f6" strokeWidth={2.4} strokeLinecap="round" />
            <path
              d={ipkPath}
              fill="none"
              stroke="#10b981"
              strokeWidth={2}
              strokeDasharray="5 4"
              strokeLinecap="round"
            />

            {trajectory.map((point, index) => (
              <g key={point.semester}>
                <circle cx={xFor(index)} cy={yFor(point.ips)} r={3.2} fill="#3b82f6" />
                <circle
                  cx={xFor(index)}
                  cy={yFor(point.cumulativeIpk)}
                  r={2.6}
                  fill="#10b981"
                />
                <text
                  x={xFor(index)}
                  y={chart.h - 8}
                  textAnchor="middle"
                  fontSize={9}
                  fill="#64748b"
                >
                  S{point.semester}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
            <span>{copy.simSksProgressLabel(cumulativeSks, targetGraduationSks)}</span>
            <span className="text-slate-200">{sksProgressPct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full border border-slate-700/60 bg-slate-800/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 via-cyan-500 to-emerald-400 transition-all duration-500"
              style={{ width: `${sksProgressPct}%` }}
            />
          </div>
        </div>
      </Card>

      {/* Inline inspector workbench */}
      <Card className="!p-3.5 sm:!p-4 space-y-4 border-slate-800 bg-[#0F172A]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            {copy.simInspectorTitle(selected)}
          </h3>
          <span
            className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${WORKLOAD_STYLES[selectedWorkload.badgeColor]}`}
          >
            {copy.simWorkloadLabel}: {selectedWorkload.label}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* SKS control */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-slate-300" htmlFor="sim-sks">
                {copy.simSksLabel}
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSemesterSks(selected, selectedSks - 1)}
                  className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
                  aria-label="-1 SKS"
                >
                  −
                </button>
                <span className="min-w-10 text-center font-mono text-sm font-bold tabular-nums text-slate-100">
                  {selectedSks}
                </span>
                <button
                  type="button"
                  onClick={() => setSemesterSks(selected, selectedSks + 1)}
                  className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
                  aria-label="+1 SKS"
                >
                  +
                </button>
              </div>
            </div>
            <input
              id="sim-sks"
              type="range"
              min={1}
              max={24}
              step={1}
              value={selectedSks}
              onChange={(event) => setSemesterSks(selected, Number(event.target.value))}
              className="w-full accent-blue-500 cursor-pointer"
            />
            <p className="text-[10px] leading-relaxed text-slate-400">
              {selectedWorkload.description}
            </p>
          </div>

          {/* GPA control */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-slate-300" htmlFor="sim-ips">
                {copy.simTargetIpsLabel}
              </label>
              <span className="font-mono text-sm font-bold tabular-nums text-blue-300">
                {selectedIps}
              </span>
            </div>
            <input
              id="sim-ips"
              type="range"
              min={0}
              max={4}
              step={0.01}
              value={Number(selectedIps)}
              onChange={(event) =>
                setSemesterIpk(selected, Number(event.target.value).toFixed(2))
              }
              className="w-full accent-emerald-500 cursor-pointer"
            />
            <input
              type="text"
              inputMode="decimal"
              value={ipkMap[selected] ?? ""}
              placeholder={selectedIps}
              onChange={(event) => setSemesterIpk(selected, event.target.value)}
              onBlur={(event) =>
                setSemesterIpk(
                  selected,
                  normalizeTargetGpaInput(event.target.value) || selectedIps
                )
              }
              className="w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Quick presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {copy.simPresetsLabel}
          </span>
          <button
            type="button"
            onClick={() => applyPreset("balanced")}
            className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[11px] font-medium text-slate-300 hover:border-blue-500/50 hover:text-white cursor-pointer"
          >
            <Wand2 size={11} /> {copy.simPresetBalanced}
          </button>
          <button
            type="button"
            onClick={() => applyPreset("fast")}
            className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[11px] font-medium text-slate-300 hover:border-emerald-500/50 hover:text-white cursor-pointer"
          >
            {copy.simPresetFastTrack}
          </button>
          <button
            type="button"
            onClick={() => applyPreset("reset")}
            className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[11px] font-medium text-slate-300 hover:border-rose-500/50 hover:text-white cursor-pointer"
          >
            {copy.simPresetReset}
          </button>
        </div>

        {/* What-if course grades for the active semester */}
        {selected === activeSemesterNumber && (
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
                  {copy.simCourseGradesTitle}
                </p>
                <p className="text-[10px] text-slate-400">{copy.simCourseGradesDesc}</p>
              </div>
              <Badge color="emerald">{copy.simIpsResult(simulatedGrades.formatted)}</Badge>
            </div>

            {courses.length === 0 ? (
              <p className="text-[11px] text-slate-400 italic">{copy.simCourseGradesEmpty}</p>
            ) : (
              <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {courses.map((course) => (
                  <div
                    key={course.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#0F172A] px-2.5 py-1.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold text-slate-200">
                        {course.name}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {course.code ? `${course.code} · ` : ""}
                        {course.credits} {t.common.sks}
                      </p>
                    </div>
                    <select
                      value={gradeValueFor(course)}
                      onChange={(event) =>
                        setGradeOverrides((prev) => ({
                          ...prev,
                          [course.id]: event.target.value,
                        }))
                      }
                      aria-label={`${copy.simGradeLabel} ${course.name}`}
                      className="shrink-0 rounded-lg border border-slate-700 bg-[#0B1120] px-2 py-1 text-[11px] font-semibold text-slate-100 focus:border-blue-500 focus:outline-none cursor-pointer"
                    >
                      {SIM_GRADE_OPTIONS.map((grade) => (
                        <option key={grade} value={grade}>
                          {grade}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end">
              <Button
                variant="secondary"
                onClick={applySimulatedGradeToTarget}
                disabled={simulatedGrades.gpa <= 0}
                className="!text-[11px] !py-1"
              >
                <Save size={12} /> {copy.simApplyToSemesterBtn}
              </Button>
            </div>
          </div>
        )}

        <p className="text-[10px] text-slate-400">{copy.simSelectHint}</p>
      </Card>
    </div>
  );
}
