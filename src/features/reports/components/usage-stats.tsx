import { ChartNoAxesColumn } from "lucide-react";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

import { formatDuration } from "../dates";
import type { UsageStats } from "../schemas";

type Metric = { label: string; value: string; explanation: string };

const percent = (rate: number) => `${Math.round(rate * 100)}%`;

export function buildMetrics(stats: UsageStats): Metric[] {
  return [
    {
      label: "Reports generated",
      value: stats.reportsGenerated.toLocaleString("en-US"),
      explanation: "Drafts Weekwrap wrote from your notes.",
    },
    {
      label: "Reports copied",
      value: stats.reportsCopied.toLocaleString("en-US"),
      explanation:
        stats.reportsGenerated > 0
          ? `${percent(stats.reportsCopied / stats.reportsGenerated)} of drafts made it into an email or Slack message.`
          : "Drafts you copied out to send.",
    },
    {
      label: "Sent without edits",
      value: stats.copiedUneditedRate === null ? "None yet" : percent(stats.copiedUneditedRate),
      explanation:
        "Of the reports you copied, the share sent exactly as drafted. Higher means the drafts are ready as-is.",
    },
    {
      label: "Median drafting time",
      value:
        stats.medianGenerationMs === null ? "None yet" : formatDuration(stats.medianGenerationMs),
      explanation: "Typical wait from pressing Generate to a finished draft.",
    },
    {
      label: "Regenerations",
      value: stats.regenerations.toLocaleString("en-US"),
      explanation:
        "Times you asked for a fresh draft. If this is high, the first draft is often missing the mark.",
    },
  ];
}

export function UsageStatsView({ stats }: { stats: UsageStats }) {
  if (stats.reportsGenerated === 0) {
    return (
      <EmptyState
        icon={ChartNoAxesColumn}
        title="Nothing to measure yet"
        description="Once you generate and copy a few reports, this page shows how often the drafts go out as written and how long they take."
        action={
          <Link href="/" className={buttonStyles()}>
            Write a report
          </Link>
        }
      />
    );
  }

  return (
    // Same soft white surfaces as the rest of the app; three across once there's room.
    <dl className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
      {buildMetrics(stats).map((metric) => (
        <div
          key={metric.label}
          className="bg-surface rounded-lg border border-transparent p-4 shadow-[var(--shadow-soft)] sm:p-5"
        >
          <dt className="text-ink-muted text-sm font-medium">{metric.label}</dt>
          <dd className="text-ink mt-2 text-[2rem] leading-none font-semibold tracking-[-0.03em] tabular-nums">
            {metric.value}
          </dd>
          <dd className="text-ink-muted mt-2 max-w-sm text-sm">{metric.explanation}</dd>
        </div>
      ))}
    </dl>
  );
}
