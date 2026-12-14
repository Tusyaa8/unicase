import * as React from "react";
import { cn } from "@/src/lib/utils";

const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn(
      "block text-base font-semibold text-[#0F3D2E] leading-snug mb-2",
      className
    )}
    {...props}
  />
));
Label.displayName = "Label";

export { Label };
