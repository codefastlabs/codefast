import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describeProblems, runCapture } from "#capture";
import type { CapturedFile, CaptureTarget } from "#capture";
import { writeRepoFixture } from "#tests/support/repo-fixture";
import type { RepoFixture } from "#tests/support/repo-fixture";

function target(
  files: ReadonlyArray<CapturedFile> | (() => ReadonlyArray<CapturedFile>),
  existing: Array<string> = [],
) {
  return {
    existing: () => existing,
    name: "fake",
    produce: async () => (typeof files === "function" ? files() : files),
  } satisfies CaptureTarget;
}

describe("runCapture", () => {
  let fixture: RepoFixture;

  afterEach(() => {
    fixture.remove();
  });

  it("writes new and changed files and counts the ones already current", async () => {
    fixture = writeRepoFixture({ "a/current.txt": "same\n", "a/changed.txt": "old\n" });

    const report = await runCapture({
      check: false,
      repoRoot: fixture.root,
      targets: [
        target([
          { content: "same\n", path: "a/current.txt" },
          { content: "new\n", path: "a/changed.txt" },
          { content: "fresh\n", path: "b/added.txt" },
        ]),
      ],
    });

    expect(report).toEqual({ current: 1, problems: [], updated: ["a/changed.txt", "b/added.txt"] });
    expect(readFileSync(path.join(fixture.root, "a/changed.txt"), "utf8")).toBe("new\n");
    expect(readFileSync(path.join(fixture.root, "b/added.txt"), "utf8")).toBe("fresh\n");
  });

  it("reports stale and missing files under check and writes nothing", async () => {
    fixture = writeRepoFixture({ "a/changed.txt": "old\n" });

    const report = await runCapture({
      check: true,
      repoRoot: fixture.root,
      targets: [
        target([
          { content: "new\n", path: "a/changed.txt" },
          { content: "fresh\n", path: "b/added.txt" },
        ]),
      ],
    });

    expect(report.problems).toEqual([
      { kind: "stale", path: "a/changed.txt", target: "fake" },
      { kind: "missing", path: "b/added.txt", target: "fake" },
    ]);
    expect(report.updated).toEqual([]);
    expect(readFileSync(path.join(fixture.root, "a/changed.txt"), "utf8")).toBe("old\n");
    expect(existsSync(path.join(fixture.root, "b/added.txt"))).toBe(false);
  });

  it("refuses output that differs between two runs, in either mode", async () => {
    fixture = writeRepoFixture();

    let run = 0;
    const flaky = target(() => [{ content: `run ${String((run += 1))}\n`, path: "flaky.txt" }]);

    for (const check of [false, true]) {
      const report = await runCapture({ check, repoRoot: fixture.root, targets: [flaky] });

      expect(report.problems).toEqual([{ kind: "nondeterministic", path: "flaky.txt", target: "fake" }]);
    }

    expect(existsSync(path.join(fixture.root, "flaky.txt"))).toBe(false);
  });

  it("removes a file its target no longer produces, or reports it under check", async () => {
    fixture = writeRepoFixture({ "gone.txt": "old\n" });

    const orphaning = target([], ["gone.txt"]);
    const checked = await runCapture({ check: true, repoRoot: fixture.root, targets: [orphaning] });

    expect(checked.problems).toEqual([{ kind: "orphaned", path: "gone.txt", target: "fake" }]);
    expect(existsSync(path.join(fixture.root, "gone.txt"))).toBe(true);

    const written = await runCapture({ check: false, repoRoot: fixture.root, targets: [orphaning] });

    expect(written.updated).toEqual(["gone.txt"]);
    expect(existsSync(path.join(fixture.root, "gone.txt"))).toBe(false);
  });
});

describe("describeProblems", () => {
  it("names each file, what is wrong with it and its target", () => {
    expect(
      describeProblems([
        { kind: "stale", path: "a.txt", target: "di-examples" },
        { kind: "nondeterministic", path: "b.txt", target: "di-examples" },
      ]),
    ).toBe(
      "a.txt: differs from a fresh run (di-examples)\nb.txt: differs between two runs; make its source deterministic (di-examples)",
    );
  });
});
