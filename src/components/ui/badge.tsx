import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "accent" | "warning" | "danger";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-ink-muted",
  accent: "bg-accent-soft text-accent",
  // Highlighter: reserved for what needs the VA's attention.
  warning: "bg-mark text-mark-ink",
  danger: "bg-error-soft text-error",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "text-caption inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 font-semibold",
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
