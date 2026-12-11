import { describe, expect, it } from "vitest";

import { assertKnownScenarios, selectLibraries } from "#libraries";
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

  it("refuses an unknown library and, unless told otherwise, a list without the subject", () => {
    expect(() => selectLibraries(suite, ["me", "z"])).toThrow("Unknown library: z");
    expect(() => selectLibraries(suite, ["x"])).toThrow("must include the subject");
    expect(selectLibraries(suite, ["x"], { requireSubject: false }).map((entry) => entry.name)).toEqual(["x"]);
  });
});

describe("assertKnownScenarios", () => {
  it("accepts known ids and no ids", () => {
    expect(() => assertKnownScenarios(suite, ["a"])).not.toThrow();
    expect(() => assertKnownScenarios(suite, null)).not.toThrow();
  });

  it("names the unknown ones and lists the known", () => {
    expect(() => assertKnownScenarios(suite, ["a", "c"])).toThrow("Unknown scenario: c. Known: a, b");
  });
});
