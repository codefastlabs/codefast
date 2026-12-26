import path from "node:path";

import { readFolderMeta } from "#folder-meta";
import type { DocsFixture } from "#tests/support/docs-fixture";
import { writeDocsFixture } from "#tests/support/docs-fixture";

let fixture: DocsFixture;

beforeEach(() => {
  fixture = writeDocsFixture({
    "guides/meta.json": JSON.stringify({ description: "Where to start.", pages: ["first"], title: "Guides" }),
    "guides/first.mdx": "",
    "typo/meta.json": JSON.stringify({ pages: ["first"], titel: "Typo" }),
  });
});

afterEach(() => {
  fixture.remove();
});

describe("readFolderMeta", () => {
  it("reads a folder's title, line and order, and nothing where there is no file", () => {
    expect(readFolderMeta(path.join(fixture.docsDir, "guides"))).toEqual({
      description: "Where to start.",
      pages: ["first"],
      title: "Guides",
    });
    expect(readFolderMeta(fixture.docsDir)).toBeUndefined();
  });

  it("names the file and the fault, from the docs folder when it is told where that is", () => {
    const folder = path.join(fixture.docsDir, "typo");

    expect(() => readFolderMeta(folder, fixture.docsDir)).toThrow(/^typo\/meta\.json:\n.*titel/su);
    expect(() => readFolderMeta(folder)).toThrow(`${folder}/meta.json:`);
  });
});
