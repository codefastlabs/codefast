import { StandardTags, TSDocTagSyntaxKind } from "@microsoft/tsdoc";

import { isInternalComment, lastDocComment, parseComment, plainText, stripComments } from "#comment";

describe("lastDocComment", () => {
  it("takes the comment nearest the declaration", () => {
    expect(lastDocComment("/** first */\n// note\n/** second */\n")).toBe("/** second */");
  });

  it("returns undefined without a doc comment", () => {
    expect(lastDocComment("// plain\n/* block */\n")).toBeUndefined();
  });
});

describe("stripComments", () => {
  const TEXT = "/** Of the box. */\nbox: {\n  /** Of the lid. */\n  lid: string;\n}";

  it("removes each doc comment with its line", () => {
    expect(stripComments(TEXT)).toBe("box: {\n  lid: string;\n}");
  });

  it("leaves the ones it is told to keep", () => {
    expect(stripComments(TEXT, (comment) => comment === "/** Of the lid. */")).toBe(
      "box: {\n  /** Of the lid. */\n  lid: string;\n}",
    );
  });
});

describe("parseComment", () => {
  it("returns an empty comment for no text", () => {
    expect(parseComment(undefined)).toEqual({
      examples: [],
      params: [],
      see: [],
      summary: [],
      throws: [],
      typeParams: [],
    });
  });

  it("reads every block tag TSDoc has, but for notes to the maintainer and what only the compiler reads", () => {
    const unread = StandardTags.allDefinitions
      .filter(({ syntaxKind }) => syntaxKind === TSDocTagSyntaxKind.BlockTag)
      .map(({ tagName }) => tagName)
      .filter(
        (tag) =>
          !JSON.stringify(parseComment(`/**\n * A box.\n *\n * ${tag} lid - Said here.\n */`)).includes("Said here."),
      );

    expect(unread).toEqual(["@decorator", "@privateRemarks", "@jsx", "@jsxRuntime", "@jsxFrag", "@jsxImportSource"]);
  });

  it.each([
    ["a word", "RangeError when it is full.", "RangeError", "when it is full."],
    ["code", "`RangeError` when it is full.", "RangeError", "when it is full."],
    ["a link", "{@link RangeError} when it is full.", "RangeError", "when it is full."],
    ["no name", "An error when it is full.", undefined, "An error when it is full."],
    ["several names", "`RangeError`, `TypeError` or another.", undefined, "RangeError, TypeError or another."],
  ])("tells the error of a @throws from what is said of it: %s", (_form, text, name, said) => {
    const [thrown] = parseComment(`/**\n * Fills the box.\n *\n * @throws ${text}\n */`).throws;

    expect(thrown?.name).toBe(name);
    expect(plainText(thrown?.content ?? [])).toBe(said);
  });

  it("takes a @throws that is only a name", () => {
    expect(parseComment("/** @throws RangeError */").throws).toEqual([{ content: [], name: "RangeError" }]);
  });

  it("reads JSDoc's form of a link, whose text follows the target", () => {
    expect(parseComment("/** See {@link https://example.com the\n * guide}. */").summary).toEqual([
      {
        content: [
          { kind: "text", text: "See " },
          { kind: "link", target: "https://example.com", text: "the guide" },
          { kind: "text", text: "." },
        ],
        kind: "paragraph",
      },
    ]);
  });

  it("shows what it has no form for as it is written", () => {
    expect(plainText(parseComment("/** Draws a <b>box</b> of {@size large}. */").summary)).toBe(
      "Draws a <b>box</b> of {@size large}.",
    );
  });

  it("reads an @example without a fence as code", () => {
    expect(parseComment("/**\n * Draws a box.\n *\n * @example\n * <Box\n *   size={2}\n * />\n */").examples).toEqual([
      [{ code: "<Box\n  size={2}\n/>", kind: "code", language: "tsx" }],
    ]);
  });

  it("reads links, code spans, remarks, deprecation, see and since", () => {
    const comment = parseComment(
      [
        "/**",
        " * Resolves a {@link Token | token} or `Constructor`.",
        " *",
        " * @remarks Child scopes see {@link https://example.com}.",
        " * @deprecated Use `get` instead.",
        " * @see {@link Container.get}",
        " * @since 0.3.0",
        " */",
      ].join("\n"),
    );

    expect(comment.summary).toEqual([
      {
        content: [
          { kind: "text", text: "Resolves a " },
          { kind: "link", target: "Token", text: "token" },
          { kind: "text", text: " or " },
          { kind: "code", text: "Constructor" },
          { kind: "text", text: "." },
        ],
        kind: "paragraph",
      },
    ]);
    expect(comment.remarks?.[0]).toMatchObject({
      content: [
        { kind: "text", text: "Child scopes see " },
        { kind: "link", target: "https://example.com", text: "https://example.com" },
        { kind: "text", text: "." },
      ],
    });
    expect(plainText(comment.deprecated ?? [])).toBe("Use get instead.");
    expect(comment.see).toEqual([
      [{ content: [{ kind: "link", target: "Container.get", text: "Container.get" }], kind: "paragraph" }],
    ]);
    expect(comment.since).toBe("0.3.0");
  });

  it.each(["@defaultValue", "@default"])("reads %s apart from the summary", (tag) => {
    const comment = parseComment(`/**\n * Whether it is open.\n *\n * ${tag} \`false\`\n */`);

    expect(comment.defaultValue).toBe("false");
    expect(plainText(comment.summary)).toBe("Whether it is open.");
  });

  it("reads a Markdown link as one link, even when its text wraps", () => {
    const { summary } = parseComment(
      "/**\n * At least 20px ([Apple interface\n * guidelines](https://example.com/a11y)), or [as is] (here).\n */",
    );

    expect(summary).toEqual([
      {
        content: [
          { kind: "text", text: "At least 20px (" },
          { kind: "link", target: "https://example.com/a11y", text: "Apple interface guidelines" },
          { kind: "text", text: "), or [as is] (here)." },
        ],
        kind: "paragraph",
      },
    ]);
  });

  it("reads the Markdown TSDoc leaves as text: strong, emphasis and bare URLs", () => {
    const { summary } = parseComment(
      "/** The **API Secret** is *never* sent; see https://example.com/a_b. 2 * 3 * 4. */",
    );

    expect(summary).toEqual([
      {
        content: [
          { kind: "text", text: "The " },
          { kind: "strong", text: "API Secret" },
          { kind: "text", text: " is " },
          { kind: "emphasis", text: "never" },
          { kind: "text", text: " sent; see " },
          { kind: "link", target: "https://example.com/a_b", text: "https://example.com/a_b" },
          { kind: "text", text: ". 2 * 3 * 4." },
        ],
        kind: "paragraph",
      },
    ]);
  });

  it("reads lines that start with a marker as a list, and a wrapped line as part of its item", () => {
    const { summary } = parseComment(
      [
        "/**",
        " * Steps, since version",
        " * 2. of the script:",
        " * 1. Reads the `cookie`",
        " *    or its legacy key",
        " * 2. Applies it",
        " *",
        " * - 'light'",
        " * - 'dark'",
        " */",
      ].join("\n"),
    );

    expect(summary).toEqual([
      { content: [{ kind: "text", text: "Steps, since version 2. of the script:" }], kind: "paragraph" },
      {
        items: [
          [
            { kind: "text", text: "Reads the " },
            { kind: "code", text: "cookie" },
            { kind: "text", text: " or its legacy key" },
          ],
          [{ kind: "text", text: "Applies it" }],
        ],
        kind: "list",
        ordered: true,
      },
      {
        items: [[{ kind: "text", text: "'light'" }], [{ kind: "text", text: "'dark'" }]],
        kind: "list",
        ordered: false,
      },
    ]);
    expect(plainText(summary)).toContain("Reads the cookie or its legacy key\nApplies it");
  });
});

describe("isInternalComment", () => {
  it("is true only for a comment tagged @internal", () => {
    expect(isInternalComment("/** Hidden. @internal */")).toBe(true);
    expect(isInternalComment("/** Shown. */")).toBe(false);
    expect(isInternalComment(undefined)).toBe(false);
  });
});
