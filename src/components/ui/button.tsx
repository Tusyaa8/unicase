import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/src/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2.5 rounded-xl text-[1rem] font-medium leading-snug text-center whitespace-normal break-words transition-colors duration-150 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none min-h-[56px] px-5 py-3 max-w-full min-w-0 [&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "border-2 border-[#17724B] bg-[#17724B] text-white hover:bg-[#11593A] active:bg-[#0D462E]",
        secondary:
          "border-2 border-[#17724B] bg-white text-[#0B2E22] hover:bg-[#E3F2EA] active:bg-[#D5EDE0]",
        outline:
          "border-2 border-[#5C9D7B] bg-white text-[#0B2E22] hover:bg-[#E3F2EA] active:bg-[#D5EDE0]",
        coral:
          "border-2 border-[#B5301B] bg-[#B5301B] text-white hover:bg-[#942514] active:bg-[#7A1E10]",
        ghost:
          "border-2 border-transparent text-[#0B2E22] hover:bg-[#E3F2EA]",
        link:
          "border-2 border-transparent text-[#17724B] underline-offset-4 hover:underline min-h-[56px] px-2",
      },
      size: {
        default: "min-h-[56px] px-5 py-3",
        lg: "min-h-[56px] px-6 py-3.5 text-[1rem]",
        sm: "min-h-[56px] px-4 py-2.5 text-[0.95rem]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
