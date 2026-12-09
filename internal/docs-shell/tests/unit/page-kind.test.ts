import { linkKind, pageEyebrow, pageWhere } from "#page-kind";

describe("pageEyebrow", () => {
  it("names a Diátaxis page by its singular kind", () => {
    expect(pageEyebrow("/guides/how-to/bind", ["Guides", "How-to guides"])).toBe("How-to guide");
    expect(pageEyebrow("/guides/tutorials/first", ["Guides", "Tutorials"])).toBe("Tutorial");
    expect(pageEyebrow("/guides/explanation/scopes", ["Guides", "Explanation"])).toBe("Explanation");
  });

  it("falls back to the folder a page sits in, and to nothing for a top-level page", () => {
    expect(pageEyebrow("/examples/tokens", ["Examples"])).toBe("Examples");
    expect(pageEyebrow("/privacy", [])).toBeUndefined();
  });
});

describe("pageWhere", () => {
  it("shortens the kind in a ⌘K result and keeps other folders as they are", () => {
    expect(pageWhere("/guides/how-to/bind", ["Guides", "How-to guides"])).toBe("Guides · How-to");
    expect(pageWhere("/examples/tokens", ["Examples"])).toBe("Examples");
    expect(pageWhere("/privacy", [])).toBe("");
  });
});

describe("linkKind", () => {
  it("names an example by its number, a guide by its kind, and the API reference", () => {
    expect(linkKind("/examples/basics/03-scopes-and-child-containers")).toBe("Example 03");
    expect(linkKind("/guides/explanation/choosing-a-scope")).toBe("Explanation");
    expect(linkKind("/api/container")).toBe("API");
  });

  it("names no other page, and no page on another site", () => {
    expect(linkKind("/guides")).toBeUndefined();
    expect(linkKind("/privacy")).toBeUndefined();
    expect(linkKind("https://example.com/api/x")).toBeUndefined();
  });
});
