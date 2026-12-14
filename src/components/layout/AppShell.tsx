import React from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { MobileBottomNav } from "./MobileBottomNav";
import { InactivityGuard } from "@/src/components/security/InactivityGuard";
import { useRole } from "@/src/context/RoleContext";
import { cn } from "@/src/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { role } = useRole();
  const showPatientBottomNav = role === "patient" || role === "guardian";

  return (
    <div className="min-h-screen flex flex-col bg-[#EAF6EF] text-[#0F3D2E]">
      <Header />
      <InactivityGuard />
      <main
        className={cn(
          "flex-1",
          showPatientBottomNav && "pb-20 md:pb-0"
        )}
      >
        {children}
      </main>
      <div className={cn(showPatientBottomNav && "pb-16 md:pb-0")}>
        <Footer />
      </div>
      {showPatientBottomNav && <MobileBottomNav />}
    </div>
  );
}
