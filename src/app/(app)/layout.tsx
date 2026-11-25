import { SemesterProvider } from "@/components/SemesterContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { UserPrefsProvider } from "@/context/UserPrefsContext";
import { AppShell } from "@/components/AppShell";
import { ToastProvider } from "@/components/ui";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <UserPrefsProvider>
        <ToastProvider>
          <SemesterProvider>
            <AppShell>{children}</AppShell>
          </SemesterProvider>
        </ToastProvider>
      </UserPrefsProvider>
    </LanguageProvider>
  );
}
