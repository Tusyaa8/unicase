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
        "flex items-start gap-3.5 rounded-xl border border-[#C23B22]/35 bg-[#FDF1EE] px-4 py-3.5 text-[#0F3D2E]",
        className
      )}
    >
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#C23B22] text-white">
        <AlertTriangle className="size-5" aria-hidden="true" />
      </span>
      <div className="space-y-0.5">
        <p className="text-sm font-bold text-[#C23B22]">
          {t.common.allergyWarningLabel}
        </p>
        <p className="text-base font-medium text-[#0F3D2E]">{message}</p>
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
        "flex items-start gap-3.5 rounded-xl border border-[#F59E0B]/45 bg-[#FEF3C7] px-4 py-3.5 text-[#0F3D2E]",
        className
      )}
    >
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#B45309] text-white">
        <Clock className="size-5" aria-hidden="true" />
      </span>
      <div className="space-y-0.5">
        <p className="text-sm font-bold text-[#78350F]">
          {t.common.waitingStatusLabel}
        </p>
        <p className="text-base font-medium text-[#0F3D2E]">{message}</p>
      </div>
    </div>
  );
}
