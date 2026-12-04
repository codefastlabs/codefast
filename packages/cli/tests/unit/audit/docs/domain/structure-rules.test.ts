import { describe, expect, it } from "vitest";

import {
  CHANGESET_WORD_CAPS,
  detectChangesetLength,
  detectDecisionStatuses,
  detectLineCap,
  detectProposalStatus,
  detectSpecRationale,
} from "#audit/docs/domain/structure-rules";

function linesOfText(count: number): string {
  return `${Array.from({ length: count }, (_, index) => `line ${index + 1}`).join("\n")}\n`;
}

function words(count: number): string {
  return Array.from({ length: count }, () => "word").join(" ");
}

describe("detectLineCap", () => {
  it("passes a file at its cap, trailing newline included, and reports the first line past it", () => {
    expect(detectLineCap(linesOfText(40), 40)).toStrictEqual([]);
    expect(detectLineCap(linesOfText(41), 40)).toStrictEqual([
      { line: 41, raw: "41 lines", reason: expect.stringContaining("40-line cap") },
    ]);
  });
});

describe("detectSpecRationale", () => {
  it("reports a rationale callout, not one shown in code or a rationale in prose", () => {
    const text = [
      "> **Rationale — why transient.** Because.",
      "The rationale lives in DECISIONS.md.",
      "> **Note.** A note.",
      "```md",
      "> **Rationale** shown",
      "```",
    ].join("\n");

    expect(detectSpecRationale(text).map(({ line }) => line)).toStrictEqual([1]);
  });
});

describe("detectDecisionStatuses", () => {
  it("reports each decision with no status before the next H2, past the charter and the license", () => {
    const text = [
      "# Decisions",
      "## Charter",
      "Why it exists.",
      "## Plain functions",
      "**Status:** Accepted",
      "## One command model",
      "**Context.** No status here.",
      "```md",
      "**Status:** in code",
      "```",
      "### A subsection",
      "## License",
      "MIT",
    ].join("\n");

    expect(detectDecisionStatuses(text)).toStrictEqual([
      { line: 6, raw: "## One command model", reason: expect.stringContaining("**Status:**") },
    ]);
  });

  it("reports the heading as written, its code spans included", () => {
    expect(detectDecisionStatuses("## `tv()` returns a function\n").map(({ raw }) => raw)).toStrictEqual([
      "## `tv()` returns a function",
    ]);
  });
});

describe("detectProposalStatus", () => {
  it("passes a status before the first H2 and reports one after it or none", () => {
    expect(detectProposalStatus("# Idea\n\n**Status:** Draft\n\n## Plan\n")).toStrictEqual([]);
    expect(detectProposalStatus("# Idea\n\n## Plan\n\n**Status:** Draft\n")).toStrictEqual([
      { line: 1, raw: "# Idea", reason: expect.stringContaining("first H2") },
    ]);
  });
});

describe("detectChangesetLength", () => {
  const frontMatter = '---\n"@codefast/cli": minor\n---\n\n';

  it("counts the body's words past the front matter against the plain cap", () => {
    expect(detectChangesetLength(`${frontMatter}${words(CHANGESET_WORD_CAPS.plain)} — -\n`)).toStrictEqual([]);
    expect(detectChangesetLength(`${frontMatter}${words(CHANGESET_WORD_CAPS.plain + 1)}\n`)).toStrictEqual([
      { line: 4, raw: "61 words", reason: expect.stringContaining("60-word cap") },
    ]);
  });

  it("allows a breaking changeset the longer cap", () => {
    const breaking = `${frontMatter}**Breaking:** ${words(CHANGESET_WORD_CAPS.breaking - 1)}\n`;

    expect(detectChangesetLength(breaking)).toStrictEqual([]);
    expect(detectChangesetLength(`${breaking} more`)).toStrictEqual([
      { line: 4, raw: "151 words", reason: expect.stringContaining("150-word cap for a breaking changeset") },
    ]);
  });
});
