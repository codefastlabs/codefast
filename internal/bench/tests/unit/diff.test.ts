import { describe, expect, it } from "vitest";

import { compareResults, coverageGaps, machineDifferences, renderDiff } from "#diff";
import type { RunResult } from "#result";

const fingerprint = { node: "24.15.0", v8: "13", platform: "darwin", arch: "arm64", cpu: "M3", cpuCount: 14 };

function result(
  overrides: Partial<RunResult>,
  cells: Record<string, Record<string, readonly [number, number]>>,
): RunResult {
  return {
    schema: 1,
    title: "t",
    createdAt: "2026-12-01T00:00:00.000Z",
    rounds: 6,
    seed: 1,
    quick: false,
    fingerprint,
    libraries: [
      { name: "me", version: "1.0.0", role: "subject" },
      { name: "them", version: "2.0.0", role: "competitor" },
    ],
    scenarios: Object.entries(cells).map(([id, byLibrary]) => ({
      id,
      group: "g",
      description: "d",
      batch: 1,
      cells: Object.fromEntries(
        Object.entries(byLibrary).map(([name, [opsPerSecond, spread]]) => [name, { opsPerSecond, spread }]),
      ),
    })),
    summary: [],
    failures: [],
    ...overrides,
  };
}

const before = result(
  {},
  {
    steady: { me: [200, 0.05], them: [100, 0.05] },
    moved: { me: [300, 0.05], them: [100, 0.05] },
    noisy: { me: [300, 0.05], them: [100, 0.5] },
    dropped: { me: [1, 0.05], them: [1, 0.05] },
  },
);

const after = result(
  {
    createdAt: "2026-12-11T00:00:00.000Z",
    fingerprint: { ...fingerprint, cpu: "M1", cpuCount: 8 },
    libraries: [
      { name: "me", version: "1.0.0", role: "subject" },
      { name: "them", version: "2.1.0", role: "competitor" },
    ],
  },
  {
    steady: { me: [180, 0.05], them: [90, 0.05] },
    moved: { me: [150, 0.05], them: [100, 0.05] },
    noisy: { me: [100, 0.05], them: [100, 0.05] },
    added: { me: [1, 0.05], them: [1, 0.05] },
  },
);

describe("compareResults", () => {
  const diff = compareResults(before, after);

  it("names the machine and version differences", () => {
    expect(diff.machine).toEqual([
      { field: "cpu", before: "M3", after: "M1" },
      { field: "cpuCount", before: "14", after: "8" },
    ]);
    expect(diff.versions).toEqual([{ library: "them", before: "2.0.0", after: "2.1.0" }]);
  });

  it("lists rows added and dropped", () => {
    expect(diff.addedScenarios).toEqual(["added"]);
    expect(diff.missingScenarios).toEqual(["dropped"]);
  });

  it("lists only quiet ratios that moved past the threshold", () => {
    expect(diff.ratioChanges).toEqual([{ id: "moved", competitor: "them", before: 3, after: 1.5, change: 0.5 }]);
  });

  it("takes the median of the subject's throughput change over shared rows", () => {
    expect(diff.subjectThroughputChange).toBeCloseTo(0.5);
  });

  it("renders the warning, the versions and the moved ratio", () => {
    const text = renderDiff(diff);
    expect(text).toContain("Different machine or runtime (cpu M3 → M1, cpuCount 14 → 8)");
    expect(text).toContain("them 2.0.0 → 2.1.0");
    expect(text).toMatch(/moved\s+them\s+3\.00×\s+1\.50×\s+-50%/);
    expect(text).toContain("New rows: added");
  });

  it("says when nothing moved", () => {
    expect(renderDiff(compareResults(before, before))).toContain("No ratio moved past +25% or -20%");
    expect(machineDifferences(fingerprint, fingerprint)).toEqual([]);
  });
});

describe("coverageGaps", () => {
  it("names rows and libraries the committed result lacks or no longer needs", () => {
    expect(coverageGaps(before, ["steady", "moved", "noisy", "dropped"], ["me", "them"])).toEqual([]);
    expect(coverageGaps(before, ["steady", "moved", "noisy", "fresh"], ["me", "them", "new"])).toEqual([
      "results.json has no row for fresh",
      "results.json has rows the suite no longer declares: dropped",
      "results.json has no figures for new",
    ]);
  });
});
