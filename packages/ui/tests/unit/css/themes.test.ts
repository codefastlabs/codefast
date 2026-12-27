import { readdirSync } from "node:fs";
import { join } from "node:path";

import { contrastRatio, mixOklab, readPalette, tintOver } from "#tests/unit/support/contrast";
import type { ColorScheme, Oklab } from "#tests/unit/support/contrast";

const themesDirectory = join(import.meta.dirname, "../../../src/css/themes");
const palettes = readdirSync(themesDirectory)
  .filter((file) => file.endsWith(".css"))
  .map((file) => file.replace(/\.css$/, ""));
const schemes: Array<ColorScheme> = ["light", "dark"];

// Headroom for the browser's 8-bit channel rounding, which this float math skips.
const margin = 0.05;
const textMinimum = 4.5 + margin;
const graphicMinimum = 3 + margin;

interface Pair {
  ground: (token: (name: string) => Oklab) => Oklab;
  ink: (token: (name: string) => Oklab) => Oklab;
  minimum: number;
  name: string;
}

/** Builds a pair of two plain tokens. */
function tokenPair(ink: string, ground: string, minimum: number, role: string): Pair {
  return {
    ground: (token) => token(ground),
    ink: (token) => token(ink),
    minimum,
    name: `${ink} on ${ground} (${role})`,
  };
}

const pairs: Array<Pair> = [
  ...["--background", "--muted"].map((ground) => tokenPair("--foreground", ground, textMinimum, "text")),
  ...["--card", "--popover", "--secondary", "--accent", "--sidebar", "--sidebar-accent"].map((ground) =>
    tokenPair(`${ground}-foreground`, ground, textMinimum, "text on its own fill"),
  ),
  tokenPair("--primary-foreground", "--primary", textMinimum, "default Button"),
  {
    // Mirrors `--color-primary-hover`, the hover fill of the default Button, Badge link and Bubble.
    ground: (token) => mixOklab(token("--primary"), token("--foreground"), 0.2),
    ink: (token) => token("--primary-foreground"),
    minimum: textMinimum,
    name: "--primary-foreground on the default Button's hover fill",
  },
  ...["--background", "--card", "--popover"].map((ground) =>
    tokenPair("--primary", ground, textMinimum, "text-primary and link Button"),
  ),
  ...["--background", "--card", "--popover", "--muted"].map((ground) =>
    tokenPair("--muted-foreground", ground, textMinimum, "secondary text"),
  ),
  ...["--background", "--card", "--popover"].map((ground): Pair => ({
    // Mirrors `bg-input/30`, the fill of a CommandInput, and of every field in dark.
    ground: (token) => tintOver(token("--input"), token("--input").alpha * 0.3, token(ground)),
    ink: (token) => token("--muted-foreground"),
    minimum: textMinimum,
    name: `--muted-foreground on the fill of a field over ${ground} (placeholder)`,
  })),
  tokenPair("--sidebar-primary-foreground", "--sidebar-primary", textMinimum, "sidebar primary"),
  ...["--background", "--card", "--popover", "--muted", "--sidebar"].map((ground) =>
    tokenPair("--ring", ground, graphicMinimum, "focus outline"),
  ),
  tokenPair("--sidebar-ring", "--sidebar", graphicMinimum, "sidebar focus ring"),
  ...["--background", "--card", "--popover"].map((ground) =>
    tokenPair("--destructive", ground, textMinimum, "error text and destructive focus outline"),
  ),
  ...["--success", "--warning"].flatMap((status) => [
    tokenPair(`${status}-foreground`, status, textMinimum, "status fill"),
    ...["--background", "--card", "--popover"].map((ground) => tokenPair(status, ground, textMinimum, "status text")),
  ]),
];

/** The pairs a viewer who asks for more contrast is owed on top of the rest. */
const moreContrastPairs: Array<Pair> = ["--background", "--card", "--popover", "--sidebar"].map((ground) =>
  tokenPair("--control", ground, graphicMinimum, "form control border"),
);

/** The shares of a status color its tinted fill uses, at rest and hovered, as the destructive Button, Badge and Bubble do. */
const statusTints: Record<ColorScheme, Array<number>> = { dark: [0.2, 0.25], light: [0.1, 0.15] };

/** Builds the pairs of each status color as text on its own tint over each ground, for one scheme's tints. */
function statusTintPairs(scheme: ColorScheme): Array<Pair> {
  return ["--destructive", "--success", "--warning"].flatMap((status) =>
    statusTints[scheme].flatMap((share) =>
      ["--background", "--card", "--popover"].map((ground) => ({
        ground: (token) => tintOver(token(status), share, token(ground)),
        ink: (token) => token(status),
        minimum: textMinimum,
        name: `${status} on its ${share * 100}% tint over ${ground} (tinted status fill)`,
      })),
    ),
  );
}

describe.each(palettes)("%s palette", (palette) => {
  describe.each(schemes)("%s", (scheme) => {
    const token = readPalette(join(themesDirectory, `${palette}.css`), scheme, "no-preference");
    const moreContrastToken = readPalette(join(themesDirectory, `${palette}.css`), scheme, "more");

    test.each([...pairs, ...statusTintPairs(scheme)])("$name meets $minimum:1", ({ ground, ink, minimum }) => {
      expect(contrastRatio(ink(token), ground(token))).toBeGreaterThanOrEqual(minimum);
    });

    test.each(moreContrastPairs)("$name meets $minimum:1 under prefers-contrast: more", ({ ground, ink, minimum }) => {
      expect(contrastRatio(ink(moreContrastToken), ground(moreContrastToken))).toBeGreaterThanOrEqual(minimum);
    });
  });
});
