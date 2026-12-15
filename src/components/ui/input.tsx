import * as React from "react";
import { cn } from "@/src/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex min-h-[56px] w-full min-w-0 max-w-full rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] placeholder:text-[#1B4838]/75 transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22] focus-visible:border-[#17724B] disabled:cursor-not-allowed disabled:bg-[#E3F2EA] disabled:opacity-75",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
