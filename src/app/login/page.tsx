"use client";

import { AuthScreen } from "@/components/AuthScreen";
import { LanguageProvider } from "@/context/LanguageContext";

export default function LoginPage() {
  return (
    <LanguageProvider>
      <AuthScreen initialMode="login" />
    </LanguageProvider>
  );
}
