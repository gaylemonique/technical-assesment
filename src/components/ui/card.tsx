import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"section">) {
  // A white surface lifted off the off-white page by a soft shadow. The transparent
  // border is what forced-colors mode draws once it drops the shadow.
  return (
    <section
      className={cn(
        "bg-surface rounded-lg border border-transparent p-4 shadow-[var(--shadow-soft)] sm:p-6",
        className,
      )}
      {...props}
    />
  );
}

/** Section title inside a card: the second level after the page title. */
export function CardTitle({ className, ...props }: ComponentProps<"h2">) {
  return <h2 className={cn("text-ink text-section font-semibold", className)} {...props} />;
}
