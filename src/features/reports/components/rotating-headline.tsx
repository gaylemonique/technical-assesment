"use client";

import { useEffect, useState } from "react";

/** The kinds of report Weekwrap writes, typed out one after another. */
export const HEADLINE_PHRASES = [
  "EOW report",
  "EOD update",
  "Friday report",
  "weekly wrap-up",
] as const;

const TYPE_MS = 45;
const ERASE_MS = 22;
const HOLD_MS = 1600;
const GAP_MS = 220;

/** The device setting, or "Reduce motion" in Settings (data-motion on <html>). */
function prefersReducedMotion(): boolean {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.motion === "reduce"
  );
}

/**
 * "Your Friday report," types out, holds, erases and becomes the next phrase.
 * The animation is decorative: screen readers get one fixed sentence, and with
 * reduced motion the first phrase simply stays.
 */
export function RotatingHeadline({ id, className }: { id?: string; className?: string }) {
  const [index, setIndex] = useState(0);
  // Server render and first paint show the whole first phrase; typing starts after.
  const [length, setLength] = useState<number>(HEADLINE_PHRASES[0].length);
  const [erasing, setErasing] = useState(false);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    // Read once on mount: the preference lives outside React.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnimate(!prefersReducedMotion());
  }, []);

  useEffect(() => {
    if (!animate) return;
    const phrase = HEADLINE_PHRASES[index];
    let delay: number;
    let step: () => void;

    if (!erasing && length < phrase.length) {
      delay = TYPE_MS;
      step = () => setLength((n) => n + 1);
    } else if (!erasing) {
      delay = HOLD_MS;
      step = () => setErasing(true);
    } else if (length > 0) {
      delay = ERASE_MS;
      step = () => setLength((n) => n - 1);
    } else {
      delay = GAP_MS;
      step = () => {
        setErasing(false);
        setIndex((i) => (i + 1) % HEADLINE_PHRASES.length);
      };
    }

    const timer = window.setTimeout(step, delay);
    return () => window.clearTimeout(timer);
  }, [animate, index, length, erasing]);

  const shown = HEADLINE_PHRASES[index].slice(0, length);

  return (
    <h1 id={id} className={className}>
      <span className="sr-only">Your EOW and EOD reports, written in a minute.</span>
      <span aria-hidden>
        {/* One line from sm up, so typing never reflows the page below it. */}
        <span className="sm:whitespace-nowrap">
          Your <span className="whitespace-nowrap">{shown}</span>
          {animate && <span className="type-caret" />},
        </span>
        <br />
        written in a minute.
      </span>
    </h1>
  );
}
