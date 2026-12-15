import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import remarkStringify from "remark-stringify";
import { unified } from "unified";
import { VFile } from "vfile";

import { applyFacts, countWord, fillFacts } from "#facts";
import type { DocsFacts } from "#facts";

describe("fillFacts", () => {
  it("fills every {{name}} the facts hold, spaces inside the braces allowed", () => {
    expect(
      fillFacts("{{components}} components, {{ palettes }} palettes", { components: "68", palettes: "22" }),
    ).toEqual({ text: "68 components, 22 palettes" });
  });

  it("leaves text without a fact untouched", () => {
    expect(fillFacts("No facts here.", {})).toEqual({ text: "No facts here." });
  });

  it("names the first fact the site does not compute", () => {
    expect(fillFacts("{{components}} and {{themes}}", { components: "68" }).missing).toBe("themes");
  });
});

describe("capitalized facts", () => {
  it("capitalizes a fact named with a capital first letter", () => {
    expect(fillFacts("{{Paths}} ways in", { paths: "three" })).toEqual({ text: "Three ways in" });
  });
});

describe("countWord", () => {
  it("writes counts up to ten in words and larger ones in digits", () => {
    expect([countWord(3), countWord(10), countWord(22)]).toEqual(["three", "ten", "22"]);
  });
});

describe("applyFacts", () => {
  function filled(markdown: string, facts: DocsFacts = {}): string {
    const file = new VFile({ path: "index.mdx", value: markdown });
    const tree = unified().use(remarkParse).use(remarkMdx).parse(file);

    applyFacts(tree, file, facts);

    return unified().use(remarkMdx).use(remarkStringify).stringify(tree);
  }

  it("counts the page's paths and each path's steps beside the site's facts", () => {
    const output = filled(
      [
        '<Paths intro="{{examples}} examples. {{Paths}} ways in:">',
        '  <Path title="A" description="{{Steps}} programs.">',
        '    <PathPage href="/a" />',
        '    <PathPage href="/b" />',
        "  </Path>",
        '  <Path title="B" description="{{steps}} more.">',
        '    <PathPage href="/c" />',
        "  </Path>",
        "</Paths>",
      ].join("\n"),
      { examples: "22" },
    );

    expect(output).toContain('intro="22 examples. Two ways in:"');
    expect(output).toContain('description="Two programs."');
    expect(output).toContain('description="one more."');
  });

  it("fails a page that names a fact neither the site nor the page holds", () => {
    expect(() => filled('<Paths intro="{{steps}} outside a path" />')).toThrow('No fact "steps"');
  });
});
