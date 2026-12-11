/** `list`: the suite's scenarios, and which library implements each. */
import { AB_ROUNDS, DEFAULT_ROUNDS, QUICK_ROUNDS } from "#flags";
import { SAMPLING } from "#measure";
import type { ChildResponse, SamplingProfile } from "#protocol";
import { renderText } from "#report";
import { runChildProcess } from "#spawn";
import type { SuiteConfig } from "#suite";

/**
 * The schema version a catalog carries; bumped when a reader would misread the new shape.
 *
 * @since 0.0.0
 */
export const CATALOG_SCHEMA = 1;

/**
 * One scenario as the suite declares it, and the libraries that implement it.
 *
 * @since 0.0.0
 */
export interface CatalogEntry {
  readonly id: string;
  readonly group: string;
  readonly description: string;
  readonly batch: number;
  readonly libraries: ReadonlyArray<string>;
}

/**
 * A suite's catalog: the document `list --json` prints.
 *
 * @since 0.0.0
 */
export interface Catalog {
  readonly schema: typeof CATALOG_SCHEMA;
  readonly title: string;
  readonly subject: string;
  readonly competitors: ReadonlyArray<string>;
  readonly scenarios: ReadonlyArray<CatalogEntry>;
  /** Roughly how long each whole-suite command takes at its defaults, building the subject aside. */
  readonly estimatedSeconds: EstimatedSeconds;
}

/**
 * Roughly how long a whole-suite command takes, in seconds.
 *
 * @since 0.0.0
 */
export interface EstimatedSeconds {
  readonly bench: number;
  readonly quick: number;
  readonly ab: number;
}

/** What starting one library's child process costs, beside the rows it samples. */
const CHILD_START_SECONDS = 0.3;

function cellSeconds(sampling: SamplingProfile): number {
  const { warmupMs, timeMs } = SAMPLING[sampling];
  return (warmupMs + timeMs) / 1000;
}

/**
 * Estimates each command's duration from its sampling budget: every round runs every implemented cell for its warmup
 * and sampling time, and starts every library's child.
 *
 * @since 0.0.0
 */
export function estimateSeconds(
  scenarios: ReadonlyArray<CatalogEntry>,
  subject: string,
  libraryCount: number,
): EstimatedSeconds {
  const cells = scenarios.reduce((sum, entry) => sum + entry.libraries.length, 0);
  const subjectRows = scenarios.filter((entry) => entry.libraries.includes(subject)).length;
  const round = (count: number, sampling: SamplingProfile, children: number): number =>
    count * (cells * cellSeconds(sampling) + children * CHILD_START_SECONDS);
  const benchRounds = Math.ceil(DEFAULT_ROUNDS / libraryCount) * libraryCount;
  return {
    bench: Math.round(round(benchRounds, "default", libraryCount)),
    quick: Math.round(round(QUICK_ROUNDS, "quick", libraryCount)),
    ab: Math.round(AB_ROUNDS * 2 * (subjectRows * cellSeconds("default") + CHILD_START_SECONDS)),
  };
}

/**
 * Asks every library's child which scenarios it implements; builds and times nothing.
 *
 * @since 0.0.0
 */
export async function runList(suite: SuiteConfig): Promise<Catalog> {
  const libraries = [suite.subject, ...suite.competitors];
  const request = { mode: "list", only: null, seed: 1, sampling: "quick" } as const;
  const responses: Array<ChildResponse> = [];
  for (const library of libraries) {
    responses.push(await runChildProcess(suite.directory, library, request));
  }
  const scenarios = suite.scenarios.map((scenario) => ({
    id: scenario.id,
    group: scenario.group,
    description: scenario.description,
    batch: scenario.batch,
    libraries: libraries
      .filter((_, index) => responses[index]?.implemented.includes(scenario.id) === true)
      .map((library) => library.name),
  }));
  return {
    schema: CATALOG_SCHEMA,
    title: suite.title,
    subject: suite.subject.name,
    competitors: suite.competitors.map((library) => library.name),
    scenarios,
    estimatedSeconds: estimateSeconds(scenarios, suite.subject.name, libraries.length),
  };
}

/**
 * Renders a catalog for the terminal: one row per scenario, how many libraries run it, and what it does.
 *
 * @since 0.0.0
 */
export function renderCatalog(catalog: Catalog): string {
  const total = 1 + catalog.competitors.length;
  return [
    catalog.title,
    "",
    renderText({
      headers: ["Scenario", "Group", "Libraries", "Description"],
      rows: catalog.scenarios.map((entry) => [
        entry.id,
        entry.group,
        entry.libraries.length === total ? "all" : entry.libraries.join(", "),
        entry.description,
      ]),
      figuresFrom: 4,
    }),
    "",
    `Roughly, building the subject aside: bench ${String(catalog.estimatedSeconds.bench)}s · ` +
      `bench --quick ${String(catalog.estimatedSeconds.quick)}s · bench ab ${String(catalog.estimatedSeconds.ab)}s. ` +
      "Give a command that long a timeout, or run it in the background.",
  ].join("\n");
}
