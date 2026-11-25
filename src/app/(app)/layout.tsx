import { SemesterProvider } from "@/components/SemesterContext";
import { AppShell } from "@/components/AppShell";
import { ToastProvider } from "@/components/ui";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <SemesterProvider>
        <AppShell>{children}</AppShell>
      </SemesterProvider>
    </ToastProvider>
  );
}
