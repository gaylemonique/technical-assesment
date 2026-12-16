import Link from "next/link";
import { Suspense } from "react";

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

/** Five stacked bars for the five working days, the last one closing the week. */
function WeekwrapMark() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="text-accent size-5">
      {[0, 1, 2, 3].map((index) => (
        <rect
          key={index}
          x="2"
          y={2 + index * 3.5}
          width="16"
          height="2"
          rx="1"
          fill="currentColor"
          opacity={0.35}
        />
      ))}
      <rect x="2" y="16" width="16" height="2" rx="1" fill="currentColor" />
    </svg>
  );
}
