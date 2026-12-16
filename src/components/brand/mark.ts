/**
 * The Weekwrap mark: a W made from one strip of paper folded four times,
 * the week folded up into something you can hand over. Front faces are
 * paper, back faces are the accent, so each fold reads as a turn of the strip.
 * Drawn on a 64×64 grid; every icon size and the header logo use these shapes.
 */

export const MARK_VIEWBOX = "0 0 64 64";

/** Ink and paper are the app's own text and page colors; mint is its dark-mode accent. */
export const MARK_COLORS = { tile: "#17201d", front: "#f6f7f5", back: "#6cc8b1" } as const;

export const MARK_TILE_RADIUS = 12;

/** Left to right. Folds sit on the horizontal edges where two faces meet. */
export const MARK_FACES = [
  { d: "M5 14h11l12 36H17z", side: "front" },
  { d: "M17 50h11l9.5-26h-11z", side: "back" },
  { d: "M26.5 24h11L47 50H36z", side: "front" },
  { d: "M36 50h11l12-36H48z", side: "back" },
] as const;

/** The full icon as standalone SVG markup: kept identical to src/app/icon.svg (a test checks). */
export function markSvg({ rounded = true }: { rounded?: boolean } = {}): string {
  const radius = rounded ? ` rx="${MARK_TILE_RADIUS}"` : "";
  const faces = MARK_FACES.map((face) => `<path d="${face.d}" fill="${MARK_COLORS[face.side]}"/>`);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MARK_VIEWBOX}">`,
    `<rect width="64" height="64"${radius} fill="${MARK_COLORS.tile}"/>`,
    ...faces,
    `</svg>`,
  ].join("");
}
