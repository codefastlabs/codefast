import { describe, expect, it } from "vitest";

import {
  claudeMdCap,
  isDecisionRecord,
  isDerivedDoc,
  isPendingChangeset,
  isProposal,
  isSpecDoc,
  isUnauditedDoc,
  mayNarrateHistory,
} from "#audit/docs/domain/doc-zones";

describe("the doc zones", () => {
  it("passes over generated docs, fixtures, benchmark output and baselines", () => {
    expect(
      [
        "packages/di/CHANGELOG.md",
        "benchmarks/di/RESULTS.md",
        "benchmarks/di/baselines/notes.md",
        "benchmarks/di/bench-results/run/report.md",
        ".changeset/README.md",
        "packages/cli/tests/unit/fixtures/a.md",
      ].filter((file) => !isUnauditedDoc(file)),
    ).toStrictEqual([]);
    expect(isUnauditedDoc("packages/di/README.md")).toBe(false);
  });

  it("lets decision records, proposals, changesets and GitHub templates narrate history", () => {
    expect(
      [
        "packages/di/DECISIONS.md",
        "docs/proposals/idea.md",
        ".changeset/a.md",
        ".github/PULL_REQUEST_TEMPLATE.md",
        "packages/di/README.md",
      ].map(mayNarrateHistory),
    ).toStrictEqual([true, true, true, true, false]);
  });

  it("caps the root CLAUDE.md and a nested one apart, and nothing else", () => {
    const caps = { rootMaxLines: 150, nestedMaxLines: 40 };

    expect(["CLAUDE.md", "packages/di/CLAUDE.md", "README.md"].map((file) => claudeMdCap(file, caps))).toStrictEqual([
      150,
      40,
      undefined,
    ]);
  });

  it("recognises specs, decision records, proposals and pending changesets by place", () => {
    expect([isSpecDoc("packages/di/spec/binding.md"), isSpecDoc("apps/web/spec/a.md")]).toStrictEqual([true, false]);
    expect(
      ["packages/di/DECISIONS.md", "internal/harness/DECISIONS.md", "DECISIONS.md"].map(isDecisionRecord),
    ).toStrictEqual([true, true, false]);
    expect(["proposals/idea.md", "packages/di/proposals/README.md"].map(isProposal)).toStrictEqual([true, false]);
    expect([".changeset/a.md", ".changeset/pre/a.md", ".changeset/README.md"].map(isPendingChangeset)).toStrictEqual([
      true,
      false,
      false,
    ]);
  });

  it("names the derived docs the growth budget measures", () => {
    expect(
      [
        "README.md",
        "packages/di/ARCHITECTURE.md",
        "packages/di/examples/01-basics/README.md",
        "packages/di/examples/notes.md",
        "packages/di/GUIDE.md",
        "packages/di/spec/README.md",
        "packages/di/DECISIONS.md",
        "packages/di/CHANGELOG.md",
        "packages/di/examples.md",
      ].filter(isDerivedDoc),
    ).toStrictEqual([
      "README.md",
      "packages/di/ARCHITECTURE.md",
      "packages/di/examples/01-basics/README.md",
      "packages/di/examples/notes.md",
      "packages/di/GUIDE.md",
    ]);
  });
});
