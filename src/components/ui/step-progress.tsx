import { cn } from "@/src/lib/utils";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { formatStepLabel } from "@/src/i18n/translations";

interface StepProgressProps {
  currentStep: number;
  totalSteps: number;
  className?: string;
}

export function StepProgress({
  currentStep,
  totalSteps,
  className,
}: StepProgressProps) {
  const { t } = useTranslation();
  const safeTotal = Math.max(1, totalSteps);
  const safeCurrent = Math.min(Math.max(1, currentStep), safeTotal);
  const percentage = Math.round((safeCurrent / safeTotal) * 100);

  return (
    <div className={cn("w-full min-w-0 space-y-2.5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[1rem] font-bold text-[#0B2E22]">
        <span>{formatStepLabel(t.common.stepOf, safeCurrent, safeTotal)}</span>
        <span className="tabular-nums text-[#1B4838]">{percentage}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={safeCurrent}
        aria-valuemin={1}
        aria-valuemax={safeTotal}
        aria-label={formatStepLabel(t.common.stepOf, safeCurrent, safeTotal)}
        className="h-3.5 w-full overflow-hidden rounded-full border border-[#76B292] bg-[#D5EDE0]"
      >
        <div
          className="h-full rounded-full bg-[#17724B] transition-all duration-200"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
