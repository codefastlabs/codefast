import { describe, expect, it } from "vitest";

import { auditFileContent } from "#audit/tailwind-rtl/domain/audit-file";
import { splitClassName } from "#audit/tailwind-rtl/domain/tokenize";

describe("splitClassName", () => {
  it("splits variant, value, and opacity modifier", () => {
    expect(splitClassName("hover:ml-2/50")).toEqual(["hover", "ml-2", "50"]);
  });

  it("keeps colons inside arbitrary brackets in the variant", () => {
    expect(splitClassName("data-[side=left]:border-l")).toEqual(["data-[side=left]", "border-l", null]);
  });
});

describe("auditFileContent", () => {
  it("flags physical margin utilities with a logical replacement", () => {
    const violations = auditFileContent(`const c = "flex ml-2 pr-4";`);
    expect(violations).toEqual([
      { line: 1, raw: "ml-2", reason: "use ms-2" },
      { line: 1, raw: "pr-4", reason: "use pe-4" },
    ]);
  });

  it("skips physical classes under a physical side variant", () => {
    const violations = auditFileContent(`const c = "data-[side=left]:border-l";`);
    expect(violations).toEqual([]);
  });

  it("requires an rtl companion for translate-x", () => {
    expect(auditFileContent(`const c = "translate-x-1";`)).toEqual([
      {
        line: 1,
        raw: "translate-x-1",
        reason: "add rtl:-translate-x-1 (or rtl:…:-translate-x-1)",
      },
    ]);
    expect(auditFileContent(`const c = "translate-x-1 rtl:-translate-x-1";`)).toEqual([]);
  });

  it("does not flag translate-x-0", () => {
    expect(auditFileContent(`const c = "translate-x-0";`)).toEqual([]);
  });

  it("accepts space-x and divide-x, which Tailwind draws with logical margins and borders", () => {
    expect(auditFileContent(`const c = "-space-x-2 divide-x-2";`)).toEqual([]);
  });

  it("allows physical slides under data-[motion=...] variants", () => {
    expect(auditFileContent(`const c = "data-[motion=from-start]:slide-in-from-left-2";`)).toEqual([]);
  });

  it.each([
    ["data-open:slide-in-from-left-2", "slide-in-from-right-2"],
    ["data-open:slide-in-from-right-2", "slide-in-from-left-2"],
    ["data-closed:slide-out-to-left-2", "slide-out-to-right-2"],
    ["data-closed:slide-out-to-right-2", "slide-out-to-left-2"],
  ])("requires an rtl companion for %s", (slide, companion) => {
    expect(auditFileContent(`const c = "${slide}";`)).toEqual([
      { line: 1, raw: slide, reason: `add rtl:${companion} (or rtl:…:${companion}), or a side/motion variant` },
    ]);
    expect(auditFileContent(`const c = "${slide} rtl:data-open:${companion}";`)).toEqual([]);
  });

  it("does not treat border-ring as border-r", () => {
    expect(auditFileContent(`const c = "border-ring";`)).toEqual([]);
  });
});
