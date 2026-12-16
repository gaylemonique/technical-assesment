"use client";

import { Moon, Sun } from "lucide-react";
import { useState, useSyncExternalStore, useTransition } from "react";

import { cn } from "@/lib/utils";

import { updateAppearanceAction } from "../actions";
import type { ToggleTheme } from "../schemas";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function systemPrefersDark(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(DARK_QUERY).matches;
}

/** The theme on screen: the saved choice on <html>, else the device's setting. */
function currentTheme(): ToggleTheme {
  const saved = document.documentElement.dataset.theme;
  if (saved === "light" || saved === "dark") return saved;
  return systemPrefersDark() ? "dark" : "light";
}

/** Re-render when the device theme changes or something else sets data-theme. */
function subscribe(onChange: () => void): () => void {
  const media = typeof window.matchMedia === "function" ? window.matchMedia(DARK_QUERY) : null;
  media?.addEventListener("change", onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => {
    media?.removeEventListener("change", onChange);
    observer.disconnect();
  };
}

/**
 * One button that flips between light and dark. The theme changes at once and
 * saves in the background; if the save fails it switches back and says so.
 */
export function ThemeToggle({ className }: { className?: string }) {
  // The server can't know the device theme, so it renders a neutral button.
  const theme = useSyncExternalStore(subscribe, currentTheme, () => null);
  const [status, setStatus] = useState("");
  const [isSaving, startSaving] = useTransition();

  const next: ToggleTheme = theme === "dark" ? "light" : "dark";
  const label = theme === null ? "Switch theme" : `Switch to ${next} theme`;

  function toggle() {
    const root = document.documentElement;
    const previous = root.dataset.theme;
    root.dataset.theme = next;
    setStatus("");
    startSaving(async () => {
      const result = await updateAppearanceAction({ theme: next });
      if (result.ok) {
        setStatus(`${next === "dark" ? "Dark" : "Light"} theme on.`);
        return;
      }
      if (previous === undefined) delete root.dataset.theme;
      else root.dataset.theme = previous;
      setStatus(`Couldn't save the theme. ${result.error.message}`);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        disabled={theme === null}
        aria-label={label}
        title={label}
        aria-busy={isSaving}
        className={cn(
          "focus-ring pressable hit-area bg-surface text-ink-muted hover:text-ink inline-flex size-9 items-center justify-center rounded-full shadow-[var(--shadow-soft)]",
          className,
        )}
      >
        {theme === "dark" ? (
          <Sun aria-hidden className="size-4" />
        ) : (
          <Moon aria-hidden className="size-4" />
        )}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {status}
      </span>
    </>
  );
}
