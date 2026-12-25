import { isInternalComment, lastDocComment, parseComment, plainText } from "#comment";

describe("lastDocComment", () => {
  it("takes the comment nearest the declaration", () => {
    expect(lastDocComment("/** first */\n// note\n/** second */\n")).toBe("/** second */");
  });

  it("returns undefined without a doc comment", () => {
    expect(lastDocComment("// plain\n/* block */\n")).toBeUndefined();
  });
});

describe("parseComment", () => {
  it("returns an empty comment for no text", () => {
    expect(parseComment(undefined)).toEqual({ examples: [], params: [], see: [], summary: [], throws: [] });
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
