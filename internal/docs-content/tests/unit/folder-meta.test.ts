import path from "node:path";

import { readFolderMeta, readFolderWords } from "#folder-meta";
import type { DocsFixture } from "#tests/support/docs-fixture";
import { writeDocsFixture } from "#tests/support/docs-fixture";

let fixture: DocsFixture;

beforeEach(() => {
  fixture = writeDocsFixture({
    "en/guides/meta.json": JSON.stringify({ description: "Where to start.", pages: ["first"], title: "Guides" }),
    "en/guides/first.mdx": "",
    "en/typo/meta.json": JSON.stringify({ pages: ["first"], titel: "Typo" }),
    "vi/guides/meta.json": JSON.stringify({ title: "Hướng dẫn" }),
  });
});

afterEach(() => {
  fixture.remove();
});

describe("readFolderMeta", () => {
  it("reads a folder's title, line and order, and nothing where there is no file", () => {
    expect(readFolderMeta(path.join(fixture.docsDir, "en/guides"))).toEqual({
      description: "Where to start.",
      pages: ["first"],
      title: "Guides",
    });
    expect(readFolderMeta(fixture.docsDir)).toBeUndefined();
  });

  it("names the file and the fault, from the docs folder when it is told where that is", () => {
    const folder = path.join(fixture.docsDir, "en/typo");

    expect(() => readFolderMeta(folder, fixture.docsDir)).toThrow(/^en\/typo\/meta\.json:\n.*titel/su);
    expect(() => readFolderMeta(folder)).toThrow(`${folder}/meta.json:`);
  });
});

describe("readFolderWords", () => {
  it("reads a translated folder's title and line, and refuses an order, which is the English folder's", () => {
    expect(readFolderWords(path.join(fixture.docsDir, "vi/guides"))).toEqual({ title: "Hướng dẫn" });
    expect(readFolderWords(path.join(fixture.docsDir, "vi"))).toBeUndefined();
    expect(() => readFolderWords(path.join(fixture.docsDir, "en/guides"), fixture.docsDir)).toThrow(
      /^en\/guides\/meta\.json:\n.*pages/su,
    );
  });
});
