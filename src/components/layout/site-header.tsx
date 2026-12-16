import Link from "next/link";
import { Suspense } from "react";

import { MARK_COLORS, MARK_FACES, MARK_TILE_RADIUS, MARK_VIEWBOX } from "@/components/brand/mark";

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

/** Fixed brand colors: the ink tile sits on light and dark headers alike. */
function WeekwrapMark() {
  return (
    <svg aria-hidden viewBox={MARK_VIEWBOX} className="size-6 shrink-0">
      <rect width="64" height="64" rx={MARK_TILE_RADIUS} fill={MARK_COLORS.tile} />
      {MARK_FACES.map((face) => (
        <path key={face.d} d={face.d} fill={MARK_COLORS[face.side]} />
      ))}
    </svg>
  );
}
