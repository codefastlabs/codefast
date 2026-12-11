/** Runs the list, check and bench commands over a fixture suite in real child processes; `pnpm build` first. */
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { runCheck } from "#check";
import { readResult, runFiles } from "#files";
import { parseFlags } from "#flags";
import { runList } from "#list";
import { runBench } from "#run";
import type { SuiteConfig } from "#suite";

const entry = fileURLToPath(new URL("./fixtures/child.ts", import.meta.url));

if (!existsSync(fileURLToPath(new URL("../../dist/child.js", import.meta.url)))) {
  throw new Error("The command tests run the built dist/: run `pnpm --filter @internal/bench build` first");
}

function suite(otherValue: string): SuiteConfig {
  return {
    title: "Fixture",
    directory: mkdtempSync(join(tmpdir(), "bench-suite-")),
    scenarios: [
      { id: "value", group: "g", description: "reads the subject's value", batch: 1000 },
      { id: "missing", group: "g", description: "no library implements it", batch: 1 },
    ],
    subject: { name: "me", packageName: "fixture", entry, env: { EXPECTED_VALUE: "a" } },
    subjectPackage: { name: "fixture", directory: "." },
    competitors: [{ name: "them", packageName: "fixture", entry, env: { EXPECTED_VALUE: otherValue } }],
  };
}

describe("the commands over a fixture suite", () => {
  it("lists which library implements which row", async () => {
    const catalog = await runList(suite("a"));
    expect(catalog.scenarios.map(({ id, libraries }) => ({ id, libraries }))).toEqual([
      { id: "value", libraries: ["me", "them"] },
      { id: "missing", libraries: [] },
    ]);
  });

  it("checks every row on every library and reports a failed check", async () => {
    const fixture = suite("b");
    const invocation = parseFlags(["check"], () => 1);
    if (invocation.command !== "check") {
      throw new Error("parsed a check");
    }
    const result = await runCheck(fixture, invocation, [fixture.subject, ...fixture.competitors]);
    expect(result.rows[0]).toEqual({ id: "value", marks: { me: "pass", them: "fail" } });
    expect(result.failures).toEqual([{ library: "them", id: "value", message: "check: got a" }]);
  });

  it("times every library over its rounds and writes one run file", async () => {
    const fixture = suite("a");
    const invocation = parseFlags(["--quick", "--rounds", "2"], () => 1);
    if (invocation.command !== "bench") {
      throw new Error("parsed a bench run");
    }
    const { result, runFile } = await runBench(fixture, invocation, [fixture.subject, ...fixture.competitors]);
    expect(runFiles(fixture.directory)).toEqual([runFile]);
    expect(readResult(runFile)).toEqual(result);
    expect(result.rounds).toBe(2);
    expect(result.failures).toEqual([]);
    const [value, missing] = result.scenarios;
    expect(Object.keys(value?.cells ?? {})).toEqual(["me", "them"]);
    expect(missing?.cells).toEqual({ me: null, them: null });
  });
});
