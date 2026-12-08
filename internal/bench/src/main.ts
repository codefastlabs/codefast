/** A suite's whole bench script: parse the flags, then run `bench`, `check` or `ab`. */
import { runAb } from "#ab";
import { buildWorkingTree } from "#build";
import { checkSavedPage, readInstalledVersion, saveResult, writeRunFile } from "#files";
import type { Flags } from "#flags";
import { parseFlags, resolveRounds, USAGE } from "#flags";
import type { ChildResponse } from "#protocol";
import { rotated } from "#random";
import { renderConsoleReport } from "#report";
import type { LibraryEntry } from "#result";
import { buildRunResult, digestMismatches } from "#result";
import { runChildProcess } from "#spawn";
import type { LibraryConfig, SuiteConfig } from "#suite";

/**
 * Returns the libraries a run includes, subject first.
 *
 * @throws Error when `--library` names an unknown library or leaves the subject out.
 */
export function selectLibraries(suite: SuiteConfig, names: ReadonlyArray<string> | null): Array<LibraryConfig> {
  const all = [suite.subject, ...suite.competitors];
  if (names === null) {
    return all;
  }
  const unknown = names.filter((name) => !all.some((library) => library.name === name));
  if (unknown.length > 0) {
    throw new Error(`Unknown library: ${unknown.join(", ")}. Known: ${all.map((library) => library.name).join(", ")}`);
  }
  if (!names.includes(suite.subject.name)) {
    throw new Error(`--library must include the subject, ${suite.subject.name}`);
  }
  return all.filter((library) => names.includes(library.name));
}

/**
 * Checks that every id `--only` names is a scenario of the suite.
 *
 * @throws Error naming the unknown ids.
 */
export function assertKnownScenarios(suite: SuiteConfig, ids: ReadonlyArray<string> | null): void {
  const unknown = (ids ?? []).filter((id) => !suite.scenarios.some((scenario) => scenario.id === id));
  if (unknown.length > 0) {
    throw new Error(`Unknown scenario: ${unknown.join(", ")}`);
  }
}

/** Renders `check`'s coverage: one line per scenario it ran, a mark per library. */
export function renderCoverage(
  suite: SuiteConfig,
  flags: Pick<Flags, "only">,
  libraries: ReadonlyArray<LibraryConfig>,
  responses: ReadonlyArray<ChildResponse>,
): string {
  const header = `scenario · ${libraries.map((library) => library.name).join(" · ")}`;
  const only = flags.only;
  const lines = suite.scenarios
    .filter((scenario) => only === null || only.includes(scenario.id))
    .map((scenario) => {
      const marks = responses.map((response) => {
        if (!response.implemented.includes(scenario.id)) {
          return "—";
        }
        return response.failures.some((failure) => failure.id === scenario.id) ? "✗" : "✓";
      });
      return `${scenario.id} · ${marks.join(" · ")}`;
    });
  return [header, ...lines].join("\n");
}

async function runCheck(suite: SuiteConfig, flags: Flags, libraries: ReadonlyArray<LibraryConfig>): Promise<number> {
  const request = { mode: "check", only: flags.only, seed: flags.seed, quick: true } as const;
  const responses: Array<ChildResponse> = [];
  for (const library of libraries) {
    responses.push(await runChildProcess(suite.directory, library, request));
  }
  const mismatches = digestMismatches(
    libraries.map((library) => library.name),
    responses,
  );
  const marked = responses.map((response, index) => ({
    ...response,
    failures: [...response.failures, ...mismatches.filter((m) => m.library === libraries[index]?.name)],
  }));
  console.log(renderCoverage(suite, flags, libraries, marked));
  const failures = marked.flatMap((response, index) =>
    response.failures.map((failure) => `${String(libraries[index]?.name)} · ${failure.id}: ${failure.message}`),
  );
  const page = await checkSavedPage(suite.directory);
  if (page !== null) {
    failures.push(page);
  }
  for (const failure of failures) {
    console.error(failure);
  }
  return failures.length > 0 ? 1 : 0;
}

async function runBench(suite: SuiteConfig, flags: Flags, libraries: ReadonlyArray<LibraryConfig>): Promise<number> {
  const rounds = resolveRounds(flags, libraries.length);
  if (rounds > 1 && rounds % libraries.length !== 0) {
    console.error(
      `${String(rounds)} rounds over ${String(libraries.length)} libraries: not every library starts equally often`,
    );
  }
  const responses = new Map<string, Array<ChildResponse>>(libraries.map((library) => [library.name, []]));
  for (let round = 0; round < rounds; round += 1) {
    for (const library of rotated(libraries, round)) {
      console.error(`round ${String(round + 1)}/${String(rounds)} · ${library.name}`);
      const request = { mode: "measure", only: flags.only, seed: flags.seed + round, quick: flags.quick } as const;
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
    seed: flags.seed,
    quick: flags.quick,
    libraries: entries,
    scenarios: suite.scenarios.filter((scenario) => flags.only === null || flags.only.includes(scenario.id)),
    responses,
  });
  console.log(renderConsoleReport(result));
  console.log(`\nWrote ${writeRunFile(suite.directory, result)}`);
  if (flags.save) {
    if (result.failures.length > 0) {
      console.error("--save refuses a run with failures: fix them and run again");
      return 1;
    }
    const [resultPath, pagePath] = await saveResult(suite.directory, result);
    console.log(`Saved ${resultPath} and ${pagePath}`);
  }
  return result.failures.length > 0 ? 1 : 0;
}

/**
 * Runs a suite from its command line and sets the process exit code.
 *
 * @example
 * ```ts
 * await runSuiteMain(suite); // in the suite's bench entry
 * ```
 */
export async function runSuiteMain(
  suite: SuiteConfig,
  argv: ReadonlyArray<string> = process.argv.slice(2),
): Promise<void> {
  let flags: Flags;
  let libraries: Array<LibraryConfig>;
  try {
    flags = parseFlags(argv);
    libraries = selectLibraries(suite, flags.libraries);
    assertKnownScenarios(suite, flags.only);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(USAGE);
    process.exitCode = 2;
    return;
  }
  if (flags.command === "ab") {
    process.exitCode = await runAb(suite, flags);
    return;
  }
  console.error(`Building ${suite.subjectPackage.name}…`);
  buildWorkingTree(suite.subjectPackage.name, suite.directory);
  process.exitCode =
    flags.command === "check" ? await runCheck(suite, flags, libraries) : await runBench(suite, flags, libraries);
}
