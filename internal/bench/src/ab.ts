/** `ab`: two builds of the subject, paired and alternating, on the scenarios named. */
import { realpathSync } from "node:fs";
import { extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { Redirect } from "#ab-redirect";
import { REDIRECT_ARGUMENT_PREFIX } from "#ab-redirect";
import { buildRef, buildWorkingTree } from "#build";
import type { Flags } from "#flags";
import { resolveRounds } from "#flags";
import type { ChildResponse, ScenarioFailure } from "#protocol";
import { formatOps, formatRatio } from "#report";
import { runChildProcess } from "#spawn";
import { median } from "#stats";
import type { SuiteConfig } from "#suite";

/** One scenario's A/B outcome: new over base throughput, overall and per round. */
export interface AbRow {
  readonly id: string;
  readonly baseOpsPerSecond: number;
  readonly newOpsPerSecond: number;
  /** New throughput over base: above 1 means the working tree is faster. */
  readonly ratio: number;
  readonly roundRatios: ReadonlyArray<number>;
}

function figures(response: ChildResponse): Map<string, number> {
  return new Map(response.samples.map(({ id, opsPerSecond }) => [id, median(opsPerSecond)]));
}

/** Pairs each round's base and new figures into one row per scenario both sides measured. */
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
    const baseOpsPerSecond = median(pairs.map(([base]) => base));
    const newOpsPerSecond = median(pairs.map(([, next]) => next));
    return [
      {
        id,
        baseOpsPerSecond,
        newOpsPerSecond,
        ratio: newOpsPerSecond / baseOpsPerSecond,
        roundRatios: pairs.map(([base, next]) => next / base),
      },
    ];
  });
}

/** The path of the redirect module beside this one, in whichever of `src` or `dist` is running. */
function redirectModuleUrl(): string {
  const here = fileURLToPath(import.meta.url);
  return new URL(`./ab-redirect${extname(here)}`, import.meta.url).href;
}

/**
 * Runs `ab` and returns the process exit code.
 *
 * @throws Error when the redirect did not swap the base build in, or swapped it into the new side.
 */
export async function runAb(suite: SuiteConfig, flags: Flags): Promise<number> {
  const ids = flags.only ?? [];
  const packageDirectory = resolve(suite.directory, suite.subjectPackage.directory);
  console.error(`Building ${suite.subjectPackage.name} at ${flags.base}…`);
  const base = buildRef(packageDirectory, flags.base);
  console.error(`Building ${suite.subjectPackage.name} from the working tree…`);
  buildWorkingTree(suite.subjectPackage.name, suite.directory);
  // Node resolves modules to real paths, so the redirect matches on them too.
  const redirect: Redirect = {
    from: realpathSync(resolve(packageDirectory, "dist")),
    to: realpathSync(resolve(base.directory, "dist")),
  };
  const baseOverrides = {
    execArgv: ["--import", redirectModuleUrl()],
    args: [`${REDIRECT_ARGUMENT_PREFIX}${JSON.stringify(redirect)}`],
  };
  const roundCount = resolveRounds(flags, 1);
  if (roundCount % 2 !== 0) {
    console.error(`${String(roundCount)} rounds: the two sides do not go first equally often`);
  }
  const rounds: Array<readonly [ChildResponse, ChildResponse]> = [];
  const failures: Array<ScenarioFailure & { readonly side: string }> = [];
  for (let round = 0; round < roundCount; round += 1) {
    const request = { mode: "measure", only: ids, seed: flags.seed + round, quick: flags.quick } as const;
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
      ...baseResponse.failures.map((failure) => ({ ...failure, side: "base" })),
      ...newResponse.failures.map((failure) => ({ ...failure, side: "new" })),
    );
    rounds.push([baseResponse, newResponse]);
  }
  const rows = pairRounds(ids, rounds);
  console.log(`${suite.subject.name}: working tree vs ${flags.base} (${base.commit.slice(0, 12)})`);
  console.log(`${String(roundCount)} rounds, alternating; ratio is new over base throughput, above 1× is faster.`);
  for (const row of rows) {
    console.log(
      `${row.id}  base ${formatOps(row.baseOpsPerSecond)}  new ${formatOps(row.newOpsPerSecond)}  ` +
        `${formatRatio(row.ratio)}  rounds ${row.roundRatios.map((ratio) => formatRatio(ratio)).join(" ")}`,
    );
  }
  for (const failure of failures) {
    console.error(`${failure.side} · ${failure.id}: ${failure.message}`);
  }
  const missing = ids.filter((id) => !rows.some((row) => row.id === id));
  if (missing.length > 0) {
    console.error(`Not measured on both sides: ${missing.join(", ")}`);
  }
  return failures.length > 0 || missing.length > 0 ? 1 : 0;
}
