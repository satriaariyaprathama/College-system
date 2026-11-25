"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/ui";
import WeeklyReviewTab from "./components/WeeklyReviewTab";
import MonthlyReviewTab from "./components/MonthlyReviewTab";
import SemesterReviewTab from "./components/SemesterReviewTab";
import CalendarDpaTab from "./components/CalendarDpaTab";
import { CalendarCheck2, Clock, CalendarDays, Award } from "lucide-react";

type ReviewTab = "weekly" | "monthly" | "semester" | "timeline";

export default function ReviewPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-400 py-6">Loading Plan & Review...</p>}>
      <ReviewContent />
    </Suspense>
  );
}

function ReviewContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  
  const initialTab: ReviewTab =
    tabParam === "timeline" || tabParam === "dpa" || tabParam === "calendar"
      ? "timeline"
      : tabParam === "monthly"
      ? "monthly"
      : tabParam === "semester"
      ? "semester"
      : "weekly";

  const [tab, setTab] = useState<ReviewTab>(initialTab);

  useEffect(() => {
    if (tabParam) {
      if (tabParam === "timeline" || tabParam === "dpa" || tabParam === "calendar") {
        setTab("timeline");
      } else if (tabParam === "weekly" || tabParam === "monthly" || tabParam === "semester") {
        setTab(tabParam as ReviewTab);
      }
    }
  }, [tabParam]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Plan & Review"
        description="Strategic goal planning, periodic retrospectives (weekly, monthly, semester), academic advisor (DPA) guidance, and academic calendar timeline."
      />

      <div className="grid grid-cols-2 sm:flex sm:w-fit gap-1.5 rounded-xl bg-slate-900/90 border border-slate-800 p-1.5 text-xs sm:text-sm font-medium">
        <button
          onClick={() => setTab("weekly")}
          className={`flex items-center justify-center sm:justify-start gap-1.5 rounded-lg px-3 py-2 sm:py-1.5 transition ${
            tab === "weekly"
              ? "bg-blue-600 text-white font-semibold shadow-xs"
              : "bg-slate-950/40 sm:bg-transparent text-slate-400 hover:text-slate-100"
          }`}
        >
          <Clock size={14} className="shrink-0" />
          <span className="truncate">Weekly Plan</span>
        </button>

        <button
          onClick={() => setTab("monthly")}
          className={`flex items-center justify-center sm:justify-start gap-1.5 rounded-lg px-3 py-2 sm:py-1.5 transition ${
            tab === "monthly"
              ? "bg-blue-600 text-white font-semibold shadow-xs"
              : "bg-slate-950/40 sm:bg-transparent text-slate-400 hover:text-slate-100"
          }`}
        >
          <CalendarDays size={14} className="shrink-0" />
          <span className="truncate">Monthly Plan</span>
        </button>

        <button
          onClick={() => setTab("semester")}
          className={`flex items-center justify-center sm:justify-start gap-1.5 rounded-lg px-3 py-2 sm:py-1.5 transition ${
            tab === "semester"
              ? "bg-blue-600 text-white font-semibold shadow-xs"
              : "bg-slate-950/40 sm:bg-transparent text-slate-400 hover:text-slate-100"
          }`}
        >
          <Award size={14} className="shrink-0" />
          <span className="truncate">Semester & Compass</span>
        </button>

        <button
          onClick={() => setTab("timeline")}
          className={`flex items-center justify-center sm:justify-start gap-1.5 rounded-lg px-3 py-2 sm:py-1.5 transition ${
            tab === "timeline"
              ? "bg-blue-600 text-white font-semibold shadow-xs"
              : "bg-slate-950/40 sm:bg-transparent text-slate-400 hover:text-slate-100"
          }`}
        >
          <CalendarCheck2 size={14} className="shrink-0" />
          <span className="truncate">Calendar & DPA</span>
        </button>
      </div>

      <div>
        {tab === "weekly" && <WeeklyReviewTab />}
        {tab === "monthly" && <MonthlyReviewTab />}
        {tab === "semester" && <SemesterReviewTab />}
        {tab === "timeline" && <CalendarDpaTab />}
      </div>
    </div>
  );
}
