import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "bg-surface flex flex-col items-start gap-3 rounded-lg border border-transparent p-6 shadow-[var(--shadow-soft)]",
        className,
      )}
    >
      <span className="bg-surface-muted text-ink-muted flex size-10 items-center justify-center rounded-full">
        <Icon aria-hidden className="size-5" strokeWidth={1.5} />
      </span>
      <div className="space-y-1">
        <h2 className="text-ink text-section font-semibold">{title}</h2>
        <p className="text-ink-muted max-w-prose">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
