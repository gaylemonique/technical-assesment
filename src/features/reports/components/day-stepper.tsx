"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

import { formatDay, latestWorkday, stepWorkday } from "../dates";

type DayStepperProps = {
  labelId: string;
  hintId: string;
  /** The selected workday, YYYY-MM-DD. */
  date: string;
  onChange: (date: string) => void;
  disabled?: boolean;
};

const stepClasses = cn(
  "focus-ring pressable text-ink-muted hover:bg-surface-muted hover:text-ink flex size-11 shrink-0 items-center justify-center rounded-md",
  "disabled:cursor-not-allowed disabled:opacity-40",
);

/**
 * The daily counterpart of WeekStepper: steps one workday at a time, skipping
 * weekends. Most end-of-day reports are for today or the day before.
 */
export function DayStepper({ labelId, hintId, date, onChange, disabled }: DayStepperProps) {
  const today = latestWorkday(new Date());
  const isToday = date === today;
  const isPrevious = date === stepWorkday(today, -1);

  return (
    <div className="space-y-1.5">
      <p id={labelId} className="text-ink block text-sm font-medium">
        Day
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
          onClick={() => onChange(stepWorkday(date, -1))}
          disabled={disabled}
          aria-label="Previous workday"
        >
          <ChevronLeft aria-hidden className="size-4" />
        </button>
        <output
          aria-live="polite"
          className="text-ink min-w-0 flex-1 truncate text-center font-medium tabular-nums"
          suppressHydrationWarning
        >
          {formatDay(date)}
        </output>
        <button
          type="button"
          className={stepClasses}
          onClick={() => onChange(stepWorkday(date, 1))}
          // A report is about work that has happened, so the latest day is today.
          disabled={disabled || isToday}
          aria-label="Next workday"
        >
          <ChevronRight aria-hidden className="size-4" />
        </button>
      </div>
      <p id={hintId} className="text-ink-muted text-sm" suppressHydrationWarning>
        {isToday ? (
          "Latest workday"
        ) : (
          <>
            {isPrevious ? "The workday before. " : ""}
            <button
              type="button"
              onClick={() => onChange(today)}
              disabled={disabled}
              className="focus-ring hit-area hover:text-ink rounded-sm underline underline-offset-2"
            >
              Back to the latest workday
            </button>
          </>
        )}
      </p>
    </div>
  );
}
