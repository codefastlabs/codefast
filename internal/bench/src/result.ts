/** A run's result: the one document a bench run writes under `bench-results/` and every report renders. */
import type { ChildResponse, Fingerprint } from "#protocol";
import type { Scenario } from "#scenario";
import { geomean, median, spread } from "#stats";

/**
 * The schema version a run file carries; bumped when a reader would misread the new shape.
 *
 * @since 0.0.0
 */
export const RESULT_SCHEMA = 1;

/**
 * A library in the run.
 *
 * @since 0.0.0
 */
export interface LibraryEntry {
  readonly name: string;
  readonly version: string;
  readonly role: "subject" | "competitor";
}

/**
 * One library's figure for one scenario.
 *
 * @since 0.0.0
 */
export interface Cell {
  /** The median over rounds of each round's median sample, in logical operations per second. */
  readonly opsPerSecond: number;
  /** How far apart the rounds landed, as a fraction of `opsPerSecond`. */
  readonly spread: number;
}

/**
 * One scenario with every library's cell; `null` where a library has no figure.
 *
 * @since 0.0.0
 */
export interface ScenarioRow {
  readonly id: string;
  readonly group: string;
  readonly description: string;
  readonly batch: number;
  readonly cells: Readonly<Record<string, Cell | null>>;
}

/**
 * A spread above this, on either side of a ratio, marks the ratio as a direction rather than a figure.
 *
 * @since 0.0.0
 */
export const NOISY_SPREAD = 0.2;

/**
 * Whether a cell measured over `rounds` rounds spread past {@link NOISY_SPREAD}, judged as the tables print it.
 *
 * @since 0.0.0
 */
export function isNoisyCell(rounds: number, spread: number): boolean {
  // Judge the spread as the table prints it, so a cell reading ±20% never carries the mark.
  return rounds >= 2 && Math.round(spread * 100) > Math.round(NOISY_SPREAD * 100);
}

/**
 * A row where the subject is slower than one competitor.
 *
 * @since 0.0.0
 */
export interface BehindRow {
  readonly id: string;
  /** Subject throughput over the competitor's, below 1. */
  readonly ratio: number;
  /** Whether either side spread past {@link NOISY_SPREAD}: a direction, not a figure. */
  readonly noisy: boolean;
}

/**
 * The subject against one competitor, over the scenarios both have a figure for.
 *
 * @since 0.0.0
 */
export interface CompetitorSummary {
  readonly library: string;
  readonly compared: number;
  /** Scenarios where the subject is faster. */
  readonly wins: number;
  readonly losses: number;
  /** Every scenario the subject loses, furthest behind first. */
  readonly behind: ReadonlyArray<BehindRow>;
  /** Geometric mean of subject throughput over competitor throughput; `null` when nothing was compared. */
  readonly geomeanRatio: number | null;
  readonly medianRatio: number | null;
}

/**
 * A scenario that failed in one library.
 *
 * @since 0.0.0
 */
export interface Failure {
  readonly library: string;
  readonly id: string;
  readonly message: string;
}

/**
 * Everything a run produced.
 *
 * @since 0.0.0
 */
export interface RunResult {
  readonly schema: typeof RESULT_SCHEMA;
  readonly title: string;
  readonly createdAt: string;
  readonly rounds: number;
  readonly seed: number;
  readonly quick: boolean;
  readonly fingerprint: Fingerprint;
  readonly libraries: ReadonlyArray<LibraryEntry>;
  readonly scenarios: ReadonlyArray<ScenarioRow>;
  readonly summary: ReadonlyArray<CompetitorSummary>;
  readonly failures: ReadonlyArray<Failure>;
}

/**
 * What `buildRunResult` reduces.
 *
 * @since 0.0.0
 */
export interface RunInput {
  readonly title: string;
  readonly createdAt: string;
  readonly seed: number;
  readonly quick: boolean;
  /** Subject first. */
  readonly libraries: ReadonlyArray<LibraryEntry>;
  readonly scenarios: ReadonlyArray<Scenario<never>>;
  /** Every round's response, per library name. */
  readonly responses: ReadonlyMap<string, ReadonlyArray<ChildResponse>>;
}

/** Each round's figure for every scenario a library measured: the median of that round's samples. */
function roundFigures(responses: ReadonlyArray<ChildResponse>): Map<string, Array<number>> {
  const figures = new Map<string, Array<number>>();
  for (const response of responses) {
    for (const { id, opsPerSecond } of response.samples) {
      const list = figures.get(id) ?? [];
      list.push(median(opsPerSecond));
      figures.set(id, list);
    }
  }
  return figures;
}

function summarize(
  library: string,
  ratios: ReadonlyArray<number>,
  behind: ReadonlyArray<BehindRow>,
): CompetitorSummary {
  return {
    library,
    compared: ratios.length,
    wins: ratios.filter((ratio) => ratio > 1).length,
    losses: ratios.filter((ratio) => ratio < 1).length,
    behind,
    geomeanRatio: ratios.length === 0 ? null : geomean(ratios),
    medianRatio: ratios.length === 0 ? null : median(ratios),
  };
}

/**
 * Returns a failure for every library whose digest of a scenario differs from the subject's, or, where the subject
 * has none, from the first library that has one.
 *
 * @param libraries - Library names, subject first.
 * @param responses - One response per library, in the same order; `undefined` where a library has none.
 *
 * @since 0.0.0
 */
export function digestMismatches(
  libraries: ReadonlyArray<string>,
  responses: ReadonlyArray<ChildResponse | undefined>,
): Array<Failure> {
  const ids = new Set(responses.flatMap((response) => Object.keys(response?.digests ?? {})));
  const failures: Array<Failure> = [];
  for (const id of ids) {
    const index = responses.findIndex((response) => response?.digests[id] !== undefined);
    const reference = responses[index]?.digests[id];
    responses.forEach((response, other) => {
      const digest = response?.digests[id];
      if (digest !== undefined && digest !== reference) {
        failures.push({
          library: libraries[other] ?? "unknown",
          id,
          message: `output differs from ${libraries[index] ?? "unknown"}'s`,
        });
      }
    });
  }
  return failures;
}

/**
 * Reduces every round's responses to one result.
 *
 * @throws Error when the subject has no response.
 *
 * @since 0.0.0
 */
export function buildRunResult(input: RunInput): RunResult {
  const [subject, ...competitors] = input.libraries;
  const subjectResponses = subject === undefined ? undefined : input.responses.get(subject.name);
  const fingerprint = subjectResponses?.[0]?.fingerprint;
  if (subject === undefined || fingerprint === undefined) {
    throw new Error("The subject produced no response");
  }
  const failures = new Map<string, Failure>();
  const record = (failure: Failure): void => {
    failures.set(`${failure.library}\0${failure.id}\0${failure.message}`, failure);
  };
  for (const library of input.libraries) {
    for (const response of input.responses.get(library.name) ?? []) {
      for (const failure of response.failures) {
        record({ library: library.name, ...failure });
      }
    }
  }
  const names = input.libraries.map((library) => library.name);
  const rounds = Math.max(0, ...[...input.responses.values()].map((responses) => responses.length));
  for (let round = 0; round < rounds; round += 1) {
    for (const mismatch of digestMismatches(
      names,
      names.map((name) => input.responses.get(name)?.[round]),
    )) {
      record(mismatch);
    }
  }
  const failed = new Set([...failures.values()].map((failure) => `${failure.library}\0${failure.id}`));
  const figures = new Map(
    input.libraries.map((library) => [library.name, roundFigures(input.responses.get(library.name) ?? [])]),
  );
  const scenarios: Array<ScenarioRow> = input.scenarios.map((scenario) => {
    const cells: Record<string, Cell | null> = {};
    for (const library of input.libraries) {
      // A library that failed a row in any round, or did different work, has no figure for it.
      const figure = failed.has(`${library.name}\0${scenario.id}`)
        ? undefined
        : figures.get(library.name)?.get(scenario.id);
      cells[library.name] = figure === undefined ? null : { opsPerSecond: median(figure), spread: spread(figure) };
    }
    return {
      id: scenario.id,
      group: scenario.group,
      description: scenario.description,
      batch: scenario.batch,
      cells,
    };
  });
  const summary = competitors.map((competitor) => {
    const compared = scenarios.flatMap((row) => {
      const mine = row.cells[subject.name];
      const theirs = row.cells[competitor.name];
      return mine == null || theirs == null
        ? []
        : [{ id: row.id, ratio: mine.opsPerSecond / theirs.opsPerSecond, sides: [mine, theirs] }];
    });
    const behind = compared
      .filter(({ ratio }) => ratio < 1)
      .sort((left, right) => left.ratio - right.ratio)
      .map(({ id, ratio, sides }) => ({
        id,
        ratio,
        noisy: sides.some((cell) => isNoisyCell(rounds, cell.spread)),
      }));
    return summarize(
      competitor.name,
      compared.map(({ ratio }) => ratio),
      behind,
    );
  });
  return {
    schema: RESULT_SCHEMA,
    title: input.title,
    createdAt: input.createdAt,
    rounds,
    seed: input.seed,
    quick: input.quick,
    fingerprint,
    libraries: input.libraries,
    scenarios,
    summary,
    failures: [...failures.values()],
  };
}

/**
 * Subject throughput over a competitor's on one row, or `null` when either has no figure.
 *
 * @since 0.0.0
 */
export function ratioOf(row: ScenarioRow, subject: string, competitor: string): number | null {
  const mine = row.cells[subject];
  const theirs = row.cells[competitor];
  return mine == null || theirs == null ? null : mine.opsPerSecond / theirs.opsPerSecond;
}
