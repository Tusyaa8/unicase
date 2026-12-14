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
    <div className={cn("w-full space-y-2.5", className)}>
      <div className="flex items-center justify-between text-base font-semibold text-[#0F3D2E]">
        <span>{formatStepLabel(t.common.stepOf, safeCurrent, safeTotal)}</span>
        <span className="tabular-nums text-[#2A5C4A]">{percentage}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={safeCurrent}
        aria-valuemin={1}
        aria-valuemax={safeTotal}
        aria-label={formatStepLabel(t.common.stepOf, safeCurrent, safeTotal)}
        className="h-3 w-full overflow-hidden rounded-full bg-[#CFEBDD]"
      >
        <div
          className="h-full rounded-full bg-[#1F8A5B] transition-all duration-200"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
