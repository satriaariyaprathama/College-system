"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { FlightAiWorkspace } from "@/components/FlightAiWorkspace";

function AiHubContent() {
  const searchParams = useSearchParams();
  const promptParam = searchParams.get("prompt") ?? undefined;
  const autoRun = searchParams.get("autorun") === "1";

  return (
    <FlightAiWorkspace
      variant="page"
      active={true}
      initialPrompt={promptParam}
      autoRunPrompt={autoRun}
    />
  );
}

export default function AiHubPage() {
  const { t } = useLanguage();
  return (
    <Suspense fallback={<p className="py-6 text-sm text-slate-400">{t.common.loading}</p>}>
      <AiHubContent />
    </Suspense>
  );
}
