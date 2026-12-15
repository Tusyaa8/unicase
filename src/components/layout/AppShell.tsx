import React from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { MobileBottomNav } from "./MobileBottomNav";
import { InactivityGuard } from "@/src/components/security/InactivityGuard";
import { useRole } from "@/src/context/RoleContext";
import { useAuth } from "@/src/context/AuthContext";
import { cn } from "@/src/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { role } = useRole();
  const showPatientBottomNav =
    Boolean(user) && (role === "patient" || role === "guardian");

  return (
    <div className="min-h-screen min-w-0 flex flex-col bg-[#F1F8F4] text-[#0B2E22]">
      <Header />
      <InactivityGuard />
      <main
        className={cn(
          "flex-1 min-w-0",
          showPatientBottomNav && "pb-24 md:pb-0"
        )}
      >
        {children}
      </main>
      <div className={cn("min-w-0", showPatientBottomNav && "pb-20 md:pb-0")}>
        <Footer />
      </div>
      {showPatientBottomNav && <MobileBottomNav />}
    </div>
  );
}
