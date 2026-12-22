import { thumbnailScale } from "#components/demo-thumbnail";

vi.mock("virtual:docs-content/pages", () => ({ demos: {}, manifest: { pages: [], tree: [] }, pages: {} }));

describe("thumbnailScale", () => {
  it("keeps a demo that fits a little under its size, and shrinks one that does not until all of it fits", () => {
    expect(thumbnailScale({ height: 100, width: 200 }, { height: 152, width: 300 })).toBe(0.9);
    expect(thumbnailScale({ height: 304, width: 200 }, { height: 152, width: 300 })).toBe(0.5);
    expect(thumbnailScale({ height: 100, width: 600 }, { height: 152, width: 300 })).toBe(0.5);
    expect(thumbnailScale({ height: 0, width: 0 }, { height: 152, width: 300 })).toBe(0.9);
  });
});
