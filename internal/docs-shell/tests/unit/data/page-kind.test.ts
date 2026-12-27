import { addressWhere, linkKind, pageEyebrow, pageWhere } from "#data/page-kind";
import { en } from "#messages/en";
import { vi as vietnamese } from "#messages/vi";

describe("pageEyebrow", () => {
  it("names a Diátaxis page by its singular kind", () => {
    expect(pageEyebrow("/guides/how-to/bind", ["Guides", "How-to guides"], en)).toBe("How-to guide");
    expect(pageEyebrow("/guides/tutorials/first", ["Guides", "Tutorials"], en)).toBe("Tutorial");
    expect(pageEyebrow("/guides/explanation/scopes", ["Guides", "Explanation"], en)).toBe("Explanation");
  });

  it("falls back to the folder a page sits in, and to nothing for a top-level page", () => {
    expect(pageEyebrow("/examples/tokens", ["Examples"], en)).toBe("Examples");
    expect(pageEyebrow("/privacy", [], en)).toBeUndefined();
  });
});

describe("pageWhere", () => {
  it("shortens the kind in a ⌘K result and keeps other folders as they are", () => {
    expect(pageWhere("/guides/how-to/bind", ["Guides", "How-to guides"], en)).toBe("Guides · How-to");
    expect(pageWhere("/examples/tokens", ["Examples"], en)).toBe("Examples");
    expect(pageWhere("/privacy", [], en)).toBe("");
  });
});

describe("addressWhere", () => {
  it("places a page of any site by its address, in the language of the words", () => {
    expect(addressWhere("/guides/how-to/bind", en)).toBe("Guides · How-to");
    expect(addressWhere("/guides/how-to/bind", vietnamese)).toBe("Hướng dẫn · Cách làm");
    expect(addressWhere("/examples/basics/03-scopes", vietnamese)).toBe("Ví dụ");
    expect(addressWhere("/api/container", en)).toBe("API");
  });

  it("says nothing of a home, the index of a section and a page outside them", () => {
    expect(addressWhere("/", en)).toBe("");
    expect(addressWhere("/guides", en)).toBe("");
    expect(addressWhere("/privacy", en)).toBe("");
  });
});

describe("linkKind", () => {
  it("names an example by its number, a guide by its kind, and the API reference", () => {
    expect(linkKind("/examples/basics/03-scopes-and-child-containers", en)).toBe("Example 03");
    expect(linkKind("/guides/explanation/choosing-a-scope", en)).toBe("Explanation");
    expect(linkKind("/api/container", en)).toBe("API");
  });

  it("names no other page, and no page on another site", () => {
    expect(linkKind("/guides", en)).toBeUndefined();
    expect(linkKind("/privacy", en)).toBeUndefined();
    expect(linkKind("https://example.com/api/x", en)).toBeUndefined();
  });
});
