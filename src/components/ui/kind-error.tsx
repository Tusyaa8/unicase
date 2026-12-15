import React from "react";
import { Info } from "lucide-react";
import { cn } from "@/src/lib/utils";

interface KindErrorProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function KindError({
  title,
  description,
  action,
  className,
}: KindErrorProps) {
  return (
    <div
      role="alert"
      className={cn(
        "min-w-0 rounded-2xl border-2 border-[#B5301B] bg-white p-5 sm:p-6 text-[#0B2E22] shadow-xs break-words",
        className
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-4 min-w-0">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#FDECE9] text-[#B5301B]">
          <Info className="size-6" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <h3 className="text-[1.15rem] font-bold text-[#0B2E22]">{title}</h3>
          <p className="text-[1rem] text-[#0B2E22] leading-relaxed">
            {description}
          </p>
          {action && <div className="pt-2">{action}</div>}
        </div>
      </div>
    </div>
  );
}
