import * as React from "react";
import { cn } from "@/src/lib/utils";

export interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  maxWidth?: "default" | "narrow";
}

export function PageContainer({
  children,
  className,
  maxWidth = "default",
  ...props
}: PageContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full min-w-0 px-4 sm:px-6 py-6 sm:py-10 space-y-6",
        maxWidth === "narrow" ? "max-w-2xl" : "max-w-[960px]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
