import { readFileSync } from "node:fs";

import type { ThemeRegistrationRaw } from "shiki";

import { SHIKI_THEMES } from "#code-theme";

/** WCAG 1.4.3's minimum for body text, which code blocks are. */
const MINIMUM_CONTRAST = 4.5;

/** The theme every docs site loads through the shell's stylesheet. */
const SITE_THEME_CSS = new URL("../../../../packages/ui/src/css/themes/sky.css", import.meta.url);

type Rgb = readonly [number, number, number];

/**
 * The OKLCH value of a custom property inside one block of the theme's CSS.
 */
function oklchToken(css: string, selector: string, property: string): Rgb {
  const block = css.slice(css.indexOf(`${selector} {`));
  const match = new RegExp(`--${property}:\\s*oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)\\)`).exec(block);

  if (match === null) {
    throw new Error(`No --${property} in ${selector}`);
  }

  const [, lightness = "", chroma = "", hue = ""] = match;

  return oklchToRgb(Number(lightness), Number(chroma), Number(hue));
}

/**
 * An OKLCH color as gamma-encoded sRGB channels from 0 to 255, clamped to the gamut.
 */
function oklchToRgb(lightness: number, chroma: number, hue: number): Rgb {
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.396_337_777_4 * a + 0.215_803_757_3 * b) ** 3;
  const m = (lightness - 0.105_561_345_8 * a - 0.063_854_172_8 * b) ** 3;
  const s = (lightness - 0.089_484_177_5 * a - 1.291_485_548 * b) ** 3;
  const linear = [
    4.076_741_662_1 * l - 3.307_711_591_3 * m + 0.230_969_929_2 * s,
    -1.268_438_004_6 * l + 2.609_757_401_1 * m - 0.341_319_396_5 * s,
    -0.004_196_086_3 * l - 0.703_418_614_7 * m + 1.707_614_701 * s,
  ] as const;
  const encode = (channel: number): number => {
    const clamped = Math.min(1, Math.max(0, channel));

    return 255 * (clamped <= 0.003_130_8 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055);
  };

  return [encode(linear[0]), encode(linear[1]), encode(linear[2])];
}

function hexToRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1, 7), 16);

  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** `color` at `alpha` over `under`, mixed in gamma-encoded sRGB as browsers composite. */
function composite(color: Rgb, alpha: number, under: Rgb): Rgb {
  const mix = (index: 0 | 1 | 2): number => alpha * color[index] + (1 - alpha) * under[index];

  return [mix(0), mix(1), mix(2)];
}

function relativeLuminance(rgb: Rgb): number {
  const linear = (channel: number): number => {
    const value = channel / 255;

    return value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };

  return 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2]);
}

function contrast(first: Rgb, second: Rgb): number {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].toSorted((x, y) => y - x);

  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
}

/** Every color the theme can draw text in: its default foreground and each token rule's. */
function textColors(theme: ThemeRegistrationRaw): Array<string> {
  const colors = new Set<string>();

  if (theme.colors?.["editor.foreground"] !== undefined) {
    colors.add(theme.colors["editor.foreground"].toLowerCase());
  }

  for (const rule of theme.tokenColors ?? []) {
    if (rule.settings.foreground !== undefined) {
      colors.add(rule.settings.foreground.toLowerCase());
    }
  }

  return [...colors];
}

const css = readFileSync(SITE_THEME_CSS, "utf8");

// A code frame is `bg-muted/50`, so on any shell surface between the page background and `muted` it lies between the
// frame over the page and `muted` itself; both bounds are measured.
const schemes = (["light", "dark"] as const).map((scheme) => {
  const selector = scheme === "light" ? ":root" : ".dark";
  const background = oklchToken(css, selector, "background");
  const muted = oklchToken(css, selector, "muted");

  return {
    scheme,
    surfaces: { frame: composite(muted, 0.5, background), muted },
    theme: SHIKI_THEMES[scheme],
  };
});

describe("SHIKI_THEMES", () => {
  it.each(schemes)("draws every $scheme token color at 4.5:1 or more on a code frame", ({ surfaces, theme }) => {
    const failures = textColors(theme).flatMap((color) =>
      Object.entries(surfaces)
        .map(([surface, rgb]) => ({ color, ratio: contrast(hexToRgb(color), rgb), surface }))
        .filter(({ ratio }) => ratio < MINIMUM_CONTRAST)
        .map(({ ratio, surface }) => `${color} on ${surface}: ${ratio.toFixed(2)}:1`),
    );

    expect(textColors(theme).length).toBeGreaterThan(5);
    expect(failures).toEqual([]);
  });
});
