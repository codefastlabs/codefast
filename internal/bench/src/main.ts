/**
 * A suite's whole bench script: parse the command line, run the command, and print its document — the text report by
 * default, JSON with `--json`. The document goes to stdout; progress and notices go to stderr.
 */
import { resolve } from "node:path";

import { buildAbSides, renderAbReport, runAb } from "#ab";
import { buildWorkingTree } from "#build";
import { renderCheck, runCheck } from "#check";
import { compareResults, renderDiff } from "#diff";
import { readResult, runFiles } from "#files";
import type { DiffInvocation, Invocation } from "#flags";
import { asksForHelp, parseFlags, USAGE } from "#flags";
import { assertKnownScenarios, selectLibraries } from "#libraries";
import { renderCatalog, runList } from "#list";
import { profileFailures, renderProfile, runProfile, validateProfile } from "#profile";
import { renderConsoleReport } from "#report";
import { runBench } from "#run";
import type { SuiteConfig } from "#suite";

/** A command's outcome: the document to print, how to render it as text, and the exit code. */
interface Outcome {
  readonly document: unknown;
  readonly text: string;
  readonly exitCode: number;
}

function validate(suite: SuiteConfig, invocation: Invocation): void {
  switch (invocation.command) {
    case "bench":
    case "check":
      selectLibraries(suite, invocation.libraries);
      assertKnownScenarios(suite, invocation.only);
      return;
    case "ab":
      assertKnownScenarios(suite, invocation.only);
      return;
    case "profile":
      assertKnownScenarios(suite, [invocation.id]);
      validateProfile(suite, invocation);
      return;
    case "diff":
    case "list":
      return;
  }
}

/**
 * Returns the two run files a diff compares, earlier first: the two newest when none are named, or the one named
 * against the newest.
 *
 * @throws Error when there are not two runs to compare.
 */
function diffFiles(suite: SuiteConfig, invocation: DiffInvocation): readonly [string, string] {
  const runs = runFiles(suite.directory);
  const after = invocation.after === null ? runs.at(-1) : resolve(invocation.after);
  const before = invocation.before === null ? runs.at(-2) : resolve(invocation.before);
  if (before === undefined || after === undefined || before === after) {
    throw new Error("diff needs two bench runs: run bench twice, or name the run files to compare");
  }
  return [before, after];
}

async function execute(suite: SuiteConfig, invocation: Invocation): Promise<Outcome> {
  switch (invocation.command) {
    case "bench": {
      console.error(`Building ${suite.subjectPackage.name}…`);
      buildWorkingTree(suite.subjectPackage.name, suite.directory);
      const outcome = await runBench(suite, invocation, selectLibraries(suite, invocation.libraries));
      console.error(`Wrote ${outcome.runFile}`);
      const failed = outcome.result.failures.length > 0;
      return { document: outcome.result, text: renderConsoleReport(outcome.result), exitCode: failed ? 1 : 0 };
    }
    case "check": {
      console.error(`Building ${suite.subjectPackage.name}…`);
      buildWorkingTree(suite.subjectPackage.name, suite.directory);
      const result = await runCheck(suite, invocation, selectLibraries(suite, invocation.libraries));
      return { document: result, text: renderCheck(result), exitCode: result.failures.length > 0 ? 1 : 0 };
    }
    case "ab": {
      const result = await runAb(suite, invocation, buildAbSides(suite, invocation));
      const failed = result.failures.length > 0 || result.missing.length > 0;
      return { document: result, text: renderAbReport(result), exitCode: failed ? 1 : 0 };
    }
    case "diff": {
      const [before, after] = diffFiles(suite, invocation);
      console.error(`Comparing ${after} with ${before}`);
      const diff = compareResults(readResult(before), readResult(after));
      return { document: diff, text: renderDiff(diff), exitCode: 0 };
    }
    case "list": {
      const catalog = await runList(suite);
      return { document: catalog, text: renderCatalog(catalog), exitCode: 0 };
    }
    case "profile": {
      console.error(`Building ${suite.subjectPackage.name}…`);
      buildWorkingTree(suite.subjectPackage.name, suite.directory);
      const result = await runProfile(suite, invocation);
      const failed = profileFailures(result).length > 0;
      return { document: result, text: renderProfile(result), exitCode: failed ? 1 : 0 };
    }
  }
}

/**
 * Runs a suite from its command line and sets the process exit code: 0 when the command succeeded, 1 when it found a
 * failure or could not run, 2 when the command line was wrong.
 *
 * @example
 * ```ts
 * await runSuiteMain(suite); // in the suite's bench entry
 * ```
 *
 * @since 0.0.0
 */
export async function runSuiteMain(
  suite: SuiteConfig,
  argv: ReadonlyArray<string> = process.argv.slice(2),
): Promise<void> {
  if (asksForHelp(argv)) {
    console.log(USAGE);
    return;
  }
  let invocation: Invocation;
  try {
    invocation = parseFlags(argv);
    validate(suite, invocation);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(USAGE);
    process.exitCode = 2;
    return;
  }
  let outcome: Outcome;
  try {
    outcome = await execute(suite, invocation);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
    return;
  }
  console.log(invocation.json ? JSON.stringify(outcome.document, null, 2) : outcome.text);
  process.exitCode = outcome.exitCode;
}
