"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader, SegmentedTabs } from "@/components/ui";
import { useLanguage } from "@/context/LanguageContext";
import WeeklyReviewTab from "./components/WeeklyReviewTab";
import MonthlyReviewTab from "./components/MonthlyReviewTab";
import SemesterReviewTab from "./components/SemesterReviewTab";
import CalendarDpaTab from "./components/CalendarDpaTab";
import { CalendarCheck2, Clock, CalendarDays, Award } from "lucide-react";

type ReviewTab = "weekly" | "monthly" | "semester" | "timeline";

export default function ReviewPage() {
  const { t } = useLanguage();
  return (
    <Suspense fallback={<p className="text-sm text-slate-400 py-6">{t.review.loadingPage}</p>}>
      <ReviewContent />
    </Suspense>
  );
}

function ReviewContent() {
  const searchParams = useSearchParams();
  const { t } = useLanguage();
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
        title={t.reviewPage.title}
        description={t.reviewPage.desc}
      />

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        className="grid grid-cols-2 sm:flex sm:w-fit gap-1.5"
        options={[
          { id: "weekly", label: t.review.tabWeekly, icon: <Clock size={14} /> },
          { id: "monthly", label: t.review.tabMonthly, icon: <CalendarDays size={14} /> },
          { id: "semester", label: t.review.tabSemester, icon: <Award size={14} /> },
          { id: "timeline", label: t.review.tabTimeline, icon: <CalendarCheck2 size={14} /> },
        ]}
      />

      <div key={tab} className="kh-tab-enter">
        {tab === "weekly" && <WeeklyReviewTab />}
        {tab === "monthly" && <MonthlyReviewTab />}
        {tab === "semester" && <SemesterReviewTab />}
        {tab === "timeline" && <CalendarDpaTab />}
      </div>
    </div>
  );
}
