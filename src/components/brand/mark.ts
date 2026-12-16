/**
 * The Weekwrap mark: three ragged lines (the week's messy notes) closed by a
 * check (the report that wraps them up). Drawn on a 64×64 grid; every icon
 * size and the header logo come from these shapes.
 */

export const MARK_VIEWBOX = "0 0 64 64";

export const MARK_COLORS = { tile: "#0e6655", glyph: "#ffffff" } as const;

export const MARK_NOTE_LINES = [
  { x: 12, y: 13, width: 26 },
  { x: 12, y: 25, width: 34 },
  { x: 12, y: 37, width: 16 },
] as const;

export const MARK_NOTE_HEIGHT = 7;
export const MARK_NOTE_OPACITY = 0.6;
export const MARK_CHECK_PATH = "M32 45.5l7 6.5 14-15";
export const MARK_CHECK_WIDTH = 7;

/** The full icon as standalone SVG markup: kept identical to src/app/icon.svg (a test checks). */
export function markSvg({ rounded = true }: { rounded?: boolean } = {}): string {
  const lines = MARK_NOTE_LINES.map(
    (line) =>
      `<rect x="${line.x}" y="${line.y}" width="${line.width}" height="${MARK_NOTE_HEIGHT}" rx="${MARK_NOTE_HEIGHT / 2}"/>`,
  ).join("");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MARK_VIEWBOX}">`,
    `<rect width="64" height="64"${rounded ? ' rx="15"' : ""} fill="${MARK_COLORS.tile}"/>`,
    `<g fill="${MARK_COLORS.glyph}" fill-opacity="${MARK_NOTE_OPACITY}">${lines}</g>`,
    `<path d="${MARK_CHECK_PATH}" fill="none" stroke="${MARK_COLORS.glyph}" stroke-width="${MARK_CHECK_WIDTH}" stroke-linecap="round" stroke-linejoin="round"/>`,
    `</svg>`,
  ].join("");
}
