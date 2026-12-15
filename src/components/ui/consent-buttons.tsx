import { Check, X } from "lucide-react";
import { BigButton } from "./big-button";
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
    <div className={cn("grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-w-0", className)}>
      <BigButton
        type="button"
        variant="default"
        disabled={disabled}
        onClick={onAllow}
        aria-pressed={selected === "allow"}
        className={cn(
          "w-full",
          selected === "allow" && "ring-3 ring-[#0B2E22] ring-offset-2"
        )}
      >
        <Check aria-hidden="true" />
        <span>{t.common.yesAllow}</span>
      </BigButton>
      <BigButton
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={onDeny}
        aria-pressed={selected === "deny"}
        className={cn(
          "w-full",
          selected === "deny" && "bg-[#D5EDE0] border-[#17724B]"
        )}
      >
        <X aria-hidden="true" />
        <span>{t.common.noDontAllow}</span>
      </BigButton>
    </div>
  );
}
