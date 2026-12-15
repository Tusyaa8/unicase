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
    <Card className={cn("text-center min-w-0", className)}>
      <CardContent className="flex flex-col items-center py-8 px-5 sm:px-8 min-w-0">
        <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-[#D5EDE0] text-[#0B2E22]">
          {icon}
        </div>
        <h2 className="text-[1.3rem] font-bold text-[#0B2E22] mb-3 break-words">
          {title}
        </h2>
        <p className="max-w-lg text-[1rem] text-[#1B4838] leading-relaxed mb-7 break-words">
          {description}
        </p>
        {(action || secondaryAction) && (
          <div className="flex w-full sm:w-auto flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3.5">
            {action}
            {secondaryAction}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
