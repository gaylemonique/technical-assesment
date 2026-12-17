"use client";

import { useId } from "react";

import { cn } from "@/lib/utils";

export type SegmentedOption<T extends string> = { value: T; label: string };

type SegmentedControlProps<T extends string> = {
  legend: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  /** Keeps the legend for screen readers when a visible label sits elsewhere. */
  hideLegend?: boolean;
  className?: string;
};

/**
 * A radio group styled as a segmented control, so arrow keys, form semantics
 * and screen reader announcements come from the platform.
 */
export function SegmentedControl<T extends string>({
  legend,
  options,
  value,
  onChange,
  disabled,
  hideLegend,
  className,
}: SegmentedControlProps<T>) {
  const name = useId();
  return (
    <fieldset className={cn("min-w-0", className)} disabled={disabled}>
      <legend className={cn("text-ink mb-2 text-sm font-semibold", hideLegend && "sr-only")}>
        {legend}
      </legend>
      {/* One bordered strip of joined segments; the chosen one is filled. */}
      <div className="border-line-input bg-surface inline-flex flex-wrap gap-0.5 rounded-md border p-0.5">
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={cn(
                "pressable hit-area cursor-pointer rounded-sm px-3.5 py-1.5 text-sm font-semibold",
                "has-[input:focus-visible]:outline-accent outline-2 outline-offset-2 outline-transparent",
                checked
                  ? "bg-accent text-accent-ink"
                  : "text-ink-muted hover:text-ink hover:bg-ink/[0.06]",
                disabled && "cursor-not-allowed opacity-60",
              )}
            >
              <input
                type="radio"
                className="sr-only"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
