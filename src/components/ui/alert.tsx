import { CircleAlert, CircleCheck, Info } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type AlertTone = "error" | "info" | "success";

const tones: Record<AlertTone, { icon: typeof Info; classes: string }> = {
  error: { icon: CircleAlert, classes: "border-error/40 bg-error-soft text-ink" },
  info: { icon: Info, classes: "border-line-strong bg-surface text-ink" },
  // Success is calm: a neutral panel, set apart from errors by its icon and wording.
  success: { icon: CircleCheck, classes: "border-accent/40 bg-accent-soft text-ink" },
};

type AlertProps = {
  tone?: AlertTone;
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
};

/** Inline status message. Errors use role="alert" so they're announced when they appear. */
export function Alert({ tone = "info", title, children, action, className }: AlertProps) {
  const { icon: Icon, classes } = tones[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("fade-in flex gap-3 rounded-md border px-4 py-3 text-sm", classes, className)}
    >
      <Icon
        aria-hidden
        className={cn(
          "mt-0.5 size-4 shrink-0",
          tone === "error" ? "text-error" : tone === "success" ? "text-accent" : "text-ink",
        )}
      />
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className="text-ink-muted">{children}</div>}
        {action && <div className="pt-1">{action}</div>}
      </div>
    </div>
  );
}
