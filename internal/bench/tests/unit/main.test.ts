import { describe, expect, it } from "vitest";

import { assertKnownScenarios, renderCoverage, selectLibraries } from "#main";
import type { ChildResponse } from "#protocol";
import type { SuiteConfig } from "#suite";

const library = (name: string) => ({ name, packageName: name, entry: `${name}.ts` });

const suite: SuiteConfig = {
  title: "t",
  directory: "/tmp",
  scenarios: [
    { id: "a", group: "g", description: "d", batch: 1 },
    { id: "b", group: "g", description: "d", batch: 1 },
  ],
  subject: library("me"),
  subjectPackage: { name: "me", directory: "." },
  competitors: [library("x"), library("y")],
};

describe("selectLibraries", () => {
  it("returns every library, subject first, when none are named", () => {
    expect(selectLibraries(suite, null).map((entry) => entry.name)).toEqual(["me", "x", "y"]);
  });

  it("keeps the suite's order for the libraries named", () => {
    expect(selectLibraries(suite, ["y", "me"]).map((entry) => entry.name)).toEqual(["me", "y"]);
  });

  it("refuses an unknown library and a list without the subject", () => {
    expect(() => selectLibraries(suite, ["me", "z"])).toThrow("Unknown library: z");
    expect(() => selectLibraries(suite, ["x"])).toThrow("must include the subject");
  });
});

describe("assertKnownScenarios", () => {
  it("accepts known ids and no ids", () => {
    expect(() => assertKnownScenarios(suite, ["a"])).not.toThrow();
    expect(() => assertKnownScenarios(suite, null)).not.toThrow();
  });

  it("names the unknown ones", () => {
    expect(() => assertKnownScenarios(suite, ["a", "c"])).toThrow("Unknown scenario: c");
  });
});

describe("renderCoverage", () => {
  const response = (implemented: Array<string>, failed: Array<string>): ChildResponse => ({
    implemented,
    samples: [],
    failures: failed.map((id) => ({ id, message: "x" })),
    digests: {},
    fingerprint: { node: "24", v8: "13", platform: "darwin", arch: "arm64", cpu: "M1", cpuCount: 8 },
    redirected: false,
  });

  it("lists only the scenarios the run selected, marking an absent library", () => {
    const responses = [response(["a", "b"], []), response(["b"], [])];
    expect(renderCoverage(suite, { only: ["a"] }, [library("me"), library("x")], responses)).toBe(
      "scenario · me · x\na · ✓ · —",
    );
  });

  it("marks a failed scenario", () => {
    expect(renderCoverage(suite, { only: null }, [library("me")], [response(["a", "b"], ["b"])])).toBe(
      "scenario · me\na · ✓\nb · ✗",
    );
  });
});
