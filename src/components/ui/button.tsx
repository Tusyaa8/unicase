import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/src/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-xl text-base font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1F8A5B] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none min-h-[48px] px-6 py-3 [&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[#1F8A5B] text-white hover:bg-[#187049] active:bg-[#145E3D]",
        secondary:
          "bg-[#CFEBDD] text-[#0F3D2E] hover:bg-[#BBE2CE] active:bg-[#AAD7C0]",
        outline:
          "border border-[#B8DEC9] bg-white text-[#0F3D2E] hover:bg-[#EAF6EF] active:bg-[#DCEFE5]",
        coral:
          "bg-[#C23B22] text-white hover:bg-[#A6311C] active:bg-[#8E2917]",
        ghost:
          "text-[#0F3D2E] hover:bg-[#CFEBDD] hover:text-[#0F3D2E]",
        link:
          "text-[#1F8A5B] underline-offset-4 hover:underline min-h-[48px] px-2",
      },
      size: {
        default: "min-h-[48px] px-6 py-3",
        lg: "min-h-[56px] px-7 py-3.5 text-lg",
        sm: "min-h-[48px] px-4 py-2.5 text-base",
        icon: "min-h-[48px] min-w-[48px] p-3",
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
