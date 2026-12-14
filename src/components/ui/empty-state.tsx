import React from "react";
import { Card, CardContent } from "./card";
import { cn } from "@/src/lib/utils";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  className,
}: EmptyStateProps) {
  return (
    <Card className={cn("text-center", className)}>
      <CardContent className="flex flex-col items-center py-10 px-6 sm:px-10">
        <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-[#CFEBDD] text-[#0F3D2E]">
          {icon}
        </div>
        <h2 className="text-2xl font-bold text-[#0F3D2E] mb-3">{title}</h2>
        <p className="max-w-lg text-base text-[#2A5C4A] leading-relaxed mb-7">
          {description}
        </p>
        {(action || secondaryAction) && (
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            {action}
            {secondaryAction}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
