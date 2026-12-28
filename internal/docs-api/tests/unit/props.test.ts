import { EMPTY_COMMENT } from "#comment";
import type { ApiBlock, ApiMember, ApiPage, ApiSymbol } from "#model";
import { hasDefaults, pickProps } from "#props";

function paragraph(text: string): ApiBlock {
  return { content: [{ kind: "text", text }], kind: "paragraph" };
}

function member(name: string, overrides: Partial<ApiMember> = {}): ApiMember {
  return {
    ...EMPTY_COMMENT,
    kind: "property",
    name,
    optional: true,
    readonly: false,
    signature: "",
    summary: [paragraph(`About ${name}.`)],
    type: "string",
    ...overrides,
  };
}

function symbol(name: string, members: ReadonlyArray<ApiMember> = []): ApiSymbol {
  return {
    comment: EMPTY_COMMENT,
    declaredIn: "dist/accordion.d.ts",
    importPath: "@codefast/ui/accordion",
    kinds: [name.endsWith("Props") ? "type" : "function"],
    members,
    name,
    signature: "",
  };
}

const PAGE: Pick<ApiPage, "slug" | "symbols"> = {
  slug: "accordion",
  symbols: [
    symbol("Accordion"),
    symbol("AccordionItem"),
    symbol("AccordionProps", [
      member("collapsible", { condition: { member: "type", values: ['"single"'] }, defaultValue: "false" }),
      member("type", { optional: false, type: '"multiple" | "single"' }),
      member("forceMount", { summary: [] }),
      member("onLayoutChanged", {
        summary: [paragraph("Called after a change."), paragraph("The second argument says more.")],
      }),
    ]),
    symbol("AccordionItemProps", [member("value", { optional: false })]),
    symbol("useAccordionProps"),
  ],
};

describe("pickProps", () => {
  it("picks each part's props in the page's order, with what the reference says of them", () => {
    expect(pickProps(PAGE, "AccordionItem: value; Accordion: type, collapsible")).toEqual([
      {
        name: "AccordionItem",
        props: [{ line: [{ kind: "text", text: "About value." }], name: "value", optional: false, type: "string" }],
      },
      {
        name: "Accordion",
        props: [
          {
            line: [{ kind: "text", text: "About type." }],
            name: "type",
            optional: false,
            type: '"multiple" | "single"',
          },
          {
            condition: { member: "type", values: ['"single"'] },
            defaultValue: "false",
            line: [{ kind: "text", text: "About collapsible." }],
            name: "collapsible",
            optional: true,
            type: "string",
          },
        ],
      },
    ]);
  });

  it("describes a prop with the first paragraph alone", () => {
    expect(pickProps(PAGE, "Accordion: onLayoutChanged")[0]?.props[0]?.line).toEqual([
      { kind: "text", text: "Called after a change." },
    ]);
  });

  it.each([
    ["a part the page lacks", "AccordionPanel: value", '"accordion" has no part "AccordionPanel"'],
    ["a type that is no component's props", "useAccordion: value", 'has no part "useAccordion"'],
    ["an HTML attribute", "Accordion: type, className", '"AccordionProps" lists no prop "className"'],
    ["a prop with no description", "Accordion: forceMount", '"AccordionProps.forceMount" has no description'],
  ])("fails on %s", (_name, pick, message) => {
    expect(() => pickProps(PAGE, pick)).toThrow(message);
  });
});

describe("hasDefaults", () => {
  it("is true once one member has a default", () => {
    expect(hasDefaults([member("a"), member("b", { defaultValue: "false" })])).toBe(true);
    expect(hasDefaults([member("a")])).toBe(false);
  });
});
