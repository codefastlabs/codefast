import { describe, expect, expectTypeOf, it } from "vitest";

import type { Implementations } from "#scenario";
import { defineScenarios } from "#scenario";

describe("defineScenarios", () => {
  it("returns the scenarios unchanged", () => {
    const scenarios = [{ id: "a", group: "g", description: "d", batch: 10 }] as const;
    expect(defineScenarios(scenarios)).toBe(scenarios);
  });

  it("refuses a duplicate id", () => {
    expect(() =>
      defineScenarios([
        { id: "a", group: "g", description: "d", batch: 1 },
        { id: "a", group: "g", description: "d", batch: 1 },
      ]),
    ).toThrow('Duplicate scenario id "a"');
  });

  it.each([0, 1.5, -1])("refuses batch %d", (batch) => {
    expect(() => defineScenarios([{ id: "a", group: "g", description: "d", batch }])).toThrow("positive integer");
  });

  it("refuses a checkCalls that is not a positive integer", () => {
    expect(() => defineScenarios([{ id: "a", group: "g", description: "d", batch: 1, checkCalls: 0 }])).toThrow(
      "checkCalls 0",
    );
  });

  it("keys implementations on the literal ids and types each builder by its check", () => {
    const scenarios = defineScenarios([
      { id: "count", group: "g", description: "d", batch: 1, check: (output: number) => void output },
      { id: "free", group: "g", description: "d", batch: 1 },
    ]);
    type Impl = Implementations<typeof scenarios>;
    expectTypeOf<keyof Impl>().toEqualTypeOf<"count" | "free">();
    expectTypeOf<NonNullable<Impl["count"]>>().toEqualTypeOf<() => () => number>();
  });
});
