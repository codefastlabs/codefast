import { describe, expect, it } from "vitest";

import {
  maskCode,
  maskCodeSpans,
  maskFences,
  maskHtmlComments,
  maskQuotations,
} from "#audit/docs/domain/markdown-mask";

describe("maskFences", () => {
  it("blanks a backtick or tilde fence and its contents, keeping every line", () => {
    const text = ["before", "```ts", "used to be", "```", "~~~~", "§2", "~~~~", "after"].join("\n");

    const masked = maskFences(text);

    expect(masked.split("\n")).toHaveLength(8);
    expect(masked).not.toMatch(/used to be|§2|```|~~~/);
    expect(masked.startsWith("before\n")).toBe(true);
    expect(masked.endsWith("\nafter")).toBe(true);
  });

  it("closes a fence only on a run at least as long as its opener, and runs an unclosed one to the end", () => {
    expect(maskFences(["````", "```", "inside", "````", "out"].join("\n"))).toMatch(/\nout$/);
    expect(maskFences(["```", "never closed"].join("\n")).trim()).toBe("");
  });
});

describe("maskCodeSpans", () => {
  it("blanks a span, a double-backtick span, and one that wraps within its paragraph", () => {
    expect(maskCodeSpans("a `used to be` b")).toMatch(/^a\s+b$/);
    expect(maskCodeSpans("a ``x ` y`` b")).toMatch(/^a\s+b$/);
    expect(maskCodeSpans("a `wraps\nover` b")).toMatch(/^a\s+\n\s+b$/);
  });

  it("leaves a backtick with no partner in its paragraph as text", () => {
    expect(maskCodeSpans("a ` b\n\nc ` d")).toBe("a ` b\n\nc ` d");
  });
});

describe("the other masks", () => {
  it("blanks HTML comments, quoted spans, and code through maskCode", () => {
    expect(maskHtmlComments("a <!-- used to be --> b")).toMatch(/^a\s+b$/);
    expect(maskQuotations('never "used to" or “formerly”')).toMatch(/^never\s+or\s+$/);
    expect(maskCode("```\nx\n```\n`y` z")).toMatch(/^\s+z$/);
  });
});
