import { existsSync } from "node:fs";
import path from "node:path";

import { checkDocs } from "#check";
import type { DocsFixture } from "#tests/support/docs-fixture";
import { BUTTON_DEMO, meta, page, writeDocsFixture } from "#tests/support/docs-fixture";
import { ENGLISH, IN_ENGLISH, VIETNAMESE } from "#tests/support/words";
import type { DocsContentOptions } from "#vite-plugin";

let fixture: DocsFixture | undefined;

afterEach(() => {
  fixture?.remove();
  fixture = undefined;
});

/** What is wrong with the pages of a docs folder that holds `files`, each page named by its path in the folder. */
async function check(
  files: Readonly<Record<string, string>>,
  options: Partial<DocsContentOptions> = {},
): Promise<Array<string>> {
  fixture = writeDocsFixture(files);

  const { docsDir, root } = fixture;
  const examples = path.join(root, "examples");
  const problems = await checkDocs({
    docsDir,
    examplesDir: existsSync(examples) ? examples : undefined,
    languages: IN_ENGLISH,
    repoRoot: root,
    ...options,
  });

  return problems.map((problem) => problem.replaceAll(`${docsDir}${path.sep}`, ""));
}

const EXAMPLE = { "../examples/01-one/main.ts": "export {};\n", "../examples/01-one/output.txt": "one\n" };

describe("checkDocs", () => {
  it("finds nothing wrong with pages that name only what is there", async () => {
    const problems = await check(
      {
        ...EXAMPLE,
        "demos/button-demo.tsx": BUTTON_DEMO,
        "en/index.mdx": page("{{components}} components", '<ComponentPreview name="button-demo" />\n\n[Box](/api/box)'),
        "en/meta.json": meta(["one"]),
        "en/one.mdx": page("One", '<Example name="01-one" />\n\n[Home](/)'),
      },
      { generatedPages: ["/api/box"], languages: { en: { facts: { components: "68" }, words: ENGLISH } } },
    );

    expect(problems).toEqual([]);
  });

  it("names every wrong page at once, and what is wrong with it", async () => {
    const problems = await check({
      ...EXAMPLE,
      "en/demo.mdx": page("Demo", '<ComponentPreview name="nope-demo" />'),
      "demos/button-demo.tsx": BUTTON_DEMO,
      "en/example.mdx": page("Example", '<Example name="02-two" />'),
      "en/guides/home.mdx": page("Home", "<Setup />"),
      "en/guides/meta.json": meta(["home"], "Guides"),
      "en/line.mdx": page("Line", "<Callout>On the line of its tag.</Callout>"),
      "en/link.mdx": page("Link", "[Nowhere](/nowhere)"),
      "en/meta.json": meta(["demo", "example", "guides", "line", "link", "region", "right", "tag"]),
      "en/region.mdx": page("Region", '<ComponentSource name="button-demo" region="nope" />'),
      "en/right.mdx": page("Right"),
      "en/tag.mdx": page("Tag", "<Unknown />"),
    });

    expect(problems).toEqual([
      'en/demo.mdx:6:1-6:38: <ComponentPreview name="nope-demo"> matches no demo file',
      'en/example.mdx:6:1-6:26: <Example name="02-two"> matches no example folder',
      "en/guides/home.mdx:6:1-6:10: <Setup> sits only on a home or a standalone page, right in the folder of its language",
      "en/line.mdx:6:1-6:43: <Callout> sits on its own block line, not inside a paragraph",
      "en/link.mdx:6:1-6:20: A link to `/nowhere` matches no page on this site",
      'en/region.mdx: Demo file "button-demo" has no region "nope" (// #region nope … // #endregion)',
      "en/tag.mdx:6:1-6:12: Unknown tag <Unknown>; docs pages use only the tag vocabulary",
    ]);
  });

  it("holds a translation to the rules of a page and to the outline of its English one", async () => {
    const files = {
      "en/guides/first.mdx": page("First", "## One of {{count}}\n\n[Home](/)"),
      "en/guides/meta.json": meta(["first"], "Guides"),
      "en/index.mdx": page("Home", "<ConsentFigure />"),
      "en/meta.json": meta(["guides"]),
      "vi/guides/first.mdx": page("Trang đầu", "## Một trong {{count}}\n\n[Trang chủ](/)"),
      "vi/guides/meta.json": JSON.stringify({ title: "Hướng dẫn" }),
      "vi/index.mdx": page("Trang chủ", "<ConsentFigure />"),
    };
    const options = {
      languages: {
        en: { facts: { count: "two" }, words: ENGLISH },
        vi: { facts: { count: "hai" }, words: VIETNAMESE },
      },
    };

    expect(await check(files, options)).toEqual([]);
    fixture?.remove();
    expect(
      await check(
        {
          ...files,
          "vi/guides/first.mdx": page("Trang đầu", "[Trang chủ](/nowhere)"),
          "vi/index.mdx": page("Trang chủ", "<ConsentFigure />\n\n## Thêm"),
        },
        options,
      ),
    ).toEqual([
      "vi/index.mdx:8:1-8:8: The English page ends before a level 2 heading",
      "vi/guides/first.mdx:6:1-6:22: A link to `/nowhere` matches no page on this site",
    ]);
  });

  it("names a page whose props the API reference lacks", async () => {
    const problems = await check(
      {
        "en/components/box.mdx": page("Box", '<Props pick="Box: label" />'),
        "en/components/meta.json": meta(["box"], "Components"),
        "en/meta.json": meta(["components"]),
      },
      { apiPages: () => Promise.resolve([]) },
    );

    expect(problems).toEqual(['en/components/box.mdx: <Props> on /components/box needs an API page "box"']);
  });

  it("gives the reason why the API reference cannot be read", async () => {
    const problems = await check(
      { "en/a.mdx": page("A"), "en/meta.json": meta(["a"]) },
      { apiPages: () => Promise.reject(new Error('"Box" is on no page')) },
    );

    expect(problems).toEqual(['"Box" is on no page']);
  });
});
