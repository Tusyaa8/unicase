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
        "rounded-2xl border border-[#B8DEC9] bg-white p-6 text-[#0F3D2E] shadow-xs",
        className
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#CFEBDD] text-[#0F3D2E]">
          <Info className="size-6" aria-hidden="true" />
        </div>
        <div className="flex-1 space-y-2">
          <h3 className="text-lg font-bold text-[#0F3D2E]">{title}</h3>
          <p className="text-base text-[#2A5C4A] leading-relaxed">
            {description}
          </p>
          {action && <div className="pt-2">{action}</div>}
        </div>
      </div>
    </div>
  );
}
