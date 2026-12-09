import { describe, expect, it } from "vitest";
import * as z from "zod";

import { parseLedgerFacts } from "#features/home/lib/benchmark-ledger-facts";
import { BENCHMARK_RESULTS } from "#tests/unit/features/home/lib/fixtures/benchmark-results";

describe("parseLedgerFacts", () => {
  it("reads the cast, the machine, the profile and the aggregates", () => {
    expect(parseLedgerFacts(BENCHMARK_RESULTS)).toEqual({
      libraries: [
        { name: "@codefast/di", version: "0.16.0" },
        { name: "inversify", version: "8.3.0" },
        { name: "ditox", version: "3.3.1" },
      ],
      environment: "Node 26.1.0 / V8 14.6.202.34-node.19, Apple M3 Max × 14, darwin/arm64",
      lastFullRemeasure: "2026-12-09",
      aggregateProfile: "7 rounds · default profile · one subprocess per library per round",
      aggregates: [
        {
          competitor: "inversify",
          compared: 27,
          wins: 22,
          losses: 5,
          median: 2.8532237886947804,
          geomean: 4.037327170314846,
        },
        { competitor: "ditox", compared: 19, wins: 8, losses: 11, median: 0.84, geomean: 1.08 },
      ],
    });
  });

  it("dates no full re-measure for a quick pass", () => {
    const facts = parseLedgerFacts({ ...BENCHMARK_RESULTS, rounds: 1, quick: true });

    expect(facts.lastFullRemeasure).toBeNull();
    expect(facts.aggregateProfile).toBe("1 round · quick profile · one subprocess per library per round");
  });

  it("keeps a competitor no row compares, with no ratios", () => {
    const [, ditox] = BENCHMARK_RESULTS.summary;
    const facts = parseLedgerFacts({
      ...BENCHMARK_RESULTS,
      summary: [
        { library: "inversify", compared: 0, wins: 0, losses: 0, geomeanRatio: null, medianRatio: null },
        ditox,
      ],
    });

    expect(facts.aggregates[0]).toEqual({
      competitor: "inversify",
      compared: 0,
      wins: 0,
      losses: 0,
      median: null,
      geomean: null,
    });
  });

  it("throws on a file that does not match the schema", () => {
    expect(() => parseLedgerFacts({ ...BENCHMARK_RESULTS, schema: 2 })).toThrow(z.ZodError);
    expect(() => parseLedgerFacts({ ...BENCHMARK_RESULTS, createdAt: "December 9" })).toThrow(z.ZodError);
    expect(() => parseLedgerFacts({ ...BENCHMARK_RESULTS, libraries: [] })).toThrow(z.ZodError);
    expect(() => parseLedgerFacts("# Results")).toThrow(z.ZodError);
  });

  it("throws when the subject is not first", () => {
    const [subject, inversify, ditox] = BENCHMARK_RESULTS.libraries;
    expect(() => parseLedgerFacts({ ...BENCHMARK_RESULTS, libraries: [inversify, subject, ditox] })).toThrow(
      "does not name its subject first",
    );
  });

  it("throws when the summary is out of the libraries' order", () => {
    expect(() => parseLedgerFacts({ ...BENCHMARK_RESULTS, summary: [...BENCHMARK_RESULTS.summary].reverse() })).toThrow(
      "aggregate line for ditox is out of the libraries' order",
    );
  });

  it("throws when the summary is not one line per competitor", () => {
    expect(() => parseLedgerFacts({ ...BENCHMARK_RESULTS, summary: BENCHMARK_RESULTS.summary.slice(1) })).toThrow(
      "names 3 libraries but has 1 aggregate lines",
    );
  });
});
