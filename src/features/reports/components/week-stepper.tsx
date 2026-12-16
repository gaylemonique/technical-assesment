"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

import { addWeeks, formatWeekRange, mondayOf } from "../dates";

type WeekStepperProps = {
  labelId: string;
  hintId: string;
  /** Monday of the selected week, YYYY-MM-DD. */
  weekStart: string;
  onChange: (weekStart: string) => void;
  disabled?: boolean;
};

const stepClasses = cn(
  "focus-ring pressable text-ink-muted hover:bg-surface-muted hover:text-ink flex size-11 shrink-0 items-center justify-center rounded-md",
  "disabled:cursor-not-allowed disabled:opacity-40",
);

/**
 * Reports always cover a Monday-to-Friday week, so instead of a date picker
 * the user steps a week at a time. Most reports are for this week or last.
 */
export function WeekStepper({ labelId, hintId, weekStart, onChange, disabled }: WeekStepperProps) {
  const thisWeek = mondayOf(new Date());
  const isThisWeek = weekStart === thisWeek;
  const isLastWeek = weekStart === addWeeks(thisWeek, -1);

  return (
    <div className="space-y-1.5">
      <p id={labelId} className="text-ink block text-sm font-medium">
        Week
      </p>
      <div
        role="group"
        aria-labelledby={labelId}
        aria-describedby={hintId}
        className="border-line-input flex h-11 items-center rounded-md border"
      >
        <button
          type="button"
          className={stepClasses}
          onClick={() => onChange(addWeeks(weekStart, -1))}
          disabled={disabled}
          aria-label="Previous week"
        >
          <ChevronLeft aria-hidden className="size-4" />
        </button>
        <output
          aria-live="polite"
          className="text-ink min-w-0 flex-1 truncate text-center font-medium tabular-nums"
          suppressHydrationWarning
        >
          {formatWeekRange(weekStart)}
        </output>
        <button
          type="button"
          className={stepClasses}
          onClick={() => onChange(addWeeks(weekStart, 1))}
          // A report is about work that has happened, so the latest week is this one.
          disabled={disabled || isThisWeek}
          aria-label="Next week"
        >
          <ChevronRight aria-hidden className="size-4" />
        </button>
      </div>
      <p id={hintId} className="text-ink-muted text-sm" suppressHydrationWarning>
        {isThisWeek ? (
          "This week"
        ) : (
          <>
            {isLastWeek ? "Last week. " : ""}
            <button
              type="button"
              onClick={() => onChange(thisWeek)}
              disabled={disabled}
              className="focus-ring hit-area hover:text-ink rounded-sm underline underline-offset-2"
            >
              Back to this week
            </button>
          </>
        )}
      </p>
    </div>
  );
}
