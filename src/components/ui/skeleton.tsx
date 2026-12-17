import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      // A soft highlight sweeping across, rather than the whole block blinking.
      className={cn(
        "animate-shimmer rounded-md bg-[linear-gradient(90deg,var(--surface-muted)_25%,var(--surface)_50%,var(--surface-muted)_75%)] bg-[length:200%_100%]",
        className,
      )}
      {...props}
    />
  );
}

/** Wraps skeletons so assistive tech hears one "Loading" instead of silence. */
export function LoadingRegion({
  label = "Loading",
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" aria-label={label} className={className}>
      {children}
    </div>
  );
}
