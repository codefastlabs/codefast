import { describe, expect, it } from "vitest";

import type { CheckResult } from "#check";
import { CHECK_SCHEMA, checkRows, renderCheck } from "#check";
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
  competitors: [library("x")],
};

const response = (implemented: Array<string>, digests: Record<string, string> = {}): ChildResponse => ({
  implemented,
  samples: [],
  failures: [],
  digests,
  fingerprint: { node: "24", v8: "13", platform: "darwin", arch: "arm64", cpu: "M1", cpuCount: 8 },
  redirected: false,
});

const libraries = [library("me"), library("x")];

describe("checkRows", () => {
  it("marks pass, fail and absent for the rows the run selected", () => {
    const rows = checkRows(
      suite,
      { only: null, show: false },
      libraries,
      [response(["a", "b"]), response(["b"])],
      [{ library: "me", id: "b", message: "check: boom" }],
    );
    expect(rows).toEqual([
      { id: "a", marks: { me: "pass", x: "absent" } },
      { id: "b", marks: { me: "fail", x: "pass" } },
    ]);
  });

  it("carries every library's digest with show", () => {
    const rows = checkRows(
      suite,
      { only: ["a"], show: true },
      libraries,
      [response(["a"], { a: "one" }), response(["a"], { a: "two" })],
      [],
    );
    expect(rows).toEqual([{ id: "a", marks: { me: "pass", x: "pass" }, digests: { me: "one", x: "two" } }]);
  });
});

describe("renderCheck", () => {
  const result: CheckResult = {
    schema: CHECK_SCHEMA,
    libraries: ["me", "x"],
    rows: [{ id: "a", marks: { me: "pass", x: "fail" }, digests: { me: "one\ntwo" } }],
    failures: [{ library: "x", id: "a", message: "output differs from me's" }],
  };

  it("prints the marks, the digests and the failures", () => {
    const text = renderCheck(result);
    expect(text).toContain("scenario · me · x\na · ✓ · ✗\n    me:\n      one\n      two");
    expect(text).toContain("x · a: output differs from me's");
  });
});
