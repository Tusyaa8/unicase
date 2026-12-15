import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./card";
import { cn } from "@/src/lib/utils";

export interface InfoCardProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  headerAction?: React.ReactNode;
  highlighted?: boolean;
  className?: string;
  contentClassName?: string;
  children: React.ReactNode;
}

export function InfoCard({
  title,
  description,
  icon,
  headerAction,
  highlighted = false,
  className,
  contentClassName,
  children,
}: InfoCardProps) {
  return (
    <Card
      className={cn(
        highlighted && "border-2 border-[#17724B]",
        className
      )}
    >
      {(title || description || headerAction) && (
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3 min-w-0">
            <div className="min-w-0 flex-1 space-y-1">
              {title && (
                <CardTitle className="flex items-center gap-2.5 flex-wrap">
                  {icon}
                  <span className="min-w-0 break-words">{title}</span>
                </CardTitle>
              )}
              {description && <CardDescription>{description}</CardDescription>}
            </div>
            {headerAction && <div className="shrink-0 max-w-full">{headerAction}</div>}
          </div>
        </CardHeader>
      )}
      <CardContent className={cn(contentClassName)}>{children}</CardContent>
    </Card>
  );
}
