"use client";

import { Check } from "lucide-react";
import { useId, useState, useTransition } from "react";

import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { updateAppearanceAction } from "../actions";
import type { Palette } from "../schemas";

/** Swatch colours for the picker: each palette's light and dark accent (see globals.css). */
export const PALETTE_OPTIONS = [
  // The default look. Stored as "mono" (the name predates the blue).
  { value: "mono", label: "Ballpoint", light: "#2536a8", dark: "#a9b6ff" },
  { value: "ocean", label: "Ocean", light: "#1d4ed8", dark: "#7aa7ff" },
  { value: "teal", label: "Teal", light: "#0f766e", dark: "#4fd1c5" },
  { value: "forest", label: "Forest", light: "#166534", dark: "#5fd38a" },
  { value: "plum", label: "Plum", light: "#7e22ce", dark: "#c49bff" },
  { value: "pink", label: "Pink", light: "#be185d", dark: "#f9a8d4" },
  { value: "ember", label: "Ember", light: "#a63d12", dark: "#ff9a5c" },
] as const satisfies readonly { value: Palette; label: string; light: string; dark: string }[];

function applyPalette(palette: Palette) {
  const { dataset } = document.documentElement;
  if (palette === "mono") delete dataset.palette;
  else dataset.palette = palette;
}

/**
 * Colour palettes. Picking one recolours the app at once and saves in the
 * background; if the save fails it switches back and says so.
 */
export function PalettePicker({ palette: initial }: { palette: Palette }) {
  const legendId = useId();
  const [palette, setPalette] = useState<Palette>(initial);
  const [status, setStatus] = useState("");
  const [isSaving, startSaving] = useTransition();

  function choose(next: Palette) {
    if (next === palette) return;
    const previous = palette;
    setPalette(next);
    applyPalette(next);
    setStatus("");
    startSaving(async () => {
      const result = await updateAppearanceAction({ palette: next });
      if (result.ok) {
        setStatus(`${labelFor(next)} palette saved.`);
        return;
      }
      setPalette(previous);
      applyPalette(previous);
      setStatus(`Couldn't save the palette. ${result.error.message}`);
    });
  }

  return (
    <Card className="space-y-4">
      <div className="space-y-1">
        <CardTitle id={legendId}>Colour palette</CardTitle>
        <p className="text-ink-muted text-sm">
          Recolours buttons, links and selected options, in light and dark. The highlighter stays
          yellow. Saves as soon as you pick one.
        </p>
      </div>
      <div
        role="radiogroup"
        aria-labelledby={legendId}
        aria-busy={isSaving}
        className="grid grid-cols-4 gap-2 sm:grid-cols-7"
      >
        {PALETTE_OPTIONS.map((option) => {
          const selected = option.value === palette;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => choose(option.value)}
              className={cn(
                "focus-ring pressable hover:bg-ink/[0.05] flex flex-col items-center gap-2 rounded-md border px-2 py-3 text-sm",
                selected
                  ? "border-accent text-ink font-semibold shadow-[0_0_0_1px_var(--accent)]"
                  : "text-ink-muted border-line-strong",
              )}
            >
              <span
                aria-hidden
                className="relative flex size-8 items-center justify-center overflow-hidden rounded-full shadow-[var(--shadow-border)]"
                // Half light accent, half dark accent: the palette in both themes.
                style={{
                  background: `linear-gradient(135deg, ${option.light} 50%, ${option.dark} 50%)`,
                }}
              >
                {selected && (
                  <Check className="size-4 text-white mix-blend-difference" strokeWidth={3} />
                )}
              </span>
              {option.label}
            </button>
          );
        })}
      </div>
      <p role="status" aria-live="polite" className="text-ink-muted min-h-5 text-sm">
        {status}
      </p>
    </Card>
  );
}

function labelFor(palette: Palette): string {
  return PALETTE_OPTIONS.find((option) => option.value === palette)?.label ?? palette;
}
