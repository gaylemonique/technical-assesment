import { Settings2 } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import {
  MARK_NOTE_OPACITY,
  MARK_NOTE_PATHS,
  MARK_NOTE_WIDTH,
  MARK_REPORT_PATH,
  MARK_REPORT_WIDTH,
  MARK_TILE_RADIUS,
  MARK_VIEWBOX,
} from "@/components/brand/mark";
import { buttonStyles } from "@/components/ui/button";
import { WELCOME_HREF } from "@/features/onboarding/welcome";
import { ThemeToggle } from "@/features/settings/components/theme-toggle";
import { cn } from "@/lib/utils";

import { ActiveNav } from "./active-nav";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    // Sticky from sm up, so the nav stays one tap away on long reports (on phones the two-row header would eat too much screen). It frosts once the
    // page scrolls under it (header-on-scroll in globals.css).
    <header className="header-on-scroll top-0 z-30 backdrop-blur-md backdrop-saturate-150 sm:sticky">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
        <div className="flex items-center justify-between gap-3">
          {/* The logo goes back to the welcome screen; "New report" in the nav is the form. */}
          <Link
            href={WELCOME_HREF}
            className="focus-ring text-ink flex items-center gap-2 rounded-md text-[1.0625rem] font-bold tracking-tight"
          >
            <WeekwrapMark />
            Weekwrap
          </Link>
          {/* Phones: theme and Settings sit beside the logo, so the nav row keeps all four links. */}
          <div className="flex items-center gap-2 sm:hidden">
            <ThemeToggle />
            <SettingsLink />
            <StartLink />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <nav aria-label="Main" className="app-only min-w-0 flex-1 sm:flex-none">
            {/* The active link depends on the URL, so it streams in; the fallback is the same nav without highlighting. */}
            <Suspense fallback={<NavLinks pathname={null} />}>
              <ActiveNav />
            </Suspense>
          </nav>
          <div className="hidden items-center gap-2 sm:flex">
            <ThemeToggle />
            <SettingsLink />
            <StartLink />
          </div>
        </div>
      </div>
    </header>
  );
}

/** Only on the welcome screen, where it replaces the app nav: one way in, not five. */
function StartLink() {
  return (
    <Link href="/?start" className={cn("welcome-only", buttonStyles({ size: "sm" }))}>
      Start
    </Link>
  );
}

/** Settings lives outside the main nav: it's visited rarely, and a fifth link wouldn't fit phones. */
function SettingsLink({ className }: { className?: string }) {
  return (
    <Link
      href="/settings"
      aria-label="Settings"
      title="Settings"
      className={cn(
        "app-only focus-ring pressable hit-area bg-surface text-ink-muted hover:text-ink inline-flex size-9 items-center justify-center rounded-full shadow-[var(--shadow-soft)]",
        className,
      )}
    >
      <Settings2 aria-hidden className="size-4" />
    </Link>
  );
}

/** Drawn in theme colors: an ink tile with paper strokes, so it inverts in dark mode. */
function WeekwrapMark() {
  return (
    <svg aria-hidden viewBox={MARK_VIEWBOX} className="size-6 shrink-0">
      <rect width="64" height="64" rx={MARK_TILE_RADIUS} fill="var(--ink)" />
      <g
        fill="none"
        stroke="var(--paper)"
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
        stroke="var(--paper)"
        strokeWidth={MARK_REPORT_WIDTH}
        strokeLinecap="round"
      />
    </svg>
  );
}
