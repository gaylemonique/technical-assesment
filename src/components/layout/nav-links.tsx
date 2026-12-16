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
    <ul className="flex flex-wrap items-center gap-1">
      {NAV_ITEMS.map((item) => {
        const active = isActiveHref(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "focus-ring block rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-surface-muted text-ink"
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
