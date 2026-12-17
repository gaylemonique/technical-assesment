"use client";

import Link, { useLinkStatus } from "next/link";
import { useLayoutEffect, useRef, useState, type MouseEvent } from "react";

import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { href: "/", label: "New report" },
  { href: "/reports", label: "History" },
  { href: "/clients", label: "Clients" },
  { href: "/insights", label: "Insights" },
] as const;

export function isActiveHref(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Main navigation: a pill group with one ink indicator that slides to the
 * current page. `pathname` is null while the active route is unknown.
 */
export function NavLinks({ pathname }: { pathname: string | null }) {
  // The link just clicked, so the indicator moves on click rather than when
  // the next page arrives. It only counts while we're still on the page it
  // was clicked from; once the URL changes, the real pathname takes over.
  const [clicked, setClicked] = useState<{ href: string; from: string | null } | null>(null);
  const optimisticHref = clicked && clicked.from === pathname ? clicked.href : null;
  const shownHref =
    optimisticHref ?? NAV_ITEMS.find((item) => isActiveHref(pathname, item.href))?.href ?? null;

  const listRef = useRef<HTMLUListElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const placedRef = useRef(false);

  // Position the indicator under the shown link. Written straight to the DOM
  // (not state) so it moves in the same frame, without a re-render.
  useLayoutEffect(() => {
    const list = listRef.current;
    const indicator = indicatorRef.current;
    if (!list || !indicator) return;

    const place = () => {
      const link = shownHref
        ? list.querySelector<HTMLElement>(`a[data-href="${shownHref}"]`)
        : null;
      if (!link) {
        indicator.style.opacity = "0";
        return;
      }
      // First placement jumps into position; only later moves slide.
      if (!placedRef.current) indicator.style.transition = "none";
      // Measured against the list (each <li> is its own positioning context,
      // so offsetLeft would always be 0).
      const x =
        link.getBoundingClientRect().left - list.getBoundingClientRect().left - list.clientLeft;
      indicator.style.width = `${link.offsetWidth}px`;
      indicator.style.transform = `translateX(${x}px)`;
      indicator.style.opacity = "1";
      list.dataset.placed = "";
      if (!placedRef.current) {
        void indicator.offsetWidth; // commit the jump before re-enabling transitions
        indicator.style.transition = "";
        placedRef.current = true;
      }
    };

    place();
    const observer = new ResizeObserver(place);
    observer.observe(list);
    return () => observer.disconnect();
  }, [shownHref]);

  function handleClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
    // New-tab clicks don't navigate this page, so the indicator stays put.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    setClicked({ href, from: pathname });
  }

  return (
    // Phones: full width with equal-width links, so all four fit at 320px.
    <ul
      ref={listRef}
      className="bg-surface relative flex items-center rounded-full p-0.5 shadow-[var(--shadow-soft)] sm:gap-0.5 sm:p-1"
    >
      <span
        ref={indicatorRef}
        aria-hidden
        className="nav-indicator bg-accent absolute top-0.5 bottom-0.5 left-0 rounded-full opacity-0 transition-[transform,width,opacity] duration-[280ms] ease-[var(--ease-in-out)] sm:top-1 sm:bottom-1"
      />
      {NAV_ITEMS.map((item) => {
        const shown = item.href === shownHref;
        return (
          <li key={item.href} className="relative flex-1 sm:flex-none">
            <Link
              href={item.href}
              data-href={item.href}
              aria-current={isActiveHref(pathname, item.href) ? "page" : undefined}
              onClick={(event) => handleClick(event, item.href)}
              className={cn(
                "focus-ring pressable hit-area relative block rounded-full px-1.5 py-1.5 text-center text-sm font-medium whitespace-nowrap sm:px-3.5",
                // Until the sliding indicator is placed (before scripts load), the
                // current link carries its own pill so its light text stays readable.
                shown
                  ? "text-accent-ink bg-accent in-data-placed:bg-transparent"
                  : "text-ink-muted hover:text-ink hover:bg-ink/[0.05]",
              )}
            >
              <PendingShimmer tone={shown ? "light" : "muted"} />
              <span className="relative">{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** A shimmer over a link whose page is still loading; fixed-size, so no layout shift. */
function PendingShimmer({ tone }: { tone: "light" | "muted" }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      data-pending={pending}
      data-tone={tone}
      className="nav-pending pointer-events-none absolute inset-0 rounded-full"
    />
  );
}
