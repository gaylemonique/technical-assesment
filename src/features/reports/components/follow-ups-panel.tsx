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
    <section
      aria-labelledby={headingId}
      className="bg-surface space-y-3 rounded-lg p-4 shadow-[var(--shadow-soft)]"
    >
      <div className="space-y-1">
        <h2 id={headingId} className="text-ink text-sm font-semibold">
          {daily ? "Commitments from your last update" : "Last week's commitments"}
        </h2>
        <p className="text-ink-muted text-sm">
          What you told {clientName} to expect, checked against {notes}.{" "}
          <span className={counts.not_mentioned > 0 ? "text-warning font-medium" : undefined}>
            {headline}.
          </span>{" "}
          Only you see this.
        </p>
      </div>

      <ul className="divide-line divide-y">
        {sortFollowUps(followUps).map((followUp) => {
          const status = STATUS[followUp.status];
          const Icon = status.icon;
          const carried = listHas(nextWeek, followUp.item);
          return (
            <li key={`${followUp.status}-${followUp.item}`} className="flex gap-2.5 py-2.5">
              <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", status.iconClass)} />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-ink text-sm break-words">{followUp.item}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={status.tone}>{status.label}</Badge>
                  {followUp.evidence && (
                    <q className="text-ink-muted text-xs break-words italic">{followUp.evidence}</q>
                  )}
                </div>
                {followUp.status !== "done" &&
                  (carried ? (
                    <p className="text-ink-muted text-xs">
                      {daily ? "In tomorrow's plan." : "In next week's plan."}
                    </p>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-2"
                      disabled={!canAdd}
                      onClick={() => onAddToNextWeek(followUp.item)}
                    >
                      <Plus aria-hidden className="size-3.5" />
                      Add to {next}
                      <span className="sr-only">: {followUp.item}</span>
                    </Button>
                  ))}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
