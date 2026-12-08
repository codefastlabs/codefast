import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { checkSavedPage, PAGE_FILE, readInstalledVersion, RESULT_FILE, saveResult } from "#files";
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
