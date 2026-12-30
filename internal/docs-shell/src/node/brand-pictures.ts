import { createRequire } from "node:module";

import { Resvg } from "@resvg/resvg-js";

import { escapeXml } from "#node/escape-xml";
import type { MarkTone } from "#site/brand";
import { LINK_PREVIEW, MARK_BACKGROUNDS, MARK_COLORS, MARK_TONES } from "#site/brand";
import type { SiteId } from "#site/site-origin";
import { productionOrigin } from "#site/site-origin";

/** The two greys of the text on a dark picture: Neutral 400 and Neutral 500. */
const GREY = { body: "#a1a1a1", quiet: "#737373" } as const;

const FONT_STYLE = `<style>text { font-family: "Inter"; }</style>`;

const require = createRequire(import.meta.url);

/** Only these files are loaded, so a picture is the same on every machine. */
const FONT = {
  defaultFontFamily: "Inter",
  fontFiles: [
    require.resolve("@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf"),
    require.resolve("@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf"),
    require.resolve("@expo-google-fonts/inter/800ExtraBold/Inter_800ExtraBold.ttf"),
  ],
  loadSystemFonts: false,
};

/** Draws an SVG at its own size, or at `width` pixels for a screen that shows more of them. */
function renderPng(svg: string, width?: number): Buffer {
  const fitTo = width === undefined ? {} : { fitTo: { mode: "width", value: width } as const };

  return new Resvg(svg, { font: FONT, ...fitTo }).render().asPng();
}

function svgDocument(width: number, height: number, body: string): string {
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

interface MarkPlacement {
  readonly size: number;
  readonly x: number;
  readonly y: number;
}

/** The four tiles on their 64-unit grid; up to 32 px the ink is stronger, or the last tile would not be seen. */
function markTiles(tone: MarkTone, { size, x, y }: MarkPlacement): string {
  const [pair, last] = size <= 32 ? [0.5, 0.25] : [0.4, 0.15];

  return `<g transform="translate(${x} ${y}) scale(${size / 64})">
    <rect x="4" y="4" width="24" height="24" rx="6" fill="${tone.lead}" />
    <rect x="36" y="4" width="24" height="24" rx="6" fill="${tone.ink}" fill-opacity="${pair}" />
    <rect x="4" y="36" width="24" height="24" rx="6" fill="${tone.ink}" fill-opacity="${pair}" />
    <rect x="36" y="36" width="24" height="24" rx="6" fill="${tone.ink}" fill-opacity="${last}" />
  </g>`;
}

interface WordmarkPlacement {
  readonly anchor?: "middle" | "start";
  readonly fontSize: number;
  readonly x: number;
  readonly y: number;
}

function wordmark(tone: MarkTone, { anchor = "start", fontSize, x, y }: WordmarkPlacement): string {
  return `<text x="${x}" y="${y}" font-size="${fontSize}" font-weight="600" letter-spacing="${(-0.02 * fontSize).toFixed(2)}" text-anchor="${anchor}" fill="${tone.ink}">codefast<tspan fill="${tone.lead}">labs</tspan></text>`;
}

/**
 * The mark as `favicon.ico`, at 16, 32 and 48 px: what a reader that knows no SVG icon shows.
 *
 * @since 0.0.4
 */
export function faviconIco(): Buffer {
  const images = [16, 32, 48].map((size) => ({
    png: renderPng(svgDocument(size, size, markTiles(MARK_TONES.light, { size, x: 0, y: 0 }))),
    size,
  }));
  const header = Buffer.alloc(6);

  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  let offset = header.length + 16 * images.length;
  const directory = images.map(({ png, size }) => {
    const entry = Buffer.alloc(16);

    entry.writeUInt8(size, 0);
    entry.writeUInt8(size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;

    return entry;
  });

  return Buffer.concat([header, ...directory, ...images.map(({ png }) => png)]);
}

/**
 * The mark on a dark square of `size` pixels, for a phone's home screen: no round or square mask cuts it.
 *
 * @since 0.0.4
 */
export function appIconPng(size: number): Buffer {
  const mark = 2 * Math.round(size * 0.28125);
  const offset = (size - mark) / 2;

  return renderPng(
    svgDocument(
      size,
      size,
      `<rect width="${size}" height="${size}" fill="${MARK_BACKGROUNDS.dark}" />${markTiles(MARK_TONES.dark, { size: mark, x: offset, y: offset })}`,
    ),
  );
}

/**
 * The mark with its wordmark on no background, in a row or stacked, for a light or a dark page.
 *
 * @since 0.0.4
 */
export function lockupPng(layout: "horizontal" | "stacked", background: keyof typeof MARK_TONES): Buffer {
  const tone = MARK_TONES[background];

  return layout === "horizontal"
    ? renderPng(
        svgDocument(
          340,
          88,
          `${FONT_STYLE}${markTiles(tone, { size: 40, x: 24, y: 24 })}${wordmark(tone, { fontSize: 34, x: 76, y: 57 })}`,
        ),
        680,
      )
    : renderPng(
        svgDocument(
          240,
          168,
          `${FONT_STYLE}${markTiles(tone, { size: 72, x: 84, y: 24 })}${wordmark(tone, { anchor: "middle", fontSize: 28, x: 120, y: 140 })}`,
        ),
        480,
      );
}

/**
 * The banner over the repository's README.
 *
 * @since 0.0.4
 */
export function readmeBannerPng(): Buffer {
  const { ink } = MARK_TONES.dark;

  return renderPng(
    svgDocument(
      1280,
      320,
      `<defs>
      <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="1" fill="${ink}" fill-opacity="0.14" />
      </pattern>
      <radialGradient id="fade" cx="640" cy="0" r="520" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#ffffff" />
        <stop offset="1" stop-color="#000000" />
      </radialGradient>
      <mask id="dotsMask"><rect width="1280" height="320" fill="url(#fade)" /></mask>
      ${FONT_STYLE}
    </defs>
    <rect width="1280" height="320" fill="${MARK_BACKGROUNDS.dark}" />
    <rect width="1280" height="320" fill="url(#dots)" mask="url(#dotsMask)" />
    <rect width="1280" height="4" fill="${MARK_COLORS.sky500.hex}" />
    ${markTiles(MARK_TONES.dark, { size: 112, x: 96, y: 104 })}
    ${wordmark(MARK_TONES.dark, { fontSize: 64, x: 248, y: 158 })}
    <text x="248" y="200" font-size="22" font-weight="500" fill="${GREY.body}">Open-source TypeScript packages for React 19 products, published under <tspan fill="${ink}">@codefast</tspan>.</text>`,
    ),
    2560,
  );
}

/** Breaks a text into lines of up to `length` characters, each as full as it gets: SVG does not wrap. */
function fullLines(text: string, length: number): Array<string> {
  const lines: Array<string> = [];

  for (const word of text.split(/\s+/).filter(Boolean)) {
    const line = lines.at(-1);

    if (line !== undefined && `${line} ${word}`.length <= length) {
      lines[lines.length - 1] = `${line} ${word}`;
    } else {
      lines.push(word);
    }
  }

  return lines;
}

/** As few lines as {@link fullLines} takes, of about the same length, so the last is not one short word. */
function evenLines(text: string, length: number): Array<string> {
  const { length: count } = fullLines(text, length);
  let shorter = length;

  while (shorter > 1 && fullLines(text, shorter - 1).length === count) {
    shorter -= 1;
  }

  return fullLines(text, shorter);
}

/** How many lines of a title fit: one more would lie over the address at the foot of the picture. */
const TITLE_LINES = 3;

function titleLines(title: string, length: number): Array<string> {
  const lines = evenLines(title, length);

  if (lines.length > TITLE_LINES) {
    throw new Error(
      `The link preview has room for ${TITLE_LINES} lines of a home's title, and this one takes ${lines.length}: "${title}"`,
    );
  }

  return lines;
}

/** The title of the hub, its last line in the color of the lead tile. */
function hubText(title: string): string {
  return titleLines(title, 22)
    .map(
      (line, index, { length }) =>
        `<text x="76" y="${282 + index * 90}" font-size="84" font-weight="800" letter-spacing="-2.5" fill="${index === length - 1 ? MARK_TONES.dark.lead : MARK_TONES.dark.ink}">${escapeXml(line)}</text>`,
    )
    .join("");
}

/** The name of a package over the title of its site. */
function packageText(name: string, title: string): string {
  const lines = titleLines(title, 54).map(
    (line, index) =>
      `<text x="80" y="${398 + index * 48}" font-size="36" font-weight="500" fill="${GREY.body}">${escapeXml(line)}</text>`,
  );

  return `<text x="76" y="326" font-size="${name.length > 12 ? 68 : 84}" font-weight="800" letter-spacing="-2" fill="${MARK_TONES.dark.ink}">@codefast/<tspan fill="${MARK_TONES.dark.lead}">${escapeXml(name)}</tspan></text>${lines.join("")}`;
}

/**
 * What {@link linkPreviewPng} draws.
 *
 * @since 0.0.4
 */
export interface LinkPreviewOptions {
  readonly site: SiteId;
  /** The title of the site's home, in the language of the pages the picture goes with. */
  readonly title: string;
}

/**
 * The picture shown beside a link to any page of a site: whose site it is, and what its home opens with. Throws for a
 * title that the picture has no room for.
 *
 * @since 0.0.4
 */
export function linkPreviewPng({ site, title }: LinkPreviewOptions): Buffer {
  const { height, width } = LINK_PREVIEW;
  const sky = MARK_COLORS.sky500.hex;

  return renderPng(
    svgDocument(
      width,
      height,
      `<defs>
      <linearGradient id="night" x1="0" y1="0" x2="${width}" y2="${height}" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#09090b" />
        <stop offset="1" stop-color="#0c1620" />
      </linearGradient>
      <radialGradient id="glow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse"
        gradientTransform="translate(1000 90) rotate(130) scale(620 620)">
        <stop offset="0" stop-color="${sky}" stop-opacity="0.30" />
        <stop offset="1" stop-color="${sky}" stop-opacity="0" />
      </radialGradient>
      ${FONT_STYLE}
    </defs>
    <rect width="${width}" height="${height}" fill="url(#night)" />
    <rect width="${width}" height="${height}" fill="url(#glow)" />
    <rect width="${width}" height="6" fill="${sky}" />
    ${markTiles(MARK_TONES.dark, { size: 40, x: 80, y: 76 })}
    ${wordmark(MARK_TONES.dark, { fontSize: 34, x: 132, y: 108 })}
    ${site === "hub" ? hubText(title) : packageText(site, title)}
    <text x="80" y="566" font-size="24" font-weight="500" fill="${GREY.quiet}">${new URL(productionOrigin(site)).host}</text>`,
    ),
  );
}
