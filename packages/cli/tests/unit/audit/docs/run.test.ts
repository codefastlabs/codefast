import { describe, expect, it } from "vitest";

import { runDocsAudit } from "#audit/docs/run";
import { createAuditContext } from "#tests/unit/support/audit-context";

const claudeMd = (lines: number): string => `${Array.from({ length: lines }, () => "rule").join("\n")}\n`;

describe("runDocsAudit", () => {
  it("places every rule's finding in its file, passing over generated docs", async () => {
    const { context } = await createAuditContext({
      "CLAUDE.md": claudeMd(151),
      "packages/kit/CLAUDE.md": claudeMd(41),
      "packages/kit/README.md": "# Kit\n\nThe option was renamed. It costs 12 ns; see §2.\n",
      "packages/kit/DECISIONS.md": "# Decisions\n\n## Charter\n\nThe option was renamed.\n\n## Plain functions\n",
      "packages/kit/spec/README.md": "# Spec\n\n> **Rationale — why.** Because.\n",
      "packages/kit/proposals/idea.md": "# Idea\n\n## Plan\n",
      ".changeset/kit.md": `---\n"kit": minor\n---\n\n${Array.from({ length: 61 }, () => "word").join(" ")}\n`,
      "packages/kit/CHANGELOG.md": "It was renamed; 12 ns.\n",
      "benchmarks/kit/RESULTS.md": "1.4× faster\n",
    });

    const outcome = runDocsAudit(context);

    expect(outcome.ok && outcome.value.scannedFiles).toBe(7);
    expect(outcome.ok && outcome.value.findings.map(({ file, line, text }) => `${file}:${line} ${text}`)).toStrictEqual(
      [
        "CLAUDE.md:151 151 lines",
        "packages/kit/CLAUDE.md:41 41 lines",
        "packages/kit/README.md:3 was renamed",
        "packages/kit/README.md:3 12 ns",
        "packages/kit/README.md:3 §2",
        "packages/kit/DECISIONS.md:7 ## Plain functions",
        "packages/kit/spec/README.md:3 > **Rationale — why.** Because.",
        "packages/kit/proposals/idea.md:1 # Idea",
        ".changeset/kit.md:4 61 words",
      ],
    );
  });

  it("holds the docs to the caps and phrases the config sets", async () => {
    const { context } = await createAuditContext({
      "codefast.config.json": JSON.stringify({
        audit: { docs: { rootClaudeMdMaxLines: 200, historyPatterns: [String.raw`\bback then\b`] } },
      }),
      "CLAUDE.md": claudeMd(151),
      "README.md": "It was renamed back then.\n",
    });

    const outcome = runDocsAudit(context);

    expect(outcome.ok && outcome.value.findings.map(({ file, text }) => `${file} ${text}`)).toStrictEqual([
      "README.md back then",
    ]);
  });
});
