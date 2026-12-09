import * as z from "zod";

/** The part of `benchmarks/di/results.json` the home page reads; the suite's `bench --save` writes it beside RESULTS.md. */
const ResultsFactsSchema = z.object({
  schema: z.literal(1),
  createdAt: z.iso.datetime(),
  rounds: z.int().positive(),
  quick: z.boolean(),
  fingerprint: z.object({
    node: z.string(),
    v8: z.string(),
    platform: z.string(),
    arch: z.string(),
    cpu: z.string(),
    cpuCount: z.int().positive(),
  }),
  libraries: z
    .array(z.object({ name: z.string(), version: z.string(), role: z.enum(["subject", "competitor"]) }))
    .min(1),
  summary: z.array(
    z.object({
      library: z.string(),
      compared: z.int().nonnegative(),
      wins: z.int().nonnegative(),
      losses: z.int().nonnegative(),
      medianRatio: z.number().positive().nullable(),
      geomeanRatio: z.number().positive().nullable(),
    }),
  ),
});

/** A library the suite compares, with the version the ledger last measured. */
interface LedgerLibrary {
  readonly name: string;
  readonly version: string;
}

/** One competitor's line of the suite summary: rows compared, won and lost, and the two summary ratios over them. */
interface LedgerAggregate {
  readonly competitor: string;
  /** Rows with a figure on both sides; a row whose ratio is exactly 1 is neither won nor lost. */
  readonly compared: number;
  readonly wins: number;
  readonly losses: number;
  /** The median ratio, or null when no row has a figure on both sides. */
  readonly median: number | null;
  /** The geometric-mean ratio, or null when no row has a figure on both sides. */
  readonly geomean: number | null;
}

/** What the ledger states about its own runs: the cast, the profile and the aggregates. */
export interface LedgerFacts {
  /** The libraries the suite runs the same workloads through, `@codefast/di` first, in the ledger's order. */
  readonly libraries: ReadonlyArray<LedgerLibrary>;
  /** The runtime and machine the run measured on, or an empty string when there is no result. */
  readonly environment: string;
  /** The day of the last full re-measure, or null when the ledger records none. */
  readonly lastFullRemeasure: string | null;
  /** The profile the suite aggregates were measured under, or an empty string when there is no result. */
  readonly aggregateProfile: string;
  /** The suite aggregates, one line per competitor, in the ledger's order. */
  readonly aggregates: ReadonlyArray<LedgerAggregate>;
}

/** The facts of a ledger with no result: no cast, no scoreboard. */
export const EMPTY_LEDGER_FACTS: LedgerFacts = {
  libraries: [],
  environment: "",
  lastFullRemeasure: null,
  aggregateProfile: "",
  aggregates: [],
};

/**
 * Reads the ledger's facts out of its `results.json`; a file that does not match the schema, that does not name the
 * subject first, or whose summary is not one line per competitor in the libraries' order, throws.
 */
export function parseLedgerFacts(results: unknown): LedgerFacts {
  const { createdAt, rounds, quick, fingerprint, libraries, summary } = ResultsFactsSchema.parse(results);

  const [subject, ...competitors] = libraries;
  if (subject?.role !== "subject" || competitors.some((library) => library.role !== "competitor")) {
    throw new Error("The benchmark ledger does not name its subject first and only competitors after it.");
  }
  if (summary.length !== competitors.length) {
    throw new Error(
      `The benchmark ledger names ${String(libraries.length)} libraries but has ${String(summary.length)} aggregate lines, not one per competitor.`,
    );
  }
  const misplaced = summary.find((line, index) => line.library !== competitors[index]?.name);
  if (misplaced !== undefined) {
    throw new Error(`The benchmark ledger's aggregate line for ${misplaced.library} is out of the libraries' order.`);
  }

  return {
    libraries: libraries.map(({ name, version }) => ({ name, version })),
    environment: `Node ${fingerprint.node} / V8 ${fingerprint.v8}, ${fingerprint.cpu} × ${String(fingerprint.cpuCount)}, ${fingerprint.platform}/${fingerprint.arch}`,
    // A quick pass is one short round: a direction, never a re-measure.
    lastFullRemeasure: quick ? null : createdAt.slice(0, "YYYY-MM-DD".length),
    aggregateProfile: [
      `${String(rounds)} ${rounds === 1 ? "round" : "rounds"}`,
      `${quick ? "quick" : "default"} profile`,
      "one subprocess per library per round",
    ].join(" · "),
    aggregates: summary.map(({ library, compared, wins, losses, medianRatio, geomeanRatio }) => ({
      competitor: library,
      compared,
      wins,
      losses,
      median: medianRatio,
      geomean: geomeanRatio,
    })),
  };
}
