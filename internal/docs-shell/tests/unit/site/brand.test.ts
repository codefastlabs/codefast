import { readFileSync } from "node:fs";
import path from "node:path";

import { MARK_COLORS, MARK_TONES, readThemeTokens } from "#site/brand";

const BRAND_DIR = path.resolve(import.meta.dirname, "../../../../../apps/hub/public/brand");

function fills(file: string): Array<string> {
  return [...readFileSync(path.join(BRAND_DIR, file), "utf8").matchAll(/fill="(#[0-9a-f]{6})"/gi)].map((match) =>
    (match[1] ?? "").toLowerCase(),
  );
}

describe("the downloadable marks", () => {
  it("are drawn with the colors the brand page lists", () => {
    expect(fills("mark.svg")).toEqual([MARK_TONES.light.lead, ...Array<string>(3).fill(MARK_TONES.light.ink)]);
    expect(fills("mark-dark.svg")).toEqual([MARK_TONES.dark.lead, ...Array<string>(3).fill(MARK_TONES.dark.ink)]);
  });

  it("pair each lead with the ink of its background", () => {
    expect(MARK_TONES.light).toEqual({ ink: MARK_COLORS.neutral900.hex, lead: MARK_COLORS.sky600.hex });
    expect(MARK_TONES.dark).toEqual({ ink: MARK_COLORS.neutral50.hex, lead: MARK_COLORS.sky400.hex });
  });
});

describe("readThemeTokens", () => {
  const token = readThemeTokens(`
:root {
  --primary: oklch(0.5 0.1 240);
  --radius: 0.625rem;
}

.dark {
  --primary: oklch(0.7 0.1 240);
}
`);

  it("reads a token from the light and the dark block", () => {
    expect(token("primary")).toEqual({ dark: "oklch(0.7 0.1 240)", light: "oklch(0.5 0.1 240)" });
  });

  it("falls back to the light value when the dark block leaves a token out", () => {
    expect(token("radius")).toEqual({ dark: "0.625rem", light: "0.625rem" });
    expect(token("missing")).toEqual({ dark: undefined, light: undefined });
  });

  it("reads the theme the brand page shows", () => {
    const css = readFileSync(
      path.resolve(import.meta.dirname, "../../../../../packages/ui/src/css/themes/sky.css"),
      "utf8",
    );

    expect(readThemeTokens(css)("primary").light).toMatch(/^oklch\(/);
    expect(readThemeTokens(css)("primary").dark).toMatch(/^oklch\(/);
  });
});
