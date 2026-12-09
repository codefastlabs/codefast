import { pageEyebrow, pageWhere } from "#page-kind";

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
