import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Clock, LogOut, ShieldCheck } from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";

const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes
const WARNING_SECONDS = 60;
const WARNING_AT_MS = IDLE_TIMEOUT_MS - WARNING_SECONDS * 1000;

export function InactivityGuard() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [showWarning, setShowWarning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(WARNING_SECONDS);

  const warningTimeoutRef = useRef<number | null>(null);
  const signOutTimeoutRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const showWarningRef = useRef(false);

  const clearAllTimers = useCallback(() => {
    if (warningTimeoutRef.current !== null) {
      window.clearTimeout(warningTimeoutRef.current);
      warningTimeoutRef.current = null;
    }
    if (signOutTimeoutRef.current !== null) {
      window.clearTimeout(signOutTimeoutRef.current);
      signOutTimeoutRef.current = null;
    }
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  }, []);

  const performAutoSignOut = useCallback(async () => {
    clearAllTimers();
    showWarningRef.current = false;
    setShowWarning(false);

    if (supabase && user) {
      try {
        await supabase.from("audit_logs").insert({
          user_id: user.id,
          action: "auto_signout_inactivity",
          details: { timeout_minutes: 15 },
        });
      } catch {
        // Best-effort audit logging before signOut
      }
    }

    await signOut();
    navigate("/login");
  }, [clearAllTimers, user, signOut, navigate]);

  const resetInactivityTimer = useCallback(() => {
    if (!user) return;
    clearAllTimers();
    showWarningRef.current = false;
    setShowWarning(false);
    setSecondsLeft(WARNING_SECONDS);

    warningTimeoutRef.current = window.setTimeout(() => {
      showWarningRef.current = true;
      setShowWarning(true);
      setSecondsLeft(WARNING_SECONDS);

      countdownIntervalRef.current = window.setInterval(() => {
        setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
      }, 1000);
    }, WARNING_AT_MS);

    signOutTimeoutRef.current = window.setTimeout(() => {
      void performAutoSignOut();
    }, IDLE_TIMEOUT_MS);
  }, [user, clearAllTimers, performAutoSignOut]);

  useEffect(() => {
    if (!user) {
      clearAllTimers();
      showWarningRef.current = false;
      setShowWarning(false);
      return;
    }

    resetInactivityTimer();

    const handleActivity = () => {
      if (!showWarningRef.current) {
        resetInactivityTimer();
      }
    };

    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "mousemove",
      "scroll",
      "touchstart",
    ];
    for (const ev of events) {
      window.addEventListener(ev, handleActivity, { passive: true });
    }

    return () => {
      clearAllTimers();
      for (const ev of events) {
        window.removeEventListener(ev, handleActivity);
      }
    };
  }, [user, resetInactivityTimer, clearAllTimers]);

  if (!user || !showWarning) {
    return null;
  }

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="inactivity-warning-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E22]/75 p-4"
    >
      <div className="w-full max-w-md min-w-0 rounded-2xl border-2 border-[#17724B] bg-white p-6 sm:p-8 shadow-xl space-y-5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#FDF3E3] border-2 border-[#E7B673]">
            <Clock className="size-6 text-[#7A4405]" aria-hidden="true" />
          </div>
          <h2
            id="inactivity-warning-title"
            className="text-[1.35rem] font-bold text-[#0B2E22] break-words min-w-0"
          >
            {t.inactivity.title}
          </h2>
        </div>

        <p className="text-[1rem] text-[#0B2E22] leading-relaxed tabular-nums break-words">
          {t.inactivity.body.replace("{seconds}", String(secondsLeft))}
        </p>

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <BigButton
            type="button"
            className="sm:flex-1"
            onClick={resetInactivityTimer}
          >
            <ShieldCheck aria-hidden="true" />
            <span>{t.inactivity.staySignedIn}</span>
          </BigButton>
          <BigButton
            type="button"
            variant="outline"
            className="sm:flex-1"
            onClick={() => void performAutoSignOut()}
          >
            <LogOut aria-hidden="true" />
            <span>{t.inactivity.signOutNow}</span>
          </BigButton>
        </div>
      </div>
    </div>
  );
}
