"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";

import { markReportCopiedAction } from "../actions";
import type { CopyFormat } from "../schemas";

const FORMAT_LABELS: Record<CopyFormat, string> = { email: "email", slack: "Slack message" };

type CopyButtonProps = {
  reportId: string;
  format: CopyFormat;
  /** Read at click time so the copy always matches the latest edits. */
  getText: () => string;
  onCopied?: () => void;
  disabled?: boolean;
};

export function CopyButton({ reportId, format, getText, onCopied, disabled }: CopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const [, startRecording] = useTransition();

  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus("idle"), 2500);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      // Write first, while the click still counts as a user gesture.
      await navigator.clipboard.writeText(getText());
    } catch {
      setStatus("error");
      return;
    }
    setStatus("copied");
    onCopied?.();
    startRecording(async () => {
      // Only feeds Insights; the text is already on the clipboard, so a failure here isn't shown.
      await markReportCopiedAction({ reportId, format });
    });
  }

  const label = FORMAT_LABELS[format];

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Stays enabled while the copy is recorded: greying out right after a
          successful copy reads as an error, and a second copy is harmless. */}
      <Button onClick={copy} disabled={disabled}>
        {status === "copied" ? (
          <Check aria-hidden className="icon-enter size-4" />
        ) : (
          <Copy aria-hidden className="size-4" />
        )}
        {status === "copied" ? "Copied" : `Copy ${label}`}
      </Button>
      <p aria-live="polite" className="text-ink-muted text-sm">
        {status === "copied" && `Copied the ${label}. Paste it wherever you send it.`}
        {status === "error" && (
          <span className="text-danger">
            Your browser blocked copying. Select the text and copy it manually.
          </span>
        )}
      </p>
    </div>
  );
}
