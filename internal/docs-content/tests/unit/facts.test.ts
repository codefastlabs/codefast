import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import remarkStringify from "remark-stringify";
import { unified } from "unified";
import { VFile } from "vfile";

import { applyFacts, fillFacts } from "#facts";
import type { DocsFacts } from "#facts";
import { ENGLISH, VIETNAMESE } from "#tests/support/words";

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

describe("applyFacts", () => {
  function filled(markdown: string, facts: DocsFacts = {}, words = ENGLISH): string {
    const file = new VFile({ path: "index.mdx", value: markdown });
    const tree = unified().use(remarkParse).use(remarkMdx).parse(file);

    applyFacts(tree, file, { facts, words });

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

  it("counts the page's paths and steps in the words of its language", () => {
    const steps = '<PathPage href="/a" />';

    expect(
      filled(`<Paths intro="{{Paths}} lối">\n<Path title="{{steps}}">\n${steps}\n</Path>\n</Paths>`, {}, VIETNAMESE),
    ).toMatch(/intro="Một lối"[^]*title="một"/);
  });

  it("fails a page that names a fact neither the site nor the page holds", () => {
    expect(() => filled('<Paths intro="{{steps}} outside a path" />')).toThrow('No fact "steps"');
    expect(() => filled("It keeps {{keys}} keys.")).toThrow('No fact "keys"');
  });

  it("fills a fact in the page's text, wherever a sentence stands", () => {
    const facts = { cookies: "two", days: "180" };

    expect(filled("{{Cookies}} cookies, for {{ days }} days.", facts)).toBe("Two cookies, for 180 days.\n");
    expect(filled("## The {{cookies}} cookies", facts)).toBe("## The two cookies\n");
    expect(filled("- **{{cookies}}** and [{{days}} days](/x)", facts)).toBe("* **two** and [180 days](/x)\n");
    expect(filled("<Fit>\n  Inside a tag, {{days}} days.\n</Fit>", facts)).toContain("Inside a tag, 180 days.");
  });

  it("leaves every other expression, and code, as the author wrote it", () => {
    const facts = { days: "180" };

    expect(filled("{days} and {/* a note */}`{{days}}`", facts)).toBe("{days} and {/* a note */}`{{days}}`\n");
    // Alone on its line it is no part of a sentence, so the guard rejects it as any expression.
    expect(filled("{{days}}", facts)).toBe("{{days}}\n");
  });
});
