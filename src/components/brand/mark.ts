/**
 * The Weekwrap mark: three faint lines (the week's scattered notes) curve
 * together into one solid bar (the report). Drawn on a 64×64 grid; every icon
 * size and the header logo use these shapes.
 */

export const MARK_VIEWBOX = "0 0 64 64";

/** Black and white only: faint white notes join into one solid white bar (the report). */
export const MARK_COLORS = { tile: "#171717", notes: "#ffffff", report: "#ffffff" } as const;

export const MARK_TILE_RADIUS = 14;

export const MARK_NOTE_PATHS = [
  "M12 19c12 0 14 13 26 13",
  "M12 32h26",
  "M12 45c12 0 14-13 26-13",
] as const;
export const MARK_NOTE_WIDTH = 4.5;
export const MARK_NOTE_OPACITY = 0.55;

export const MARK_REPORT_PATH = "M38 32h14";
export const MARK_REPORT_WIDTH = 9;

/** The full icon as standalone SVG markup: kept identical to src/app/icon.svg (a test checks). */
export function markSvg({ rounded = true }: { rounded?: boolean } = {}): string {
  const radius = rounded ? ` rx="${MARK_TILE_RADIUS}"` : "";
  const notes = MARK_NOTE_PATHS.map((d) => `<path d="${d}"/>`).join("");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MARK_VIEWBOX}">`,
    `<rect width="64" height="64"${radius} fill="${MARK_COLORS.tile}"/>`,
    `<g fill="none" stroke="${MARK_COLORS.notes}" stroke-opacity="${MARK_NOTE_OPACITY}" stroke-width="${MARK_NOTE_WIDTH}" stroke-linecap="round">${notes}</g>`,
    `<path d="${MARK_REPORT_PATH}" stroke="${MARK_COLORS.report}" stroke-width="${MARK_REPORT_WIDTH}" stroke-linecap="round"/>`,
    `</svg>`,
  ].join("");
}
