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
    <Suspense fallback={<p className="text-sm text-zinc-400 py-6">Loading Plan & Review...</p>}>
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

      <div className="flex w-full sm:w-fit overflow-x-auto no-scrollbar rounded-xl bg-slate-900/90 border border-slate-800 p-1 text-xs sm:text-sm font-medium gap-1">
        <button
          onClick={() => setTab("weekly")}
          className={`flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 transition whitespace-nowrap flex-1 sm:flex-initial ${
            tab === "weekly"
              ? "bg-slate-800 text-slate-100 shadow-xs font-semibold"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Clock size={15} />
          Weekly Plan & Review
        </button>

        <button
          onClick={() => setTab("monthly")}
          className={`flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 transition whitespace-nowrap flex-1 sm:flex-initial ${
            tab === "monthly"
              ? "bg-slate-800 text-slate-100 shadow-xs font-semibold"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <CalendarDays size={15} />
          Monthly Plan & Review
        </button>

        <button
          onClick={() => setTab("semester")}
          className={`flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 transition whitespace-nowrap flex-1 sm:flex-initial ${
            tab === "semester"
              ? "bg-slate-800 text-slate-100 shadow-xs font-semibold"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Award size={15} />
          Semester & Compass
        </button>

        <button
          onClick={() => setTab("timeline")}
          className={`flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 transition whitespace-nowrap flex-1 sm:flex-initial ${
            tab === "timeline"
              ? "bg-slate-800 text-blue-400 shadow-xs font-semibold"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <CalendarCheck2 size={15} className="text-blue-400" />
          Academic Calendar & DPA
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
