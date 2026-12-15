import * as React from "react";
import { cn } from "@/src/lib/utils";

const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn(
      "block text-[1rem] font-medium text-[#0B2E22] leading-snug mb-2 break-words",
      className
    )}
    {...props}
  />
));
Label.displayName = "Label";

export { Label };
