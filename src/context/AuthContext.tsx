import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/src/lib/supabase";
import type { ProfileRow } from "@/src/types/database";

interface AuthContextValue {
  isConfigured: boolean;
  session: Session | null;
  user: User | null;
  profile: ProfileRow | null;
  /** True while the initial session check is still running. */
  loading: boolean;
  /** True while fetching the signed-in user's row from public.profiles. */
  profileLoading: boolean;
  /** Non-null when the profiles lookup failed or returned no row for a signed-in user. */
  profileError: string | null;
  refreshProfile: (userIdOverride?: string) => Promise<ProfileRow | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [profileLoading, setProfileLoading] = useState<boolean>(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const activeUserIdRef = useRef<string | null>(null);
  const loadedUserIdRef = useRef<string | null>(null);

  const clearAuthState = useCallback(() => {
    requestIdRef.current += 1;
    activeUserIdRef.current = null;
    loadedUserIdRef.current = null;
    setSession(null);
    setProfile(null);
    setProfileError(null);
    setProfileLoading(false);
  }, []);

  const loadProfile = useCallback(async (userId: string) => {
    if (!supabase) return null;
    const reqId = ++requestIdRef.current;

    if (activeUserIdRef.current !== userId) {
      setProfile(null);
      loadedUserIdRef.current = null;
    }
    activeUserIdRef.current = userId;
    setProfileLoading(true);
    setProfileError(null);

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (requestIdRef.current !== reqId) {
        return null;
      }

      if (error) {
        setProfile(null);
        loadedUserIdRef.current = null;
        setProfileError(error.message || "profile_load_failed");
        return null;
      }

      const row = (data as ProfileRow | null) ?? null;
      if (!row) {
        setProfile(null);
        loadedUserIdRef.current = null;
        setProfileError("profile_not_found");
        return null;
      }

      setProfile(row);
      setProfileError(null);
      loadedUserIdRef.current = userId;
      return row;
    } catch (err) {
      if (requestIdRef.current !== reqId) {
        return null;
      }
      setProfile(null);
      loadedUserIdRef.current = null;
      setProfileError(
        err instanceof Error ? err.message : "profile_load_failed"
      );
      return null;
    } finally {
      if (requestIdRef.current === reqId) {
        setProfileLoading(false);
      }
    }
  }, []);

  const refreshProfile = useCallback(
    async (userIdOverride?: string) => {
      const targetUserId = userIdOverride ?? activeUserIdRef.current ?? session?.user?.id;
      if (!targetUserId) {
        setProfile(null);
        setProfileError(null);
        setProfileLoading(false);
        return null;
      }
      return loadProfile(targetUserId);
    },
    [session?.user?.id, loadProfile]
  );

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      setProfileLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        const currentSession = data.session ?? null;
        setSession(currentSession);
        if (currentSession?.user?.id) {
          await loadProfile(currentSession.user.id);
        } else {
          clearAuthState();
        }
        if (mounted) setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        clearAuthState();
        setLoading(false);
      });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (!mounted) return;

        if (!nextSession?.user?.id) {
          clearAuthState();
          setLoading(false);
          return;
        }

        const nextUserId = nextSession.user.id;
        const sameUser = activeUserIdRef.current === nextUserId;
        setSession(nextSession);

        // Avoid flickering back to loading on routine token refreshes (including MFA refreshSession)
        // or redundant SIGNED_IN events emitted on tab refocus for the same loaded user.
        if (
          (event === "TOKEN_REFRESHED" || event === "SIGNED_IN") &&
          sameUser &&
          loadedUserIdRef.current === nextUserId
        ) {
          return;
        }

        if (!sameUser) {
          setProfile(null);
          loadedUserIdRef.current = null;
          setProfileError(null);
          setProfileLoading(true);
        }

        if (event === "SIGNED_IN" || event === "USER_UPDATED" || !sameUser) {
          void loadProfile(nextUserId);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadProfile, clearAuthState]);

  const signOut = useCallback(async () => {
    try {
      if (supabase) {
        await supabase.auth.signOut();
      }
    } finally {
      clearAuthState();
      setLoading(false);
    }
  }, [clearAuthState]);

  return (
    <AuthContext.Provider
      value={{
        isConfigured: isSupabaseConfigured,
        session,
        user: session?.user ?? null,
        profile,
        loading,
        profileLoading,
        profileError,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
