/**
 * The two inks of the mark on one background: the lead tile's color and the ink the other three tiles take.
 *
 * @since 0.0.1
 */
export interface MarkTone {
  readonly ink: string;
  readonly lead: string;
}

/**
 * One color of the mark, as the brand page lists it.
 *
 * @since 0.0.1
 */
export interface MarkColor {
  readonly hex: string;
  readonly name: string;
  readonly role: string;
}

/**
 * The mark's colors: Tailwind's sky and neutral steps in sRGB, the values the downloadable marks are drawn with.
 *
 * @since 0.0.1
 */
export const MARK_COLORS: {
  readonly neutral50: MarkColor;
  readonly neutral900: MarkColor;
  readonly sky400: MarkColor;
  readonly sky500: MarkColor;
  readonly sky600: MarkColor;
} = {
  neutral50: { hex: "#fafafa", name: "Neutral 50", role: "Ink on dark" },
  neutral900: { hex: "#171717", name: "Neutral 900", role: "Ink on light" },
  sky400: { hex: "#00bcff", name: "Sky 400", role: "Lead tile on dark" },
  sky500: { hex: "#00a6f4", name: "Sky 500", role: "Theme color" },
  sky600: { hex: "#0084d1", name: "Sky 600", role: "Lead tile on light" },
};

/**
 * The mark's colors in the order the brand page lists them.
 *
 * @since 0.0.1
 */
export const MARK_COLOR_LIST: ReadonlyArray<MarkColor> = [
  MARK_COLORS.sky600,
  MARK_COLORS.sky400,
  MARK_COLORS.sky500,
  MARK_COLORS.neutral900,
  MARK_COLORS.neutral50,
];

/**
 * The mark on a light background and on a dark one.
 *
 * @since 0.0.1
 */
export const MARK_TONES: Readonly<Record<"dark" | "light", MarkTone>> = {
  dark: { ink: MARK_COLORS.neutral50.hex, lead: MARK_COLORS.sky400.hex },
  light: { ink: MARK_COLORS.neutral900.hex, lead: MARK_COLORS.sky600.hex },
};

/**
 * The backgrounds the brand page draws the mark on: Neutral 100 and white for light, Neutral 950 for dark.
 *
 * @since 0.0.1
 */
export const MARK_BACKGROUNDS = { dark: "#0a0a0a", light: "#f5f5f5", white: "#ffffff" } as const;

/**
 * The weights the interface sets Inter at, as the type specimen shows them.
 *
 * @since 0.0.1
 */
export const TYPE_WEIGHTS: ReadonlyArray<{ readonly name: string; readonly weight: number }> = [
  { name: "Regular", weight: 400 },
  { name: "Medium", weight: 500 },
  { name: "Semibold", weight: 600 },
];

/**
 * A theme token's value in each color scheme, as the theme file declares it.
 *
 * @since 0.0.1
 */
export interface ThemeTokenValues {
  readonly dark?: string | undefined;
  readonly light?: string | undefined;
}

function declarations(block: string): Map<string, string> {
  const values = new Map<string, string>();

  for (const match of block.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    const [, name, value] = match;

    if (name !== undefined && value !== undefined) {
      values.set(name, value.trim());
    }
  }

  return values;
}

function blockOf(css: string, selector: string): string {
  const start = css.search(new RegExp(`(^|\\n)${selector.replace(".", "\\.")}\\s*\\{`));

  if (start === -1) {
    return "";
  }

  const open = css.indexOf("{", start);
  const close = css.indexOf("}", open);

  return close === -1 ? "" : css.slice(open + 1, close);
}

/**
 * Reads a theme file's tokens: the `:root` block for light and the `.dark` block for dark.
 *
 * @since 0.0.1
 */
export function readThemeTokens(css: string): (name: string) => ThemeTokenValues {
  const light = declarations(blockOf(css, ":root"));
  const dark = declarations(blockOf(css, ".dark"));

  return (name) => ({ dark: dark.get(name) ?? light.get(name), light: light.get(name) });
}
