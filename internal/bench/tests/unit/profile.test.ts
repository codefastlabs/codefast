import { describe, expect, it } from "vitest";

import type { ProfileInvocation } from "#flags";
import { SAMPLER_URL } from "#measure";
import type { CpuProfile, ProfileResult, ProfileSide } from "#profile";
import {
  classifyFrame,
  HARNESS_DIRECTORY,
  locate,
  PROFILE_SCHEMA,
  profileFailures,
  renderProfile,
  sharedFrames,
  summarizeProfile,
  validateProfile,
} from "#profile";
import type { SuiteConfig } from "#suite";

const roots = { suite: "/repo/benchmarks/di", harness: "/repo/internal/bench/" };

/**
 * A profile whose frames each take one sample of `us` microseconds, after an idle sample that must not count. A frame
 * with a URL gets a script id of its own, one without is V8's own code unless it names its script.
 */
function profileOf(
  frames: ReadonlyArray<readonly [name: string, url: string, us: number, scriptId?: string]>,
): CpuProfile {
  return {
    nodes: [
      { id: 0, callFrame: { functionName: "(idle)", scriptId: "0", url: "", lineNumber: 0 } },
      ...frames.map(([functionName, url, , scriptId], index) => ({
        id: index + 1,
        callFrame: { functionName, scriptId: scriptId ?? (url === "" ? "0" : url), url, lineNumber: 0 },
      })),
    ],
    samples: [0, ...frames.map((_, index) => index + 1)],
    timeDeltas: [9000, ...frames.map(([, , us]) => us)],
  };
}

const dependency = "file:///repo/node_modules/.pnpm/inversify@7/node_modules/inversify/lib/a.js";
const subject = "file:///repo/packages/di/dist/container.js";
const adapter = "file:///repo/benchmarks/di/src/libraries/inversify.ts";
const harness = "file:///repo/internal/bench/dist/child.js";

describe("locate", () => {
  it("shortens a dependency to its package path and anything else to the suite", () => {
    expect(locate(dependency, 9, "/repo/suite")).toBe("inversify/lib/a.js:10");
    expect(locate("file:///repo/packages/di/dist/y.js", 0, "/repo/suite")).toBe("../packages/di/dist/y.js:1");
    expect(locate("", 0, "/repo/suite")).toBe("(native)");
    expect(locate("", 0, "/repo/suite", "412")).toBe("(generated)");
  });

  it("keeps Node's built-ins and the sampling loop by name", () => {
    expect(locate("node:internal/timers", 3, "/repo/suite")).toBe("node:internal/timers");
    expect(locate(SAMPLER_URL, 2, "/repo/suite")).toBe(SAMPLER_URL);
  });
});

describe("classifyFrame", () => {
  it.each([
    [dependency, "library"],
    [subject, "library"],
    ["", "runtime"],
    ["node:internal/process/task_queues", "runtime"],
    [adapter, "suite"],
    ["file:///repo/benchmarks/di/node_modules/x/index.js", "library"],
    [harness, "harness"],
    [SAMPLER_URL, "harness"],
    ["file:///repo/benchmarks/di-other/src/a.ts", "library"],
  ])("puts %s under %s", (url, origin) => {
    expect(classifyFrame(url, roots)).toBe(origin);
  });

  it("counts code compiled at runtime as the library's and V8's own code as the runtime's", () => {
    expect(classifyFrame("", roots, "412")).toBe("library");
    expect(classifyFrame("", roots, "0")).toBe("runtime");
  });

  it("finds the harness's own package directory", () => {
    expect(
      classifyFrame(new URL("../../src/profile.ts", import.meta.url).href, { ...roots, harness: HARNESS_DIRECTORY }),
    ).toBe("harness");
  });
});

describe("summarizeProfile", () => {
  it("sums each function's own time, leaving idle out, heaviest first", () => {
    const summary = summarizeProfile(
      profileOf([
        ["hot", dependency, 2000],
        ["", dependency, 1000],
        ["hot", dependency, 1000],
      ]),
      roots,
    );
    expect(summary.totalMs).toBe(4);
    expect(summary.top).toEqual([
      { function: "hot", location: "inversify/lib/a.js:1", origin: "library", selfMs: 3, selfPercent: 75 },
      { function: "(anonymous)", location: "inversify/lib/a.js:1", origin: "library", selfMs: 1, selfPercent: 25 },
    ]);
  });

  it("lists library and runtime frames only, and counts the suite's and the harness's toward their share", () => {
    const summary = summarizeProfile(
      profileOf([
        ["resolve", subject, 4000],
        ["(garbage collector)", "", 2000],
        ["build", adapter, 3000],
        ["sample", SAMPLER_URL, 1000],
      ]),
      roots,
    );
    expect(summary.top.map((entry) => [entry.function, entry.origin])).toEqual([
      ["resolve", "library"],
      ["(garbage collector)", "runtime"],
    ]);
    expect(summary.top[0]?.selfPercent).toBe(40);
    expect(summary.origins).toEqual({
      library: { selfMs: 4, selfPercent: 40 },
      runtime: { selfMs: 2, selfPercent: 20 },
      suite: { selfMs: 3, selfPercent: 30 },
      harness: { selfMs: 1, selfPercent: 10 },
    });
  });

  it("gives a frame its script's URL when V8 left it off, and names generated code", () => {
    const summary = summarizeProfile(
      profileOf([
        ["sample", SAMPLER_URL, 1000, "7"],
        ["sample", "", 1000, "7"],
        ["resolveNode$1", "", 2000, "8"],
      ]),
      roots,
    );
    expect(summary.origins.harness.selfMs).toBe(2);
    expect(summary.top).toEqual([
      { function: "resolveNode$1", location: "(generated)", origin: "library", selfMs: 2, selfPercent: 50 },
    ]);
  });

  it("caps the list at the limit and reads an empty profile as nothing", () => {
    const summary = summarizeProfile(
      profileOf([
        ["a", dependency, 3000],
        ["b", subject, 2000],
      ]),
      roots,
      1,
    );
    expect(summary.top.map((entry) => entry.function)).toEqual(["a"]);
    expect(summarizeProfile({ nodes: [], samples: [], timeDeltas: [] }, roots)).toMatchObject({
      totalMs: 0,
      top: [],
      origins: { library: { selfMs: 0, selfPercent: 0 } },
    });
  });
});

describe("sharedFrames", () => {
  it("pairs the library and runtime frames both sides ran, the widest gap first", () => {
    const left = profileOf([
      ["(garbage collector)", "", 1000],
      ["(program)", "", 1000],
      ["resolve", subject, 2000],
      ["build", adapter, 1000],
    ]);
    const right = profileOf([
      ["(garbage collector)", "", 3000],
      ["(program)", "", 500],
      ["get", dependency, 500],
      ["build", adapter, 1000],
    ]);
    expect(sharedFrames(left, right, roots)).toEqual([
      { function: "(garbage collector)", location: "(native)", origin: "runtime", selfPercent: [20, 60] },
      { function: "(program)", location: "(native)", origin: "runtime", selfPercent: [20, 10] },
    ]);
    expect(sharedFrames(left, right, roots, 1)).toHaveLength(1);
  });
});

const library = (name: string) => ({ name, packageName: name, entry: `${name}.ts` });

const suite: SuiteConfig = {
  title: "t",
  directory: "/tmp",
  scenarios: [{ id: "a", group: "g", description: "d", batch: 1 }],
  subject: library("me"),
  subjectPackage: { name: "me", directory: "." },
  competitors: [library("x"), library("y")],
};

const invocation = (library: string | null, vs: string | null): ProfileInvocation => ({
  command: "profile",
  id: "a",
  library,
  vs,
  seed: 1,
  json: false,
});

describe("validateProfile", () => {
  it("takes a competitor on either side and refuses an unknown or repeated one", () => {
    expect(() => validateProfile(suite, invocation(null, "x"))).not.toThrow();
    expect(() => validateProfile(suite, invocation("x", "y"))).not.toThrow();
    expect(() => validateProfile(suite, invocation(null, "z"))).toThrow("Unknown library: z");
    expect(() => validateProfile(suite, invocation(null, "me"))).toThrow("--vs names the library already profiled");
    expect(() => validateProfile(suite, invocation("x", "x"))).toThrow("--vs names the library already profiled");
  });
});

const side = (library: string, failures: ProfileSide["failures"] = []): ProfileSide => ({
  library,
  profilePath: `/tmp/${library}.cpuprofile`,
  totalMs: 4,
  origins: {
    library: { selfMs: 3, selfPercent: 75 },
    runtime: { selfMs: 1, selfPercent: 25 },
    suite: { selfMs: 0, selfPercent: 0 },
    harness: { selfMs: 0, selfPercent: 0 },
  },
  top: [{ function: "hot", location: "x.js:1", origin: "library", selfMs: 3, selfPercent: 75 }],
  failures,
});

describe("renderProfile", () => {
  it("prints one side's origins, heaviest functions and where the raw profile is", () => {
    const result: ProfileResult = {
      schema: PROFILE_SCHEMA,
      createdAt: "2026-12-11T00:00:00.000Z",
      scenario: "a",
      sides: [side("me")],
      shared: null,
    };
    const text = renderProfile(result);
    expect(text).toContain("a on me: 4 ms sampled");
    expect(text).toMatch(/library\s+75\.0%/);
    expect(text).toMatch(/hot\s+x\.js:1\s+library\s+3\.0\s+75\.0%/);
    expect(text).toContain("Profile: /tmp/me.cpuprofile");
    expect(text).not.toContain("Run by both");
  });

  it("prints two sides beside each other with what both ran, and names each side's failures", () => {
    const result: ProfileResult = {
      schema: PROFILE_SCHEMA,
      createdAt: "2026-12-11T00:00:00.000Z",
      scenario: "a",
      sides: [side("me"), side("x", [{ id: "a", message: "boom" }])],
      shared: [{ function: "(garbage collector)", location: "(native)", origin: "runtime", selfPercent: [10, 30] }],
    };
    const text = renderProfile(result);
    expect(text).toContain("a on me vs x: 4 ms vs 4 ms sampled");
    expect(text).toMatch(/Origin\s+me %\s+x %/);
    expect(text).toMatch(/\(garbage collector\)\s+\(native\)\s+10\.0%\s+30\.0%/);
    expect(text).toContain("Profile: /tmp/x.cpuprofile");
    expect(text).toContain("a: x: boom");
    expect(profileFailures(result)).toEqual([{ id: "a", message: "x: boom" }]);
  });
});
