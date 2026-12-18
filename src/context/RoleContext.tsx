import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import type { UserRole as DbUserRole } from "@/src/types/database";

export type UserRole = "guest" | DbUserRole;

interface RoleContextValue {
  /** "guest" when signed out; DbUserRole only once profiles row is loaded; null while loading or on error. */
  role: UserRole | null;
  setRole: (role: UserRole | null) => void;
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
    case "super_admin":
      return "/admin";
    default:
      return "/";
  }
}

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, profileLoading, profileError } = useAuth();
  const [role, setRole] = useState<UserRole | null>(() => {
    if (!user) return "guest";
    return profile?.role ?? null;
  });

  useEffect(() => {
    if (loading) {
      setRole(null);
      return;
    }
    if (!user) {
      setRole("guest");
      return;
    }
    if (profileLoading || profileError || !profile?.role) {
      setRole(null);
      return;
    }
    setRole(profile.role);
  }, [loading, user, profileLoading, profileError, profile?.role]);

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
