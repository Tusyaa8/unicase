import * as React from "react";
import { Label } from "./label";
import { cn } from "@/src/lib/utils";

export interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  optionalText?: string;
  hint?: string;
  error?: string | null;
  className?: string;
  children: React.ReactNode;
}

export function FormField({
  id,
  label,
  required = false,
  optionalText,
  hint,
  error,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn("min-w-0 w-full space-y-2", className)}>
      <Label htmlFor={id}>
        <span>{label}</span>
        {required && (
          <span className="ml-1 text-[#B5301B]" aria-hidden="true">
            *
          </span>
        )}
        {!required && optionalText && (
          <span className="ml-2 text-[0.85rem] font-normal text-[#1B4838]">
            ({optionalText})
          </span>
        )}
      </Label>
      <div className="min-w-0 w-full">{children}</div>
      {hint && !error && (
        <p className="text-[0.9rem] text-[#1B4838] leading-relaxed">{hint}</p>
      )}
      {error && (
        <p
          role="alert"
          className="text-[0.95rem] font-semibold text-[#B5301B] leading-snug"
        >
          {error}
        </p>
      )}
    </div>
  );
}
