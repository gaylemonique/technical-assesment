"use client";

import { useId, useState } from "react";

import { cn } from "@/lib/utils";

import { toEmailText, toSlackText, type RenderContext } from "../format";
import type { CopyFormat, ReportContent } from "../schemas";
import { CopyButton } from "./copy-button";

type ReportPreviewProps = {
  reportId: string;
  content: ReportContent;
  context: RenderContext;
  onCopied?: (format: CopyFormat) => void;
};

const TABS: { format: CopyFormat; label: string }[] = [
  { format: "email", label: "Email" },
  { format: "slack", label: "Slack" },
];

export function renderReport(
  format: CopyFormat,
  content: ReportContent,
  context: RenderContext,
): string | null {
  try {
    return format === "email" ? toEmailText(content, context) : toSlackText(content, context);
  } catch (error) {
    console.error("[preview] could not render report", error);
    return null;
  }
}

/** Shows the report exactly as it will be pasted, with a copy button per format. */
export function ReportPreview({ reportId, content, context, onCopied }: ReportPreviewProps) {
  const id = useId();
  const [format, setFormat] = useState<CopyFormat>("email");
  const text = renderReport(format, content, context);

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = format === "email" ? "slack" : "email";
    setFormat(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  }

  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <h2 id={`${id}-heading`} className="text-ink text-sm font-semibold">
          Preview
        </h2>
        <div role="tablist" aria-label="Format" className="flex gap-1">
          {TABS.map((tab) => {
            const selected = tab.format === format;
            return (
              <button
                key={tab.format}
                id={`${id}-tab-${tab.format}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${id}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setFormat(tab.format)}
                onKeyDown={handleKeyDown}
                className={cn(
                  "focus-ring rounded-md px-3 py-1 text-sm font-medium transition-colors",
                  selected ? "bg-surface-muted text-ink" : "text-ink-muted hover:text-ink",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${format}`}
        tabIndex={0}
        className="focus-ring border-line bg-surface rounded-lg border shadow-[0_1px_0_var(--line)]"
      >
        {text === null ? (
          <p className="text-ink-muted p-6 text-sm">
            The preview isn&apos;t available right now. Your edits are still saved.
          </p>
        ) : (
          <pre
            className={cn(
              "text-ink max-h-[32rem] overflow-auto p-6 break-words whitespace-pre-wrap",
              format === "email"
                ? "font-serif text-[1.0625rem] leading-[1.65]"
                : "font-sans text-[0.9375rem] leading-relaxed",
            )}
          >
            {text}
          </pre>
        )}
      </div>

      <CopyButton
        key={format}
        reportId={reportId}
        format={format}
        getText={() => renderReport(format, content, context) ?? ""}
        onCopied={() => onCopied?.(format)}
        disabled={text === null}
      />
    </section>
  );
}
