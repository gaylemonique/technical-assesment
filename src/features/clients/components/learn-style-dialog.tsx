"use client";

import { useId, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { StyleSuggestionsResult } from "@/features/reports/schemas";

import { updateClientAction } from "../actions";
import type { Client } from "../schemas";

const STYLE_NOTES_MAX = 1000;

/** Appends the chosen rules as bullet lines under the existing notes. */
export function mergeStyleNotes(existing: string | null, rules: string[]): string {
  const lines = rules.map((rule) => `- ${rule.trim()}`);
  return [existing?.trim(), ...lines].filter(Boolean).join("\n");
}

type LearnStyleDialogProps = {
  client: Client;
  /** Null until the suggestions arrive. */
  result: StyleSuggestionsResult | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onClose: () => void;
  onApplied: (client: Client, added: number) => void;
};

/**
 * Reads how the user edited recent drafts for this client and offers style
 * notes to add, so the next draft starts closer to what they actually send.
 * The caller fetches the suggestions (from the click that opens it) and renders
 * this only while open, with a `key` per client, so each opening starts fresh.
 */
export function LearnStyleDialog({
  client,
  result,
  loading: isLoading,
  error,
  onRetry,
  onClose,
  onApplied,
}: LearnStyleDialogProps) {
  const id = useId();
  // Every suggestion starts ticked; track the ones the user unticks.
  const [unticked, setUnticked] = useState<Set<number>>(new Set());
  const [applyError, setApplyError] = useState<string | null>(null);
  const [isApplying, startApplying] = useTransition();

  const suggestions = result?.suggestions ?? [];
  const isSelected = (index: number) => !unticked.has(index);
  const chosen = suggestions.filter((_, index) => isSelected(index)).map((s) => s.rule);
  const merged = mergeStyleNotes(client.styleNotes, chosen);
  const tooLong = merged.length > STYLE_NOTES_MAX;

  function toggle(index: number) {
    setApplyError(null);
    setUnticked((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  function apply(target: Client) {
    setApplyError(null);
    startApplying(async () => {
      const response = await updateClientAction({
        id: target.id,
        name: target.name,
        contactName: target.contactName,
        tone: target.tone,
        reportKind: target.reportKind,
        styleNotes: merged,
      });
      if (!response.ok) {
        setApplyError(response.error.message);
        return;
      }
      onApplied(response.data, chosen.length);
    });
  }

  return (
    <Dialog
      open
      onClose={() => {
        if (!isApplying) onClose();
      }}
      dismissible={!isApplying}
      title={`Learn from your edits to ${client.name}`}
      description="Weekwrap compares its drafts with what you actually sent, and suggests style notes so the next draft needs fewer changes."
      footer={
        suggestions.length > 0 ? (
          <>
            <Button variant="secondary" onClick={onClose} disabled={isApplying}>
              Cancel
            </Button>
            <Button
              onClick={() => apply(client)}
              loading={isApplying}
              disabled={chosen.length === 0 || tooLong}
            >
              {chosen.length === 0
                ? "Add style notes"
                : chosen.length === 1
                  ? "Add 1 style note"
                  : `Add ${chosen.length} style notes`}
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={onClose}>
            {isLoading ? "Cancel" : "Close"}
          </Button>
        )
      }
    >
      <p aria-live="polite" className="text-ink-muted text-sm">
        {isLoading ? `Reading your edits to recent ${client.name} reports…` : null}
      </p>

      {error && (
        <Alert
          tone="error"
          title="Couldn't read your edits."
          action={
            <Button variant="secondary" size="sm" onClick={onRetry}>
              Try again
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {result && !isLoading && suggestions.length === 0 && (
        <Alert tone="info" title="Nothing to learn yet.">
          {result.editedReports === 0
            ? `You haven't changed any ${client.name} drafts before sending them. When you do, Weekwrap can learn from it.`
            : `Your edits to ${result.editedReports} recent ${result.editedReports === 1 ? "report don't" : "reports don't"} show a clear preference yet, or your style notes already cover it.`}
        </Alert>
      )}

      {suggestions.length > 0 && (
        <fieldset className="space-y-3" aria-describedby={`${id}-source`}>
          <legend id={`${id}-source`} className="text-ink-muted text-sm">
            From your edits to {result?.editedReports}{" "}
            {result?.editedReports === 1 ? "report" : "reports"}. Pick the ones to keep.
          </legend>
          <ul className="space-y-2">
            {suggestions.map((suggestion, index) => (
              <li key={`${index}-${suggestion.rule}`}>
                <label
                  htmlFor={`${id}-s${index}`}
                  className="bg-surface-muted hover:bg-surface-muted/70 flex cursor-pointer gap-3 rounded-md p-3"
                >
                  <input
                    id={`${id}-s${index}`}
                    type="checkbox"
                    checked={isSelected(index)}
                    onChange={() => toggle(index)}
                    disabled={isApplying}
                    className="focus-ring accent-accent mt-0.5 size-4 shrink-0"
                  />
                  <span className="min-w-0 space-y-1">
                    <span className="text-ink block text-sm font-medium">{suggestion.rule}</span>
                    <span className="text-ink-muted block text-xs break-words">
                      {suggestion.evidence}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {tooLong && (
            <p className="text-warning text-sm">
              Style notes would go over {STYLE_NOTES_MAX.toLocaleString("en-US")} characters. Untick
              some, or shorten the existing notes first.
            </p>
          )}
        </fieldset>
      )}

      {applyError && (
        <Alert tone="error" title="The style notes weren't saved.">
          {applyError}
        </Alert>
      )}
    </Dialog>
  );
}
