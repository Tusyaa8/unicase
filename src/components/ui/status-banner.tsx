import { AlertTriangle, Clock } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { useTranslation } from "@/src/i18n/LanguageContext";

interface StatusBannerProps {
  message: string;
  className?: string;
}

export function AllergyWarning({ message, className }: StatusBannerProps) {
  const { t } = useTranslation();

  return (
    <div
      role="alert"
      className={cn(
        "min-w-0 flex items-start gap-3.5 rounded-xl border-2 border-[#B5301B] bg-[#FDF1EE] px-4 py-4 text-[#0B2E22] break-words",
        className
      )}
    >
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#B5301B] text-white">
        <AlertTriangle className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-[0.95rem] font-bold text-[#942514]">
          {t.common.allergyWarningLabel}
        </p>
        <p className="text-[1rem] font-semibold text-[#0B2E22]">{message}</p>
      </div>
    </div>
  );
}

export function WaitingStatus({ message, className }: StatusBannerProps) {
  const { t } = useTranslation();

  return (
    <div
      role="status"
      className={cn(
        "min-w-0 flex items-start gap-3.5 rounded-xl border-2 border-[#B45309] bg-[#FEF3C7] px-4 py-4 text-[#0B2E22] break-words",
        className
      )}
    >
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#92400E] text-white">
        <Clock className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-[0.95rem] font-bold text-[#78350F]">
          {t.common.waitingStatusLabel}
        </p>
        <p className="text-[1rem] font-semibold text-[#0B2E22]">{message}</p>
      </div>
    </div>
  );
}
