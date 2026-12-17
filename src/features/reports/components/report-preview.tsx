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
                  "focus-ring pressable hit-area rounded-full border px-3 py-1 text-sm font-medium",
                  selected
                    ? "border-accent bg-accent text-accent-ink"
                    : "border-line-strong text-ink-muted hover:text-ink",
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
        // Concentric corners: the well's radius is the sheet's 8px plus its padding.
        className="focus-ring bg-surface-muted rounded-[22px] p-2.5 sm:rounded-[24px] sm:p-3"
      >
        {text === null ? (
          <p className="text-ink-muted bg-surface rounded-md p-6 text-sm">
            The preview isn&apos;t available right now. Your edits are still saved.
          </p>
        ) : (
          <pre
            className={cn(
              "text-ink bg-surface max-h-[34rem] overflow-auto overscroll-contain rounded-md px-6 py-7 break-words whitespace-pre-wrap sm:px-8",
              // The transparent border is what forced-colors mode draws once it drops the shadow.
              "border border-transparent shadow-[var(--shadow-float)]",
              format === "email"
                ? "font-serif text-[1.0625rem] leading-[1.7] [hanging-punctuation:first] sm:text-[1.125rem]"
                : "font-sans leading-relaxed",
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
