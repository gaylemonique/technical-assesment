import { PALETTES, type DisplayPreferences } from "./schemas";

/**
 * Display preferences are saved in the database, and mirrored into a readable
 * cookie so a tiny inline script can apply them to <html> before first paint:
 * no flash of the wrong text size, and no cookie read (which would make every
 * page dynamic) in the root layout. Pure, so client components can import it.
 */

export const DISPLAY_COOKIE = "weekwrap-display";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export const DISPLAY_COOKIE_OPTIONS = {
  path: "/",
  sameSite: "lax",
  maxAge: ONE_YEAR_SECONDS,
} as const;

/** "dark.large.comfortable.1.ocean": theme, text size, density, reduce motion, palette. */
export function serializeDisplay(prefs: DisplayPreferences): string {
  return `${prefs.theme}.${prefs.textSize}.${prefs.density}.${prefs.reduceMotion ? 1 : 0}.${prefs.palette}`;
}

/** The <html> data attributes for these preferences; defaults add none. */
export function displayAttributes(prefs: DisplayPreferences): Record<string, string | undefined> {
  return {
    theme: prefs.theme === "system" ? undefined : prefs.theme,
    palette: prefs.palette === "mono" ? undefined : prefs.palette,
    textSize: prefs.textSize === "large" ? "large" : undefined,
    density: prefs.density === "comfortable" ? "comfortable" : undefined,
    motion: prefs.reduceMotion ? "reduce" : undefined,
  };
}

/** Applies preferences to the page now (after saving), without a reload. */
export function applyDisplay(prefs: DisplayPreferences): void {
  const { dataset } = document.documentElement;
  for (const [key, value] of Object.entries(displayAttributes(prefs))) {
    if (value === undefined) delete dataset[key];
    else dataset[key] = value;
  }
}

/**
 * Runs in <head> before the body paints. Only ever writes the known values
 * below, whatever the cookie holds.
 */
export const DISPLAY_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )${DISPLAY_COOKIE}=([^;]*)/);if(!m)return;var v=decodeURIComponent(m[1]).split(".");var d=document.documentElement.dataset;if(v[0]==="light"||v[0]==="dark")d.theme=v[0];if(v[1]==="large")d.textSize="large";if(v[2]==="comfortable")d.density="comfortable";if(v[3]==="1")d.motion="reduce";if(${JSON.stringify(PALETTES.filter((p) => p !== "mono"))}.indexOf(v[4])>-1)d.palette=v[4];}catch(e){}})();`;
