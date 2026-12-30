import { appIconPng, faviconIco, linkPreviewPng } from "#node/brand-pictures";
// @vitest-environment node
import { LINK_PREVIEW } from "#site/brand";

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
