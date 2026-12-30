import type { MarkTone } from "#site/brand";
import { MARK_TONES } from "#site/brand";
import { markTiles } from "#site/mark";
import { WORDMARK } from "#site/wordmark";

/** The units of the mark's grid, which are the pixels of its file. */
const MARK_SIZE = 64;

/** The largest mark, in pixels, that takes the stronger tiles. */
const SMALL_MARK = 32;

interface Placement {
  readonly x: number;
  readonly y: number;
}

function tileElements(tone: MarkTone, isSmall: boolean): ReadonlyArray<string> {
  return markTiles(isSmall).map(({ fill, opacity, x, y }) => {
    const faint = opacity === 1 ? "" : ` fill-opacity="${String(opacity)}"`;

    return `<rect x="${String(x)}" y="${String(y)}" width="24" height="24" rx="6" fill="${tone[fill]}"${faint} />`;
  });
}

/** An SVG document of `body`, one element to a line. */
function svgFile(width: number, height: number, body: ReadonlyArray<string>): string {
  const size = `width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(width)} ${String(height)}"`;

  return `<svg xmlns="http://www.w3.org/2000/svg" ${size} fill="none">\n${body.map((line) => `  ${line}\n`).join("")}</svg>\n`;
}

/**
 * The mark inside another picture, `size` wide and high.
 *
 * @since 0.0.5
 */
export function placedMark(tone: MarkTone, { size, x, y }: Placement & { readonly size: number }): string {
  return `<g transform="translate(${String(x)} ${String(y)}) scale(${String(size / MARK_SIZE)})">${tileElements(tone, size <= SMALL_MARK).join("")}</g>`;
}

/**
 * The wordmark inside another picture, from the start of its baseline.
 *
 * @since 0.0.5
 */
export function placedWordmark(
  { ink, lead }: MarkTone,
  { fontSize, x, y }: Placement & { readonly fontSize: number },
): string {
  const { first, last, unitsPerSize } = WORDMARK;

  return `<g transform="translate(${String(x)} ${String(y)}) scale(${String(fontSize / unitsPerSize)})"><path fill="${ink}" d="${first}" /><path fill="${lead}" d="${last}" /></g>`;
}

/**
 * The mark as an SVG file: the one for 32px and below when `isSmall`, whose faint tiles are stronger.
 *
 * @since 0.0.5
 */
export function markSvg(tone: MarkTone, isSmall = false): string {
  return svgFile(MARK_SIZE, MARK_SIZE, tileElements(tone, isSmall));
}

/**
 * How a lockup sets the wordmark: beside the mark, or under it.
 *
 * @since 0.0.5
 */
export const LOCKUP_LAYOUTS = ["horizontal", "stacked"] as const;

type LockupLayout = (typeof LOCKUP_LAYOUTS)[number];

/**
 * The size of each lockup's file, with some room around the lockup.
 *
 * @since 0.0.5
 */
export const LOCKUP_SIZES: Readonly<Record<LockupLayout, { readonly height: number; readonly width: number }>> = {
  horizontal: { height: 88, width: 306 },
  stacked: { height: 168, width: 240 },
};

/**
 * The mark with its wordmark on no background, as an SVG file that needs no font.
 *
 * @since 0.0.5
 */
export function lockupSvg(tone: MarkTone, layout: LockupLayout): string {
  const { height, width } = LOCKUP_SIZES[layout];

  if (layout === "horizontal") {
    return svgFile(width, height, [
      placedMark(tone, { size: 40, x: 24, y: 24 }),
      placedWordmark(tone, { fontSize: 34, x: 76, y: 57 }),
    ]);
  }

  const fontSize = 28;
  const start = (width - (WORDMARK.width * fontSize) / WORDMARK.unitsPerSize) / 2;

  return svgFile(width, height, [
    placedMark(tone, { size: 72, x: 84, y: 24 }),
    placedWordmark(tone, { fontSize, x: Number(start.toFixed(2)), y: 140 }),
  ]);
}

/**
 * What the logo's menu copies.
 *
 * @since 0.0.5
 */
export type LogoPart = "lockup" | "mark";

/**
 * The file of the brand page that shows the mark, or the horizontal lockup, on a page in `colorScheme`.
 *
 * @since 0.0.5
 */
export function logoSvg(part: LogoPart, colorScheme: keyof typeof MARK_TONES): string {
  const tone = MARK_TONES[colorScheme];

  return part === "mark" ? markSvg(tone) : lockupSvg(tone, "horizontal");
}
