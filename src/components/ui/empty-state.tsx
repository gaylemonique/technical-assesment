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
        "border-line-strong flex flex-col items-start gap-3 rounded-lg border border-dashed p-6 sm:p-8",
        className,
      )}
    >
      <Icon aria-hidden className="text-ink-muted size-6" strokeWidth={1.5} />
      <div className="space-y-1">
        <h2 className="font-display text-ink text-figure">{title}</h2>
        <p className="text-ink-muted max-w-prose">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
