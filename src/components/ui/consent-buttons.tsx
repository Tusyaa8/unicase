import { Check, X } from "lucide-react";
import { Button } from "./button";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { cn } from "@/src/lib/utils";

interface ConsentButtonsProps {
  onAllow: () => void;
  onDeny: () => void;
  selected?: "allow" | "deny" | null;
  disabled?: boolean;
  className?: string;
}

export function ConsentButtons({
  onAllow,
  onDeny,
  selected = null,
  disabled = false,
  className,
}: ConsentButtonsProps) {
  const { t } = useTranslation();

  return (
    <div className={cn("grid grid-cols-1 sm:grid-cols-2 gap-3.5", className)}>
      <Button
        type="button"
        size="lg"
        variant="default"
        disabled={disabled}
        onClick={onAllow}
        aria-pressed={selected === "allow"}
        className={cn(
          "w-full",
          selected === "allow" && "ring-3 ring-[#0F3D2E] ring-offset-2"
        )}
      >
        <Check aria-hidden="true" />
        <span>{t.common.yesAllow}</span>
      </Button>
      <Button
        type="button"
        size="lg"
        variant="outline"
        disabled={disabled}
        onClick={onDeny}
        aria-pressed={selected === "deny"}
        className={cn(
          "w-full",
          selected === "deny" && "bg-[#CFEBDD] border-[#1F8A5B]"
        )}
      >
        <X aria-hidden="true" />
        <span>{t.common.noDontAllow}</span>
      </Button>
    </div>
  );
}
