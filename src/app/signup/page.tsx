"use client";

import { AuthScreen } from "@/components/AuthScreen";
import { LanguageProvider } from "@/context/LanguageContext";

export default function SignupPage() {
  return (
    <LanguageProvider>
      <AuthScreen initialMode="signup" />
    </LanguageProvider>
  );
}
