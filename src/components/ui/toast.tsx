import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { cn } from "@/src/lib/utils";

export type ToastVariant = "success" | "info" | "error";

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant, durationMs?: number) => void;
  dismissToast: (id: string) => void;
}

const MIN_TOAST_DURATION_MS = 8500;

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = "success", durationMs = MIN_TOAST_DURATION_MS) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const safeDuration = Math.max(MIN_TOAST_DURATION_MS, durationMs);

      setToasts((prev) => [...prev.slice(-2), { id, message, variant }]);

      const timer = window.setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, safeDuration);
      timersRef.current.set(id, timer);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="no-print fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:max-w-lg z-50 flex flex-col gap-3 pointer-events-none"
        >
          {toasts.map((toast) => {
            const isError = toast.variant === "error";
            const isInfo = toast.variant === "info";
            return (
              <div
                key={toast.id}
                role={isError ? "alert" : "status"}
                className={cn(
                  "pointer-events-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border-2 bg-white p-4 shadow-lg text-[#0B2E22] min-w-0",
                  isError
                    ? "border-[#B5301B]"
                    : isInfo
                    ? "border-[#5C9D7B]"
                    : "border-[#17724B]"
                )}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  {isError ? (
                    <AlertTriangle
                      className="size-6 shrink-0 text-[#B5301B] mt-0.5"
                      aria-hidden="true"
                    />
                  ) : isInfo ? (
                    <Info
                      className="size-6 shrink-0 text-[#17724B] mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCircle2
                      className="size-6 shrink-0 text-[#17724B] mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <p className="text-[1rem] font-semibold leading-snug break-words min-w-0">
                    {toast.message}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-2 text-[0.95rem] font-bold text-[#0B2E22] hover:bg-[#E3F2EA] cursor-pointer"
                >
                  <X className="size-5 shrink-0" aria-hidden="true" />
                  <span>{t.common.close}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
