import { lastDocComment, parseComment, plainText } from "#comment";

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
});
