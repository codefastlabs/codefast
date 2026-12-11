/**
 * Runs the list, check, bench, ab and profile commands over a fixture suite in real child processes; `pnpm build`
 * first.
 */
import { existsSync, mkdtempSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { runAb } from "#ab";
import { runCheck } from "#check";
import { readResult, runFiles } from "#files";
import { parseFlags } from "#flags";
import { runList } from "#list";
import { profileFailures, renderProfile, runProfile } from "#profile";
import { runBench } from "#run";
import type { SuiteConfig } from "#suite";

const fixtures = fileURLToPath(new URL("./fixtures", import.meta.url));
const entry = join(fixtures, "child.ts");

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

  it("alternates the base and working builds, and judges every row the subject implements", async () => {
    const fixture = suite("a");
    const subject = { ...fixture.subject, env: {} };
    const invocation = parseFlags(["ab", "--quick", "--rounds", "2"], () => 1);
    if (invocation.command !== "ab") {
      throw new Error("parsed an ab run");
    }
    const redirect = { from: realpathSync(join(fixtures, "working")), to: realpathSync(join(fixtures, "base")) };
    const result = await runAb({ ...fixture, subject }, invocation, { commit: "abc123", redirect });
    expect(result.base).toEqual({ ref: "HEAD", commit: "abc123" });
    expect(result.identicalBuilds).toBe(false);
    expect(result.failures).toEqual([]);
    expect(result.missing).toEqual([]);
    expect(result.rows.map((row) => [row.id, row.roundRatios.length])).toEqual([["value", 2]]);
    expect(Object.values(result.summary).reduce((sum, count) => sum + count, 0)).toBe(1);
  });

  it("refuses an A/B whose redirect swaps nothing in", async () => {
    const fixture = suite("a");
    const invocation = parseFlags(["ab", "--quick", "--rounds", "1"], () => 1);
    if (invocation.command !== "ab") {
      throw new Error("parsed an ab run");
    }
    const nowhere = realpathSync(fixture.directory);
    await expect(
      runAb(fixture, invocation, { commit: "abc123", redirect: { from: nowhere, to: nowhere } }),
    ).rejects.toThrow("The base build was not swapped in");
  });

  it("profiles one row on two libraries into one document", { timeout: 60_000 }, async () => {
    const invocation = parseFlags(["profile", "value", "--vs", "them"], () => 1);
    if (invocation.command !== "profile") {
      throw new Error("parsed a profile");
    }
    const result = await runProfile(suite("a"), invocation);
    expect(profileFailures(result)).toEqual([]);
    expect(result.sides.map((side) => side.library)).toEqual(["me", "them"]);
    for (const side of result.sides) {
      expect(side.profilePath).toMatch(/\.cpuprofile$/);
      expect(side.top.every((entry) => entry.origin === "library" || entry.origin === "runtime")).toBe(true);
      const shares = Object.values(side.origins).reduce((sum, origin) => sum + origin.selfPercent, 0);
      expect(shares).toBeCloseTo(100, 6);
      expect(side.origins.harness.selfMs).toBeGreaterThan(0);
    }
    expect(result.shared?.length).toBeGreaterThan(0);
    expect(renderProfile(result)).toContain("value on me vs them");
  });

  it("reports a library that does not implement the row", { timeout: 60_000 }, async () => {
    const invocation = parseFlags(["profile", "missing"], () => 1);
    if (invocation.command !== "profile") {
      throw new Error("parsed a profile");
    }
    const result = await runProfile(suite("a"), invocation);
    expect(result.shared).toBeNull();
    expect(profileFailures(result)).toContainEqual({ id: "missing", message: "me: the library does not implement it" });
  });
});
