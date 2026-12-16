import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const controlClasses = cn(
  "focus-ring w-full rounded-md border border-line-strong bg-surface text-ink placeholder:text-ink-muted",
  "transition-colors disabled:cursor-not-allowed disabled:opacity-60",
  "aria-invalid:border-danger",
);

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("text-ink block text-sm font-medium", className)} {...props} />;
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(controlClasses, "h-10 px-3", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(controlClasses, "min-h-24 px-3 py-2 leading-relaxed", className)}
      {...props}
    />
  );
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(controlClasses, "h-10 px-3 pr-8", className)} {...props} />;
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
    <p className={cn("text-danger text-sm font-medium", className)} {...props}>
      {message}
    </p>
  );
}
