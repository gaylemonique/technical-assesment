"use client";

import { Plus, X } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/field";

import { newDraftId, type DraftBlocker } from "../draft";

type BlockersEditorProps = {
  blockers: DraftBlocker[];
  onChange: (blockers: DraftBlocker[]) => void;
};

export function BlockersEditor({ blockers, onChange }: BlockersEditorProps) {
  const headingId = useId();

  function update(id: string, patch: Partial<DraftBlocker>) {
    onChange(blockers.map((blocker) => (blocker.id === id ? { ...blocker, ...patch } : blocker)));
  }

  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <h3 id={headingId} className="text-ink text-sm font-semibold">
        Blockers
      </h3>
      {blockers.length === 0 ? (
        <p className="text-ink-muted text-sm">No blockers this week.</p>
      ) : (
        <ol className="space-y-3">
          {blockers.map((blocker, index) => (
            <li key={blocker.id} className="border-line rounded-md border p-3">
              <div className="flex items-start gap-2">
                <div className="grid flex-1 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor={`${blocker.id}-issue`} className="text-ink-muted">
                      Issue
                    </Label>
                    <Textarea
                      id={`${blocker.id}-issue`}
                      value={blocker.issue}
                      onChange={(event) => update(blocker.id, { issue: event.target.value })}
                      rows={1}
                      maxLength={400}
                      className="field-sizing-content min-h-10 resize-none py-2"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`${blocker.id}-ask`} className="text-ink-muted">
                      What you need from the client <span className="font-normal">(optional)</span>
                    </Label>
                    <Input
                      id={`${blocker.id}-ask`}
                      value={blocker.ask}
                      onChange={(event) => update(blocker.id, { ask: event.target.value })}
                      maxLength={400}
                    />
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onChange(blockers.filter((item) => item.id !== blocker.id))}
                  className="text-ink-muted px-2"
                >
                  <X aria-hidden className="size-4" />
                  <span className="sr-only">Remove blocker {index + 1}</span>
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onChange([...blockers, { id: newDraftId(), issue: "", ask: "" }])}
        disabled={blockers.length >= 10}
        className="text-accent -ml-2"
      >
        <Plus aria-hidden className="size-4" />
        Add blocker
      </Button>
    </section>
  );
}
