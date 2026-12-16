import { FileText } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

import { formatDate, formatReportPeriod } from "../dates";
import type { ReportSummary } from "../schemas";

export function ReportList({ reports }: { reports: ReportSummary[] }) {
  if (reports.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No reports yet"
        description="Paste your notes for the day or the week and Weekwrap drafts the report. Every report you generate is kept here."
        action={
          <Link href="/" className={buttonStyles()}>
            Write your first report
          </Link>
        }
      />
    );
  }

  return (
    <ul className="divide-line bg-surface divide-y rounded-lg border border-transparent px-4 shadow-[var(--shadow-soft)] sm:px-5">
      {reports.map((report) => (
        <li key={report.id} className="group relative py-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <div className="min-w-0 space-y-1">
              <h2 className="text-ink decoration-ink/40 truncate font-medium underline-offset-4 group-hover:underline">
                <Link
                  href={`/reports/${report.id}`}
                  className="focus-ring rounded-sm after:absolute after:inset-0 after:content-['']"
                >
                  {report.subject}
                </Link>
              </h2>
              <p className="text-ink-muted text-sm">
                {report.clientName}
                {report.projectTitle && ` · ${report.projectTitle}`},{" "}
                {report.kind === "daily"
                  ? `daily for ${formatReportPeriod(report)}`
                  : `week of ${formatReportPeriod(report)}`}
              </p>
            </div>
            <div className="text-ink-muted flex shrink-0 items-center gap-3 text-sm">
              {report.copiedAt ? <Badge tone="accent">Copied</Badge> : <Badge>Draft</Badge>}
              <span>
                <span className="sr-only">Created </span>
                <time dateTime={report.createdAt}>{formatDate(report.createdAt)}</time>
              </span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
