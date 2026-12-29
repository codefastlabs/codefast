import path from "node:path";

import type { Root } from "mdast";
import { unified } from "unified";
import { VFile } from "vfile";

import { headingId } from "#headings";
import { remarkOutline } from "#outline";
import { parseSource } from "#parse-page";
import type { DocsFixture } from "#tests/support/docs-fixture";
import { page, writeDocsFixture } from "#tests/support/docs-fixture";
import { IN_BOTH } from "#tests/support/words";

const ENGLISH = [
  '<Section href="/guides/first" label="More of it" title="Coming from elsewhere">',
  "",
  "### What's new?",
  "",
  "</Section>",
  "",
  '<Callout type="warning">',
  "  It works.",
  "</Callout>",
  "",
  "```ts",
  "const a = 1;",
  "```",
].join("\n");

const VIETNAMESE = [
  '<Section title="Đến từ nơi khác" label="Xem thêm" href="/guides/first">',
  "",
  "### Có gì mới?",
  "",
  "</Section>",
  "",
  "Một đoạn mà trang tiếng Anh không có.",
  "",
  '<Callout type="warning">',
  "  Chạy được.",
  "</Callout>",
  "",
  "```ts",
  "const a = 1;",
  "```",
].join("\n");

let fixture: DocsFixture | undefined;

afterEach(() => {
  fixture?.remove();
  fixture = undefined;
});

/** The tree of a translated page after the plugin, beside the English page it translates. */
async function outline(body: string, onDependency?: (source: string, file: string) => void): Promise<Root> {
  fixture = writeDocsFixture({ "en/index.mdx": page("Home", ENGLISH) });

  const { docsDir } = fixture;
  const file = new VFile({ path: path.join(docsDir, "vi/index.mdx"), value: page("Trang chủ", body) });
  const tree = parseSource(file);

  await unified().use(remarkOutline, { docsDir, languages: IN_BOTH, onDependency }).run(tree, file);

  return tree;
}

describe("remarkOutline", () => {
  it("accepts other words in the same outline, and gives each heading the id of its English one", async () => {
    const [, section] = (await outline(VIETNAMESE)).children;

    if (section?.type !== "mdxJsxFlowElement") {
      throw new Error("expected the section first");
    }

    const [heading] = section.children;

    expect(headingId(section)).toBe("coming-from-elsewhere");
    expect(heading?.type === "heading" ? headingId(heading) : undefined).toBe("whats-new");
  });

  it("names the English page of a translation, so an edit of it compiles both", async () => {
    const onDependency = vi.fn<(source: string, file: string) => void>();

    await outline(VIETNAMESE, onDependency);

    expect(
      onDependency.mock.calls.map((files) => files.map((file) => path.relative(fixture?.docsDir ?? "", file))),
    ).toEqual([["en/index.mdx", "vi/index.mdx"]]);
  });

  it.each([
    [
      "a heading at another level",
      ["### Có gì", "## Có gì"],
      "The English page has a level 3 heading here, not a level 2 heading",
    ],
    [
      "a prop that holds no words",
      ['type="warning"', 'type="note"'],
      'The English page has <Callout type="warning"> here, not <Callout type="note">',
    ],
    [
      "a link in a tag to another page",
      ['href="/guides/first"', 'href="/guides/second"'],
      'The English page has <Section href="/guides/first" label title> here, not <Section href="/guides/second" label title>',
    ],
    [
      "a prop left out",
      [' label="Xem thêm"', ""],
      'The English page has <Section href="/guides/first" label title> here, not <Section href="/guides/first" title>',
    ],
    [
      "other code",
      ["const a = 1;", "const a = 2;"],
      "This code is not the English page's; code stays the same in every language",
    ],
    [
      "code in another language",
      ["```ts", "```js"],
      "This code is not the English page's; code stays the same in every language",
    ],
    [
      "a part the English page lacks",
      ["const a = 1;\n```", "const a = 1;\n```\n\n## Thêm"],
      "The English page ends before a level 2 heading",
    ],
    [
      "a part left out at the end",
      ["\n```ts\nconst a = 1;\n```", ""],
      "The English page goes on after this with a code block",
    ],
  ])("fails %s", async (_case, [written = "", instead = ""], message) => {
    expect(VIETNAMESE).toContain(written);

    await expect(outline(VIETNAMESE.replace(written, () => instead))).rejects.toThrow(message);
  });

  it("points at the place that is not as the English page has it", async () => {
    await expect(outline(VIETNAMESE.replace("### Có", "## Có"))).rejects.toMatchObject({ line: 8 });
  });

  it("fails a translation that names the exports it is about, which its English page does", async () => {
    fixture = writeDocsFixture({ "en/index.mdx": page("Home") });

    const { docsDir } = fixture;
    const value = "---\ntitle: Trang chủ\ndescription: Về nó.\napis: [createThing]\n---\n";
    const file = new VFile({ path: path.join(docsDir, "vi/index.mdx"), value });
    const processor = unified().use(remarkOutline, { docsDir, languages: IN_BOTH });

    await expect(processor.run(parseSource(file), file)).rejects.toThrow("takes its `apis` from the English page");
  });
});
