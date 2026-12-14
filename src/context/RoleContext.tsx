import React, { createContext, useContext, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";
import type { UserRole as DbUserRole } from "@/src/types/database";

export type UserRole = "guest" | DbUserRole;

interface RoleContextValue {
  role: UserRole;
  setRole: (role: UserRole) => void;
}

const RoleContext = createContext<RoleContextValue | undefined>(undefined);

function deriveRoleFromPath(pathname: string): UserRole {
  if (pathname.startsWith("/app")) return "patient";
  if (pathname.startsWith("/doctor") || pathname.startsWith("/scan")) {
    return "doctor";
  }
  if (pathname.startsWith("/nurse")) return "nurse";
  if (pathname.startsWith("/admin")) return "hospital_admin";
  return "guest";
}

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { profile } = useAuth();
  const [role, setRole] = useState<UserRole>(() => deriveRoleFromPath(pathname));

  useEffect(() => {
    if (profile?.role) {
      setRole(profile.role);
    } else {
      setRole(deriveRoleFromPath(pathname));
    }
  }, [pathname, profile?.role]);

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
