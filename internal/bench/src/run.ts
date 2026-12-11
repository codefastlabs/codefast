/** `bench`: every library over several rounds, reduced to one result. */
import { readInstalledVersion, writeRunFile } from "#files";
import type { BenchInvocation } from "#flags";
import { resolveRounds } from "#flags";
import type { ChildResponse } from "#protocol";
import { rotated } from "#random";
import type { LibraryEntry, RunResult } from "#result";
import { buildRunResult } from "#result";
import { runChildProcess } from "#spawn";
import type { LibraryConfig, SuiteConfig } from "#suite";

/**
 * What a bench run produced.
 *
 * @since 0.0.0
 */
export interface BenchOutcome {
  readonly result: RunResult;
  /** Where the run file was written. */
  readonly runFile: string;
}

/**
 * Times `libraries` over the rounds the invocation asks for and writes the run file.
 *
 * @since 0.0.0
 */
export async function runBench(
  suite: SuiteConfig,
  invocation: BenchInvocation,
  libraries: ReadonlyArray<LibraryConfig>,
): Promise<BenchOutcome> {
  const rounds = resolveRounds(invocation, libraries.length);
  if (rounds > 1 && rounds % libraries.length !== 0) {
    console.error(
      `${String(rounds)} rounds over ${String(libraries.length)} libraries: not every library starts equally often`,
    );
  }
  const responses = new Map<string, Array<ChildResponse>>(libraries.map((library) => [library.name, []]));
  const sampling = invocation.quick ? "quick" : "default";
  for (let round = 0; round < rounds; round += 1) {
    for (const library of rotated(libraries, round)) {
      console.error(`round ${String(round + 1)}/${String(rounds)} · ${library.name}`);
      const request = { mode: "measure", only: invocation.only, seed: invocation.seed + round, sampling } as const;
      responses.get(library.name)?.push(await runChildProcess(suite.directory, library, request));
    }
  }
  const entries: Array<LibraryEntry> = libraries.map((library) => ({
    name: library.name,
    version: readInstalledVersion(suite.directory, library.packageName),
    role: library === suite.subject ? "subject" : "competitor",
  }));
  const result = buildRunResult({
    title: suite.title,
    createdAt: new Date().toISOString(),
    seed: invocation.seed,
    quick: invocation.quick,
    libraries: entries,
    scenarios: suite.scenarios.filter((scenario) => invocation.only === null || invocation.only.includes(scenario.id)),
    responses,
  });
  return { result, runFile: writeRunFile(suite.directory, "run", result) };
}
