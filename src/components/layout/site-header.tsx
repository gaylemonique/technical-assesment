import Link from "next/link";
import { Suspense } from "react";

import {
  MARK_CHECK_PATH,
  MARK_CHECK_WIDTH,
  MARK_NOTE_HEIGHT,
  MARK_NOTE_LINES,
  MARK_NOTE_OPACITY,
  MARK_VIEWBOX,
} from "@/components/brand/mark";

import { ActiveNav } from "./active-nav";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="border-line bg-surface border-b">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link
          href="/"
          className="focus-ring text-ink flex items-center gap-2 self-start rounded-md text-[1.0625rem] font-semibold tracking-tight"
        >
          <WeekwrapMark />
          Weekwrap
        </Link>
        <nav aria-label="Main" className="-mx-3 sm:mx-0">
          {/* The active link depends on the URL, so it streams in; the fallback is the same nav without highlighting. */}
          <Suspense fallback={<NavLinks pathname={null} />}>
            <ActiveNav />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}

/**
 * The brand mark in theme colors, so it stays legible in dark mode
 * (the favicon keeps the fixed brand green from MARK_COLORS).
 */
function WeekwrapMark() {
  return (
    <svg aria-hidden viewBox={MARK_VIEWBOX} className="size-6 shrink-0">
      <rect width="64" height="64" rx="15" className="fill-accent" />
      <g className="fill-accent-ink" fillOpacity={MARK_NOTE_OPACITY}>
        {MARK_NOTE_LINES.map((line) => (
          <rect
            key={line.y}
            x={line.x}
            y={line.y}
            width={line.width}
            height={MARK_NOTE_HEIGHT}
            rx={MARK_NOTE_HEIGHT / 2}
          />
        ))}
      </g>
      <path
        d={MARK_CHECK_PATH}
        fill="none"
        className="stroke-accent-ink"
        strokeWidth={MARK_CHECK_WIDTH}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
