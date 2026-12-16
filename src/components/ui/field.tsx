import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const controlClasses = cn(
  "w-full rounded-md border border-line-input bg-surface text-ink placeholder:text-ink-muted",
  "transition-[border-color,box-shadow] duration-200 ease-[var(--ease-soft)] hover:border-ink-muted",
  // Focus is black, so a focused field never reads as an error (red border).
  "outline-none focus-visible:border-ink focus-visible:shadow-[0_0_0_3px_oklch(0_0_0/0.08)]",
  "disabled:cursor-not-allowed disabled:opacity-60",
  "aria-invalid:border-danger aria-invalid:focus-visible:shadow-[0_0_0_3px_var(--danger-soft)]",
);

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("text-ink block text-sm font-medium", className)} {...props} />;
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(controlClasses, "h-11 px-3.5 sm:h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(controlClasses, "min-h-24 px-3.5 py-3 leading-relaxed", className)}
      {...props}
    />
  );
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn(controlClasses, "h-11 px-3.5 pr-8 sm:h-10", className)} {...props} />
  );
}

/** Helper text under a field. Give it an id and point the control's aria-describedby at it. */
export function FieldHint({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("text-ink-muted text-sm", className)} {...props} />;
}

/** Renders nothing without a message, so it can sit permanently under a field. */
export function FieldError({
  className,
  message,
  ...props
}: Omit<ComponentProps<"p">, "children"> & { message?: string | null }) {
  if (!message) return null;
  return (
    <p className={cn("fade-in text-danger text-sm font-medium", className)} {...props}>
      {message}
    </p>
  );
}
