// @vitest-environment node
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { Resvg } from "@resvg/resvg-js";

import { appIconPng, brandFiles, faviconIco, linkPreviewPng } from "#node/brand-pictures";
import { LINK_PREVIEW } from "#site/brand";
import { logoSvg } from "#site/brand-files";
import { BRAND_PICTURES, SMALL_MARK_FILES } from "#site/brand-pictures";
import { WORDMARK } from "#site/wordmark";

const PUBLIC_DIR = path.resolve(import.meta.dirname, "../../../../../apps/hub/public");

/** The width and height a PNG states in its first chunk. */
function pngSize(png: Buffer): [width: number, height: number] {
  expect(png.toString("latin1", 1, 4)).toBe("PNG");

  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

describe("the pictures a site has beside its pages", () => {
  it("has the mark in favicon.ico at the three sizes a browser asks for", () => {
    const ico = faviconIco();
    const images = [0, 1, 2].map((index) => {
      const entry = 6 + index * 16;
      const start = ico.readUInt32LE(entry + 12);

      return { said: ico.readUInt8(entry), size: pngSize(ico.subarray(start, start + ico.readUInt32LE(entry + 8))) };
    });

    expect(ico.readUInt16LE(4)).toBe(images.length);
    expect(images).toEqual([16, 32, 48].map((size) => ({ said: size, size: [size, size] })));
  });

  it("draws an app icon at the size asked for", () => {
    expect(pngSize(appIconPng(180))).toEqual([180, 180]);
  });

  it("draws the link preview of the hub and of a package at the size the page states, whatever the title holds", () => {
    const { height, width } = LINK_PREVIEW;

    expect(pngSize(linkPreviewPng({ site: "hub", title: "Packages, built as one set." }))).toEqual([width, height]);
    expect(pngSize(linkPreviewPng({ site: "di", title: 'Types & "tokens" <checked>' }))).toEqual([width, height]);
    expect(pngSize(linkPreviewPng({ site: "di", title: "Injection" }))).toEqual([width, height]);
  });

  it("refuses a title whose last line would lie over the address", () => {
    const three = "Open-source TypeScript packages, each useful on its own.";

    expect(() => linkPreviewPng({ site: "hub", title: three })).not.toThrow();
    expect(() => linkPreviewPng({ site: "hub", title: `${three} Install one.` })).toThrow(/room for 3 lines/);
    expect(() => linkPreviewPng({ site: "di", title: `${three} `.repeat(2) })).not.toThrow();
    expect(() => linkPreviewPng({ site: "di", title: `${three} `.repeat(3) })).toThrow(/room for 3 lines/);
  });
});

describe("the files of the logo", () => {
  const files = brandFiles();

  it("are in the hub as the shell draws them", () => {
    const drawings = [...files].filter(([, content]) => typeof content === "string");

    expect(drawings).toHaveLength(10);
    // Draw them again with `pnpm --filter @apps/hub generate:brand`.
    expect(drawings.map(([name]) => [name, readFileSync(path.join(PUBLIC_DIR, name), "utf8")])).toEqual(drawings);
  });

  it("hold every file that the brand page hands over", () => {
    const offered = [...Object.values(BRAND_PICTURES).flat(), { files: SMALL_MARK_FILES }]
      .flatMap((picture) => picture.files)
      .map((file) => file.path.slice(1));

    expect(offered.filter((name) => !files.has(name))).toEqual([]);
  });

  it("are what the logo's menu copies", () => {
    expect(logoSvg("mark", "light")).toBe(files.get("brand/mark.svg"));
    expect(logoSvg("mark", "dark")).toBe(files.get("brand/mark-dark.svg"));
    expect(logoSvg("lockup", "light")).toBe(files.get("brand/lockup-horizontal.svg"));
    expect(logoSvg("lockup", "dark")).toBe(files.get("brand/lockup-horizontal-dark.svg"));
  });

  it("have one ink that a page can set, and that is black without one", () => {
    const mono = files.get("brand/mark-mono.svg");

    expect(mono).toContain('fill="currentColor"');
    expect(mono).not.toMatch(/\bcolor=/);
  });
});

describe("the outlines of the wordmark", () => {
  /** The wordmark as resvg outlines it from the font, a path for each of its two colors. */
  function outline(anchor: "middle" | "start"): Array<string> {
    const { resolve } = createRequire(import.meta.url);
    const size = WORDMARK.unitsPerSize;
    const text = `<text font-family="Inter" font-size="${String(size)}" font-weight="600" letter-spacing="${String(Math.round(-0.02 * size))}" text-anchor="${anchor}">codefast<tspan fill="red">labs</tspan></text>`;
    const drawing = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="20000" height="4096">${text}</svg>`, {
      font: {
        fontFiles: [resolve("@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf")],
        loadSystemFonts: false,
      },
    }).toString();

    return [...drawing.matchAll(/ d="([^"]+)"/g)].map(([, path = ""]) =>
      path
        .replaceAll(/-?[\d.]+/g, (number) => String(Math.round(Number(number))))
        .replaceAll(/ ?([A-Z]) ?/g, "$1")
        .replaceAll(" -", "-")
        .trim(),
    );
  }

  it("are those that Inter Semibold has", () => {
    expect(outline("start")).toEqual([WORDMARK.first, WORDMARK.last]);
  });

  it("run as wide as they say, which centers them under the mark", () => {
    const startOf = ([first = ""]: ReadonlyArray<string>): number => Number(/-?\d+/.exec(first)?.[0]);

    expect(2 * (startOf(outline("start")) - startOf(outline("middle")))).toBe(WORDMARK.width);
  });
});
