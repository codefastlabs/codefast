import { fillComments } from "#signature";

const WORDS = "Which of the two sides the lid opens to, for a crate that stands against a wall and so has only one.";

describe("fillComments", () => {
  it("breaks a line that is too long, and says on one what fits on one", () => {
    expect(fillComments(`{\n  /** ${WORDS} */\n  side: string;\n}`)).toBe(
      [
        "{",
        "  /**",
        "   * Which of the two sides the lid opens to, for a crate that stands against a",
        "   * wall and so has only one.",
        "   */",
        "  side: string;",
        "}",
      ].join("\n"),
    );
    expect(fillComments("/**\n * Which side\n * opens.\n */\nside: string;")).toBe(
      "/** Which side opens. */\nside: string;",
    );
  });

  it("keeps apart what starts a line: a paragraph, a tag and an item of a list", () => {
    const comment = "/**\n * Opens it.\n *\n * - to the left\n * - to the right\n *\n * @defaultValue `true`\n */";

    expect(fillComments(comment)).toBe(comment);
  });

  it("leaves a comment that holds code as it is written", () => {
    const comment = `/**\n * ${WORDS}\n *\n * \`\`\`ts\n * open(\n *   crate,\n * );\n * \`\`\`\n */`;

    expect(fillComments(comment)).toBe(comment);
  });
});
