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
    iconClass: "text-ink",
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
    // The one lifted sheet on the page besides the letter: this check is why a
    // report from Weekwrap is safer to send than one from a blank chat window.
    <section
      aria-labelledby={headingId}
      className={cn(
        "bg-surface grid rounded-lg shadow-[var(--shadow-float)] lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]",
        className,
      )}
    >
      <div className="border-line border-b p-5 sm:p-7 lg:border-r lg:border-b-0">
        <h2 id={headingId} className="text-ink-muted text-sm font-semibold">
          {daily ? "Commitments from your last update" : "Last week's commitments"}
        </h2>
        <p className="font-display text-ink text-figure mt-2">
          <span className={counts.not_mentioned > 0 ? "marked" : undefined}>{headline}</span>
        </p>
        <p className="text-ink-muted mt-4 text-sm">
          What you told {clientName} to expect, checked against {notes}. Only you see this.
        </p>
      </div>

      <ul className="divide-line divide-y px-5 py-1.5 sm:px-7">
        {sortFollowUps(followUps).map((followUp) => {
          const status = STATUS[followUp.status];
          const Icon = status.icon;
          const carried = listHas(nextWeek, followUp.item);
          return (
            <li
              key={`${followUp.status}-${followUp.item}`}
              className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-start sm:gap-4"
            >
              <div className="flex min-w-0 flex-1 gap-3">
                <Icon aria-hidden className={cn("mt-1 size-4 shrink-0", status.iconClass)} />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="text-ink font-medium break-words">{followUp.item}</p>
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <Badge tone={status.tone}>{status.label}</Badge>
                    {followUp.evidence && (
                      <q className="text-ink-muted font-mono text-[0.8125rem] break-words">
                        {followUp.evidence}
                      </q>
                    )}
                  </div>
                </div>
              </div>
              {followUp.status !== "done" &&
                (carried ? (
                  <p className="text-ink-muted pl-7 text-sm sm:pt-0.5 sm:pl-0">
                    {daily ? "In tomorrow's plan." : "In next week's plan."}
                  </p>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="ml-7 self-start sm:ml-0"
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
