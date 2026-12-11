import { describe, expect, it } from "vitest";

import type { Catalog } from "#list";
import { estimateSeconds, renderCatalog } from "#list";

const scenarios = [
  { id: "a", group: "g", description: "both", batch: 1, libraries: ["me", "them"] },
  { id: "b", group: "g", description: "only me", batch: 1, libraries: ["me"] },
  { id: "c", group: "g", description: "only them", batch: 1, libraries: ["them"] },
];

describe("estimateSeconds", () => {
  it("prices every round's cells and child starts, and ab's two sides of the subject's rows", () => {
    // bench: 6 rounds of (4 cells × 0.15s + 2 children × 0.3s); quick: 4 × 0.03s + 0.6s; ab: 6 × 2 × (2 × 0.15s + 0.3s).
    expect(estimateSeconds(scenarios, "me", 2)).toEqual({ bench: 7, quick: 1, ab: 7 });
  });
});

describe("renderCatalog", () => {
  it("names who implements each row and how long each command takes", () => {
    const catalog: Catalog = {
      schema: 1,
      title: "Suite",
      subject: "me",
      competitors: ["them"],
      scenarios,
      estimatedSeconds: { bench: 180, quick: 7, ab: 55 },
    };
    const text = renderCatalog(catalog);
    expect(text).toMatch(/a\s+g\s+all\s+both/);
    expect(text).toMatch(/b\s+g\s+me\s+only me/);
    expect(text).toContain("bench 180s · bench --quick 7s · bench ab 55s");
  });
});
