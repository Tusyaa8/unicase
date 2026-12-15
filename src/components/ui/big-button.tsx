import * as React from "react";
import { Button, type ButtonProps } from "./button";
import { cn } from "@/src/lib/utils";

export interface BigButtonProps extends ButtonProps {
  fullWidthMobile?: boolean;
}

export const BigButton = React.forwardRef<HTMLButtonElement, BigButtonProps>(
  ({ className, fullWidthMobile = true, variant = "default", size = "lg", ...props }, ref) => {
    return (
      <Button
        ref={ref}
        variant={variant}
        size={size}
        className={cn(
          "min-h-[56px] text-[1rem] font-medium",
          fullWidthMobile && "w-full sm:w-auto",
          className
        )}
        {...props}
      />
    );
  }
);
BigButton.displayName = "BigButton";
