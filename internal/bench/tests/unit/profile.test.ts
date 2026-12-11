import { describe, expect, it } from "vitest";

import type { ProfileResult } from "#profile";
import { locate, PROFILE_SCHEMA, renderProfile, summarizeProfile } from "#profile";

describe("locate", () => {
  it("shortens a dependency to its package path and anything else to the suite", () => {
    expect(locate("file:///repo/node_modules/.pnpm/a@1/node_modules/a/lib/x.js", 9, "/repo/suite")).toBe(
      "a/lib/x.js:10",
    );
    expect(locate("file:///repo/packages/di/dist/y.js", 0, "/repo/suite")).toBe("../packages/di/dist/y.js:1");
    expect(locate("", 0, "/repo/suite")).toBe("(native)");
  });
});

describe("summarizeProfile", () => {
  it("sums each function's own time, leaving idle out, heaviest first", () => {
    const frame = (functionName: string) => ({ functionName, url: "file:///repo/suite/x.js", lineNumber: 0 });
    const summary = summarizeProfile(
      {
        nodes: [
          { id: 1, callFrame: frame("(idle)") },
          { id: 2, callFrame: frame("hot") },
          { id: 3, callFrame: frame("") },
        ],
        samples: [1, 2, 2, 3, 2],
        timeDeltas: [500, 1000, 1000, 1000, 1000],
      },
      "/repo/suite",
    );
    expect(summary.totalMs).toBe(4);
    expect(summary.top).toEqual([
      { function: "hot", location: "x.js:1", selfMs: 3, selfPercent: 75 },
      { function: "(anonymous)", location: "x.js:1", selfMs: 1, selfPercent: 25 },
    ]);
  });
});

describe("renderProfile", () => {
  it("prints the heaviest functions and where the raw profile is", () => {
    const result: ProfileResult = {
      schema: PROFILE_SCHEMA,
      createdAt: "2026-12-11T00:00:00.000Z",
      library: "me",
      scenario: "a",
      profilePath: "/tmp/p.cpuprofile",
      totalMs: 4,
      top: [{ function: "hot", location: "x.js:1", selfMs: 3, selfPercent: 75 }],
      failures: [],
    };
    const text = renderProfile(result);
    expect(text).toContain("a on me: 4 ms sampled");
    expect(text).toMatch(/hot\s+x\.js:1\s+3\.0\s+75\.0%/);
    expect(text).toContain("Profile: /tmp/p.cpuprofile");
  });
});
