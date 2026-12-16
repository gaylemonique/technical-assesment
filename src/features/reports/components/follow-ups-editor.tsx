"use client";

import { X } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/field";

import type { DraftFollowUp } from "../draft";
import { FOLLOW_UP_LABELS } from "../format";
import { FOLLOW_UP_STATUSES, type FollowUpStatus } from "../schemas";

type FollowUpsEditorProps = {
  followUps: DraftFollowUp[];
  onChange: (followUps: DraftFollowUp[]) => void;
};

/**
 * Last week's commitments with this week's status. Items only come from the
 * previous report, so there is no "add" button: the VA corrects a status,
 * adds a note, or removes an item that no longer matters.
 */
export function FollowUpsEditor({ followUps, onChange }: FollowUpsEditorProps) {
  const headingId = useId();
  const hintId = useId();

  if (followUps.length === 0) return null;

  function update(id: string, patch: Partial<DraftFollowUp>) {
    onChange(followUps.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  return (
    <section aria-labelledby={headingId} aria-describedby={hintId} className="space-y-2">
      <h3 id={headingId} className="text-ink text-sm font-semibold">
        Following up on last week
      </h3>
      <p id={hintId} className="text-ink-muted text-sm">
        Pulled from last week&apos;s plan and blockers. Check each status before you send.
      </p>
      <ol className="space-y-3">
        {followUps.map((item, index) => (
          <li key={item.id} className="border-line rounded-md border p-3">
            <div className="flex items-start gap-2">
              <div className="grid flex-1 gap-3 sm:grid-cols-[1fr_12rem]">
                <div className="space-y-1">
                  <Label htmlFor={`${item.id}-commitment`} className="text-ink-muted">
                    Commitment
                  </Label>
                  <Textarea
                    id={`${item.id}-commitment`}
                    value={item.commitment}
                    onChange={(event) => update(item.id, { commitment: event.target.value })}
                    rows={1}
                    maxLength={400}
                    className="field-sizing-content min-h-10 resize-none py-2"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`${item.id}-status`} className="text-ink-muted">
                    Status
                  </Label>
                  <Select
                    id={`${item.id}-status`}
                    value={item.status}
                    onChange={(event) =>
                      update(item.id, { status: event.target.value as FollowUpStatus })
                    }
                  >
                    {FOLLOW_UP_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {FOLLOW_UP_LABELS[status]}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor={`${item.id}-note`} className="text-ink-muted">
                    Note <span className="font-normal">(optional)</span>
                  </Label>
                  <Input
                    id={`${item.id}-note`}
                    value={item.note}
                    onChange={(event) => update(item.id, { note: event.target.value })}
                    maxLength={400}
                  />
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onChange(followUps.filter((other) => other.id !== item.id))}
                className="text-ink-muted px-2"
              >
                <X aria-hidden className="size-4" />
                <span className="sr-only">Remove follow-up {index + 1}</span>
              </Button>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
