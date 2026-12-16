import Link from "next/link";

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

/** Presentational nav; `pathname` is null while the active route is unknown. */
export function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    // A soft pill group. Phones: full width with equal-width links, so all four fit at 320px.
    <ul className="bg-surface sm:p-1-[var(--shadow-soft)] flex items-center rounded-full p-0.5 shadow sm:gap-0.5">
      {NAV_ITEMS.map((item) => {
        const active = isActiveHref(pathname, item.href);
        return (
          <li key={item.href} className="flex-1 sm:flex-none">
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "focus-ring pressable hit-area block rounded-full px-1.5 py-1.5 text-center text-sm font-medium whitespace-nowrap sm:px-3.5",
                active
                  ? "bg-ink text-white"
                  : "text-ink-muted hover:bg-surface-muted hover:text-ink",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
