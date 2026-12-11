import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  checkSavedPage,
  newestRunFile,
  PAGE_FILE,
  readCommittedResult,
  readInstalledVersion,
  RESULT_FILE,
  RUNS_DIRECTORY,
  saveResult,
  writeRunFile,
} from "#files";
import type { RunResult } from "#result";

const result: RunResult = {
  schema: 1,
  title: "Suite",
  createdAt: "2026-12-08T00:00:00.000Z",
  rounds: 2,
  seed: 1,
  quick: false,
  fingerprint: { node: "24", v8: "13", platform: "darwin", arch: "arm64", cpu: "M1", cpuCount: 8 },
  libraries: [{ name: "me", version: "1.0.0", role: "subject" }],
  scenarios: [{ id: "a", group: "g", description: "d", batch: 1, cells: { me: { opsPerSecond: 10, spread: 0.1 } } }],
  summary: [],
  failures: [],
};

describe("saveResult and checkSavedPage", () => {
  it("accepts a page saved from its result and names a page edited by hand", async () => {
    const directory = mkdtempSync(join(tmpdir(), "bench-files-"));
    await expect(checkSavedPage(directory)).resolves.toBeNull();
    await saveResult(directory, result);
    expect(JSON.parse(readFileSync(join(directory, RESULT_FILE), "utf8"))).toEqual(result);
    await expect(checkSavedPage(directory)).resolves.toBeNull();
    writeFileSync(join(directory, PAGE_FILE), "# edited\n");
    await expect(checkSavedPage(directory)).resolves.toContain("is not the render of results.json");
  });
});

describe("readInstalledVersion", () => {
  it("reads the manifest up the node_modules chain, or says unknown", () => {
    expect(readInstalledVersion(process.cwd(), "vitest")).toMatch(/^\d+\.\d+\.\d+/);
    expect(readInstalledVersion(process.cwd(), "no-such-package-anywhere")).toBe("unknown");
  });
});

describe("writeRunFile and newestRunFile", () => {
  it("names a file by kind and time, and finds the newest bench run among older names and other kinds", () => {
    const directory = mkdtempSync(join(tmpdir(), "bench-runs-"));
    expect(newestRunFile(directory)).toBeNull();
    expect(readCommittedResult(directory)).toBeNull();
    const path = writeRunFile(directory, "run", result);
    expect(path).toBe(join(directory, RUNS_DIRECTORY, "run-2026-12-08T00-00-00.000Z.json"));
    expect(JSON.parse(readFileSync(path, "utf8"))).toEqual(result);
    const runs = join(directory, RUNS_DIRECTORY);
    mkdirSync(join(runs, "profiles"), { recursive: true });
    writeFileSync(join(runs, "2026-12-09T00-00-00.000Z.json"), "{}");
    writeFileSync(join(runs, "ab-2026-12-10T00-00-00.000Z.json"), "{}");
    writeFileSync(join(runs, "latest.json"), "{}");
    expect(newestRunFile(directory)).toBe(join(runs, "2026-12-09T00-00-00.000Z.json"));
    writeRunFile(directory, "run", { createdAt: "2026-12-11T00:00:00.000Z" });
    expect(newestRunFile(directory)).toBe(join(runs, "run-2026-12-11T00-00-00.000Z.json"));
  });
});
