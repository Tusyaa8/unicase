import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import type { UserRole as DbUserRole } from "@/src/types/database";

export type UserRole = "guest" | DbUserRole;

interface RoleContextValue {
  role: UserRole;
  setRole: (role: UserRole) => void;
}

const RoleContext = createContext<RoleContextValue | undefined>(undefined);

export function getHomePathForRole(role: UserRole | null | undefined): string {
  switch (role) {
    case "patient":
    case "guardian":
      return "/app";
    case "doctor":
      return "/doctor";
    case "nurse":
      return "/nurse";
    case "hospital_admin":
      return "/hospital";
    case "super_admin":
      return "/admin/doctors";
    default:
      return "/";
  }
}

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const { user, profile } = useAuth();
  const [role, setRole] = useState<UserRole>(() =>
    user ? (profile?.role ?? "patient") : "guest"
  );

  useEffect(() => {
    if (!user) {
      setRole("guest");
      return;
    }
    setRole(profile?.role ?? "patient");
  }, [user, profile?.role]);

  return (
    <RoleContext.Provider value={{ role, setRole }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole(): RoleContextValue {
  const ctx = useContext(RoleContext);
  if (!ctx) {
    throw new Error("useRole must be used within a RoleProvider");
  }
  return ctx;
}
