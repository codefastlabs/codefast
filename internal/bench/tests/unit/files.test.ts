import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { readInstalledVersion, readResult, runFiles, RUNS_DIRECTORY, writeRunFile } from "#files";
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

describe("readInstalledVersion", () => {
  it("reads the manifest up the node_modules chain, or says unknown", () => {
    expect(readInstalledVersion(process.cwd(), "vitest")).toMatch(/^\d+\.\d+\.\d+/);
    expect(readInstalledVersion(process.cwd(), "no-such-package-anywhere")).toBe("unknown");
  });
});

describe("writeRunFile and runFiles", () => {
  it("names a file by kind and time, and lists only bench runs, oldest first", () => {
    const directory = mkdtempSync(join(tmpdir(), "bench-runs-"));
    expect(runFiles(directory)).toEqual([]);
    const path = writeRunFile(directory, "run", result);
    expect(path).toBe(join(directory, RUNS_DIRECTORY, "run-2026-12-08T00-00-00.000Z.json"));
    expect(readResult(path)).toEqual(result);
    const runs = join(directory, RUNS_DIRECTORY);
    mkdirSync(join(runs, "profiles"), { recursive: true });
    writeFileSync(join(runs, "ab-2026-12-10T00-00-00.000Z.json"), "{}");
    writeFileSync(join(runs, "latest.json"), "{}");
    writeRunFile(directory, "run", { createdAt: "2026-12-11T00:00:00.000Z" });
    writeRunFile(directory, "run", { createdAt: "2026-12-01T00:00:00.000Z" });
    expect(runFiles(directory)).toEqual([
      join(runs, "run-2026-12-01T00-00-00.000Z.json"),
      join(runs, "run-2026-12-08T00-00-00.000Z.json"),
      join(runs, "run-2026-12-11T00-00-00.000Z.json"),
    ]);
  });
});
