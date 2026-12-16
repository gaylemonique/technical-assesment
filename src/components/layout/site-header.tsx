import Link from "next/link";
import { Suspense } from "react";

import {
  MARK_COLORS,
  MARK_NOTE_OPACITY,
  MARK_NOTE_PATHS,
  MARK_NOTE_WIDTH,
  MARK_REPORT_PATH,
  MARK_REPORT_WIDTH,
  MARK_TILE_RADIUS,
  MARK_VIEWBOX,
} from "@/components/brand/mark";
import { WELCOME_HREF } from "@/features/onboarding/welcome";

import { ActiveNav } from "./active-nav";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    // Sticky from sm up, so the nav stays one tap away on long reports (on phones the two-row header would eat too much screen). It frosts once the
    // page scrolls under it (header-on-scroll in globals.css).
    <header className="header-on-scroll top-0 z-30 backdrop-blur-md sm:sticky">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
        {/* The logo goes back to the welcome screen; "New report" in the nav is the form. */}
        <Link
          href={WELCOME_HREF}
          className="focus-ring text-ink flex items-center gap-2 self-start rounded-md text-[1.0625rem] font-bold tracking-tight"
        >
          <WeekwrapMark />
          Weekwrap
        </Link>
        <nav aria-label="Main">
          {/* The active link depends on the URL, so it streams in; the fallback is the same nav without highlighting. */}
          <Suspense fallback={<NavLinks pathname={null} />}>
            <ActiveNav />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}

/** Fixed brand colors: the ink tile sits on light and dark headers alike. */
function WeekwrapMark() {
  return (
    <svg aria-hidden viewBox={MARK_VIEWBOX} className="size-6 shrink-0">
      <rect width="64" height="64" rx={MARK_TILE_RADIUS} fill={MARK_COLORS.tile} />
      <g
        fill="none"
        stroke={MARK_COLORS.notes}
        strokeOpacity={MARK_NOTE_OPACITY}
        strokeWidth={MARK_NOTE_WIDTH}
        strokeLinecap="round"
      >
        {MARK_NOTE_PATHS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <path
        d={MARK_REPORT_PATH}
        stroke={MARK_COLORS.report}
        strokeWidth={MARK_REPORT_WIDTH}
        strokeLinecap="round"
      />
    </svg>
  );
}
