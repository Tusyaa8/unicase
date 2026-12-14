import * as React from "react";
import { cn } from "@/src/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E] placeholder:text-[#2A5C4A]/70 transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1F8A5B] focus-visible:border-[#1F8A5B] disabled:cursor-not-allowed disabled:bg-[#EAF6EF] disabled:opacity-70",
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
