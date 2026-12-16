"use client";

import { Plus, X } from "lucide-react";
import { useId, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";

import { newDraftId, type DraftItem } from "../draft";

type ListEditorProps = {
  label: string;
  /** Singular noun for button labels, e.g. "accomplishment". */
  itemName: string;
  items: DraftItem[];
  onChange: (items: DraftItem[]) => void;
  max?: number;
  emptyText?: string;
};

/** Edits a list of short text items: add, edit inline, remove. */
export function ListEditor({
  label,
  itemName,
  items,
  onChange,
  max = 20,
  emptyText = "Nothing here yet.",
}: ListEditorProps) {
  const headingId = useId();
  const listRef = useRef<HTMLOListElement>(null);

  function update(id: string, text: string) {
    onChange(items.map((item) => (item.id === id ? { ...item, text } : item)));
  }

  function remove(index: number) {
    onChange(items.filter((_, itemIndex) => itemIndex !== index));
    // Keep keyboard users in the list instead of dropping focus to <body>.
    requestAnimationFrame(() => {
      const fields = listRef.current?.querySelectorAll("textarea");
      const target = fields?.[Math.min(index, (fields?.length ?? 1) - 1)];
      target?.focus();
    });
  }

  function add() {
    onChange([...items, { id: newDraftId(), text: "" }]);
    requestAnimationFrame(() => {
      const fields = listRef.current?.querySelectorAll("textarea");
      fields?.[fields.length - 1]?.focus();
    });
  }

  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <h3 id={headingId} className="text-ink text-sm font-semibold">
        {label}
      </h3>
      {items.length === 0 ? (
        <p className="text-ink-muted text-sm">{emptyText}</p>
      ) : (
        <ol ref={listRef} className="space-y-2">
          {items.map((item, index) => (
            <li key={item.id} className="flex items-start gap-2">
              <span aria-hidden className="bg-line-strong mt-3 size-1.5 shrink-0 rounded-full" />
              <Textarea
                aria-label={`${label}, item ${index + 1}`}
                value={item.text}
                onChange={(event) => update(item.id, event.target.value)}
                rows={1}
                maxLength={400}
                className="field-sizing-content min-h-10 resize-none py-2"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => remove(index)}
                className="text-ink-muted mt-1 px-2"
              >
                <X aria-hidden className="size-4" />
                <span className="sr-only">
                  Remove {itemName} {index + 1}
                </span>
              </Button>
            </li>
          ))}
        </ol>
      )}
      <Button
        variant="ghost"
        size="sm"
        onClick={add}
        disabled={items.length >= max}
        className="text-accent -ml-2"
      >
        <Plus aria-hidden className="size-4" />
        Add {itemName}
      </Button>
    </section>
  );
}
