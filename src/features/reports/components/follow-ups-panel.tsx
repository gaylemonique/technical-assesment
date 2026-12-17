"use client";

import { CircleAlert, CircleCheck, CircleDashed, Plus } from "lucide-react";
import { useId } from "react";

import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { countFollowUps, listHas, sortFollowUps } from "../follow-ups";
import type { FollowUp, FollowUpStatus, ReportKind } from "../schemas";

const STATUS: Record<
  FollowUpStatus,
  { label: string; tone: BadgeTone; icon: typeof CircleCheck; iconClass: string }
> = {
  done: { label: "Done", tone: "accent", icon: CircleCheck, iconClass: "text-accent" },
  in_progress: {
    label: "In progress",
    tone: "neutral",
    icon: CircleDashed,
    iconClass: "text-ink-muted",
  },
  not_mentioned: {
    label: "Not in your notes",
    tone: "warning",
    icon: CircleAlert,
    iconClass: "text-warning",
  },
};

type FollowUpsPanelProps = {
  followUps: FollowUp[];
  kind: ReportKind;
  clientName: string;
  /** Current next-week (or tomorrow) items, to hide "Add" for items already carried over. */
  nextWeek: string[];
  onAddToNextWeek: (item: string) => void;
  /** False when the list is full. */
  canAdd: boolean;
  className?: string;
};

/**
 * Private check of last week's commitments against this week's notes. It sits
 * outside the preview so it can never end up in what the client receives.
 */
export function FollowUpsPanel({
  followUps,
  kind,
  clientName,
  nextWeek,
  onAddToNextWeek,
  canAdd,
  className,
}: FollowUpsPanelProps) {
  const headingId = useId();
  if (followUps.length === 0) return null;

  const daily = kind === "daily";
  const notes = daily ? "today's notes" : "this week's notes";
  const next = daily ? "tomorrow" : "next week";
  const counts = countFollowUps(followUps);
  const headline =
    counts.not_mentioned === 0
      ? `All ${counts.total} accounted for`
      : `${counts.not_mentioned} of ${counts.total} not in ${notes}`;

  return (
    // Full width above the report, and the one lifted surface there: the count
    // is the headline, each promise is a row, and the fix is one button away.
    <section
      aria-labelledby={headingId}
      className={cn(
        "bg-surface grid rounded-lg border border-transparent shadow-[var(--shadow-float)] lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]",
        className,
      )}
    >
      <div className="border-line border-b p-4 sm:p-6 lg:border-r lg:border-b-0">
        <h2 id={headingId} className="text-ink-muted text-sm font-medium">
          {daily ? "Commitments from your last update" : "Last week's commitments"}
        </h2>
        <p className="text-ink mt-1.5 text-[1.375rem] leading-[1.25] font-semibold tracking-[-0.018em] text-balance">
          {headline}
        </p>
        <p className="text-ink-muted mt-3 text-sm">
          What you told {clientName} to expect, checked against {notes}. Only you see this.
        </p>
      </div>

      {/* A long list scrolls inside the panel, so the report below stays in reach.
          Focusable, so the keyboard can scroll it even when every row is done. */}
      <ul
        tabIndex={0}
        aria-labelledby={headingId}
        className="focus-ring divide-line max-h-[22rem] divide-y overflow-y-auto overscroll-contain rounded-lg px-4 py-1 sm:px-6"
      >
        {sortFollowUps(followUps).map((followUp) => {
          const status = STATUS[followUp.status];
          const Icon = status.icon;
          const carried = listHas(nextWeek, followUp.item);
          return (
            <li
              key={`${followUp.status}-${followUp.item}`}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:gap-4"
            >
              <div className="flex min-w-0 flex-1 gap-2.5">
                <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", status.iconClass)} />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-ink font-medium break-words">{followUp.item}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={status.tone}>{status.label}</Badge>
                    {followUp.evidence && (
                      <q className="text-ink-muted text-xs break-words italic">
                        {followUp.evidence}
                      </q>
                    )}
                  </div>
                </div>
              </div>
              {followUp.status !== "done" &&
                (carried ? (
                  <p className="text-ink-muted pl-6.5 text-sm sm:pt-0.5 sm:pl-0">
                    {daily ? "In tomorrow's plan." : "In next week's plan."}
                  </p>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="ml-6.5 self-start sm:ml-0"
                    disabled={!canAdd}
                    onClick={() => onAddToNextWeek(followUp.item)}
                  >
                    <Plus aria-hidden className="size-3.5" />
                    Add to {next}
                    <span className="sr-only">: {followUp.item}</span>
                  </Button>
                ))}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
