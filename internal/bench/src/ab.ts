/** `ab`: two builds of the subject, paired and alternating, with a verdict per row. */
import { realpathSync } from "node:fs";
import { extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { Redirect } from "#ab-redirect";
import { REDIRECT_ARGUMENT_PREFIX } from "#ab-redirect";
import { buildRef, buildWorkingTree, hashDirectory } from "#build";
import type { AbInvocation } from "#flags";
import { resolveRounds } from "#flags";
import type { ChildResponse, Fingerprint, ScenarioFailure } from "#protocol";
import { fingerprintLine, formatOps, formatRatio, renderText } from "#report";
import { runChildProcess } from "#spawn";
import { median } from "#stats";
import type { SuiteConfig } from "#suite";
import type { Judgement, Verdict } from "#verdict";
import { judge, MIN_EFFECT, SIGNIFICANCE } from "#verdict";

/**
 * The schema version an `ab` file carries; bumped when a reader would misread the new shape.
 *
 * @since 0.0.0
 */
export const AB_SCHEMA = 1;

/**
 * One scenario's A/B outcome: the figures of both sides, every round's ratio, and the verdict on them.
 *
 * @since 0.0.0
 */
export interface AbRow extends Judgement {
  readonly id: string;
  /** The median over rounds of each side's round figure. */
  readonly baseOpsPerSecond: number;
  readonly newOpsPerSecond: number;
  /** New throughput over base, per round: above 1 means the working tree was faster that round. */
  readonly roundRatios: ReadonlyArray<number>;
}

/**
 * A scenario that failed on one side.
 *
 * @since 0.0.0
 */
export interface AbFailure extends ScenarioFailure {
  readonly side: "base" | "new";
}

/**
 * Everything an `ab` run produced: the document `--json` prints and `bench-results/ab-<time>.json` holds.
 *
 * @since 0.0.0
 */
export interface AbResult {
  readonly schema: typeof AB_SCHEMA;
  readonly title: string;
  readonly createdAt: string;
  readonly subject: string;
  readonly base: { readonly ref: string; readonly commit: string };
  /** Whether the base build's `dist/` is byte-identical to the working tree's: if so, every difference is noise. */
  readonly identicalBuilds: boolean;
  readonly rounds: number;
  readonly seed: number;
  readonly quick: boolean;
  readonly fingerprint: Fingerprint;
  /** The thresholds the verdicts were reached with. */
  readonly thresholds: { readonly minEffect: number; readonly significance: number };
  readonly rows: ReadonlyArray<AbRow>;
  /** How many rows reached each verdict. */
  readonly summary: Readonly<Record<Verdict, number>>;
  readonly failures: ReadonlyArray<AbFailure>;
  /** Ids that were asked for but not measured on both sides. */
  readonly missing: ReadonlyArray<string>;
}

function figures(response: ChildResponse): Map<string, number> {
  return new Map(response.samples.map(({ id, opsPerSecond }) => [id, median(opsPerSecond)]));
}

/**
 * Pairs each round's base and new figures into one judged row per scenario both sides measured.
 *
 * @since 0.0.0
 */
export function pairRounds(
  ids: ReadonlyArray<string>,
  rounds: ReadonlyArray<readonly [base: ChildResponse, next: ChildResponse]>,
): Array<AbRow> {
  const perRound = rounds.map(([base, next]) => [figures(base), figures(next)] as const);
  return ids.flatMap((id) => {
    const pairs = perRound.flatMap(([base, next]) => {
      const baseFigure = base.get(id);
      const newFigure = next.get(id);
      return baseFigure === undefined || newFigure === undefined ? [] : [[baseFigure, newFigure] as const];
    });
    if (pairs.length === 0) {
      return [];
    }
    const roundRatios = pairs.map(([base, next]) => next / base);
    return [
      {
        id,
        baseOpsPerSecond: median(pairs.map(([base]) => base)),
        newOpsPerSecond: median(pairs.map(([, next]) => next)),
        roundRatios,
        ...judge(roundRatios),
      },
    ];
  });
}

/**
 * Counts the rows that reached each verdict.
 *
 * @since 0.0.0
 */
export function summarizeVerdicts(rows: ReadonlyArray<AbRow>): Record<Verdict, number> {
  const summary: Record<Verdict, number> = { faster: 0, slower: 0, unchanged: 0, inconclusive: 0 };
  for (const row of rows) {
    summary[row.verdict] += 1;
  }
  return summary;
}

/** The path of the redirect module beside this one, in whichever of `src` or `dist` is running. */
function redirectModuleUrl(): string {
  const here = fileURLToPath(import.meta.url);
  return new URL(`./ab-redirect${extname(here)}`, import.meta.url).href;
}

/**
 * The two builds `ab` alternates: the base commit, and the redirect that swaps its `dist/` in for the working tree's.
 *
 * @since 0.0.0
 */
export interface AbBuilds {
  readonly commit: string;
  readonly redirect: Redirect;
}

/**
 * Builds the subject at the invocation's base ref and from the working tree, and returns the redirect between them.
 *
 * @since 0.0.0
 */
export function buildAbSides(suite: SuiteConfig, invocation: AbInvocation): AbBuilds {
  const packageDirectory = resolve(suite.directory, suite.subjectPackage.directory);
  console.error(`Building ${suite.subjectPackage.name} at ${invocation.base}…`);
  const base = buildRef(packageDirectory, invocation.base);
  console.error(`Building ${suite.subjectPackage.name} from the working tree…`);
  buildWorkingTree(suite.subjectPackage.name, suite.directory);
  // Node resolves modules to real paths, so the redirect matches on them too.
  return {
    commit: base.commit,
    redirect: {
      from: realpathSync(resolve(packageDirectory, "dist")),
      to: realpathSync(resolve(base.directory, "dist")),
    },
  };
}

/**
 * Times the two builds, alternating which goes first, and returns the judged result.
 *
 * @throws Error when the redirect did not swap the base build in, or swapped it into the new side.
 *
 * @since 0.0.0
 */
export async function runAb(suite: SuiteConfig, invocation: AbInvocation, builds: AbBuilds): Promise<AbResult> {
  const { commit, redirect } = builds;
  const identicalBuilds = hashDirectory(redirect.from) === hashDirectory(redirect.to);
  const baseOverrides = {
    execArgv: ["--import", redirectModuleUrl()],
    args: [`${REDIRECT_ARGUMENT_PREFIX}${JSON.stringify(redirect)}`],
  };
  const roundCount = resolveRounds(invocation, 1);
  if (roundCount % 2 !== 0) {
    console.error(`${String(roundCount)} rounds: the two sides do not go first equally often`);
  }
  const rounds: Array<readonly [ChildResponse, ChildResponse]> = [];
  const failures: Array<AbFailure> = [];
  const sampling = invocation.quick ? "quick" : "default";
  for (let round = 0; round < roundCount; round += 1) {
    const request = { mode: "measure", only: invocation.only, seed: invocation.seed + round, sampling } as const;
    const runBase = (): Promise<ChildResponse> =>
      runChildProcess(suite.directory, suite.subject, request, baseOverrides);
    const runNew = (): Promise<ChildResponse> => runChildProcess(suite.directory, suite.subject, request);
    console.error(`round ${String(round + 1)}/${String(roundCount)}`);
    const baseFirst = round % 2 === 0;
    const first = await (baseFirst ? runBase() : runNew());
    const second = await (baseFirst ? runNew() : runBase());
    const [baseResponse, newResponse] = baseFirst ? [first, second] : [second, first];
    if (!baseResponse.redirected || newResponse.redirected) {
      throw new Error("The base build was not swapped in as expected; the A/B would compare a build with itself");
    }
    failures.push(
      ...baseResponse.failures.map((failure) => ({ ...failure, side: "base" as const })),
      ...newResponse.failures.map((failure) => ({ ...failure, side: "new" as const })),
    );
    rounds.push([baseResponse, newResponse]);
  }
  const firstNew = rounds[0]?.[1];
  if (firstNew === undefined) {
    throw new Error("ab ran no rounds");
  }
  // Without ids, every row the subject implements; with them, exactly those asked for.
  const ids = invocation.only ?? firstNew.implemented;
  const rows = pairRounds(ids, rounds);
  return {
    schema: AB_SCHEMA,
    title: suite.title,
    createdAt: new Date().toISOString(),
    subject: suite.subject.name,
    base: { ref: invocation.base, commit },
    identicalBuilds,
    rounds: roundCount,
    seed: invocation.seed,
    quick: invocation.quick,
    fingerprint: firstNew.fingerprint,
    thresholds: { minEffect: MIN_EFFECT, significance: SIGNIFICANCE },
    rows,
    summary: summarizeVerdicts(rows),
    failures,
    missing: ids.filter((id) => !rows.some((row) => row.id === id)),
  };
}

function formatRange(row: AbRow): string {
  return `${row.low.toFixed(2)}–${row.high.toFixed(2)}×`;
}

/**
 * Renders an `ab` result for the terminal: one judged row per scenario, then the tally and anything that went wrong.
 *
 * @since 0.0.0
 */
export function renderAbReport(result: AbResult): string {
  const { summary } = result;
  const sections = [
    `${result.subject}: working tree vs ${result.base.ref} (${result.base.commit.slice(0, 12)})`,
    `${fingerprintLine(result.fingerprint)} · ${String(result.rounds)} rounds, alternating · seed ${String(result.seed)}`,
    "",
    renderText({
      headers: ["Scenario", "Base ops/s", "New ops/s", "Ratio", "Rounds", "Verdict"],
      figuresFrom: 1,
      rows: result.rows.map((row) => [
        row.id,
        formatOps(row.baseOpsPerSecond),
        formatOps(row.newOpsPerSecond),
        formatRatio(row.ratio),
        formatRange(row),
        row.verdict,
      ]),
    }),
    "",
    `Ratio is new over base throughput, the median of the rounds; Rounds is their lowest and highest. A verdict needs ` +
      `a change of at least ${String(result.thresholds.minEffect * 100)}% and rounds that agree on its direction ` +
      `(sign test, p < ${String(result.thresholds.significance)}).`,
    `${String(result.rows.length)} rows: ${String(summary.faster)} faster · ${String(summary.slower)} slower · ` +
      `${String(summary.unchanged)} unchanged · ${String(summary.inconclusive)} inconclusive`,
  ];
  if (result.identicalBuilds) {
    sections.push("The base and working-tree builds are byte-identical: every difference here is noise.");
  }
  if (summary.inconclusive > 0) {
    sections.push("An inconclusive row needs more rounds (--rounds 10 lets one round dissent) before it is claimed.");
  }
  if (result.failures.length > 0) {
    sections.push("", "Failures:", ...result.failures.map((f) => `  ${f.side} · ${f.id}: ${f.message}`));
  }
  if (result.missing.length > 0) {
    sections.push("", `Not measured on both sides: ${result.missing.join(", ")}`);
  }
  return sections.join("\n");
}
