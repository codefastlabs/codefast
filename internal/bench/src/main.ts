/**
 * A suite's whole bench script: parse the command line, run the command, and print its document — the text report by
 * default, JSON with `--json`. The document goes to stdout; progress and notices go to stderr.
 */
import { resolve } from "node:path";

import { renderAbReport, runAb } from "#ab";
import { buildWorkingTree } from "#build";
import { checkPassed, renderCheck, runCheck } from "#check";
import { compareResults, renderDiff } from "#diff";
import { newestRunFile, readCommittedResult, readResult } from "#files";
import type { Invocation } from "#flags";
import { parseFlags, USAGE } from "#flags";
import { assertKnownScenarios, selectLibraries } from "#libraries";
import { renderCatalog, runList } from "#list";
import { renderProfile, runProfile } from "#profile";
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
      if (invocation.library !== null) {
        selectLibraries(suite, [invocation.library], { requireSubject: false });
      }
      return;
    case "diff":
    case "list":
      return;
  }
}

async function execute(suite: SuiteConfig, invocation: Invocation): Promise<Outcome> {
  switch (invocation.command) {
    case "bench": {
      console.error(`Building ${suite.subjectPackage.name}…`);
      buildWorkingTree(suite.subjectPackage.name, suite.directory);
      const outcome = await runBench(suite, invocation, selectLibraries(suite, invocation.libraries));
      console.error(`Wrote ${outcome.runFile}`);
      const sections = [renderConsoleReport(outcome.result)];
      if (outcome.replaced !== null) {
        sections.push("", "Against the committed result it replaces:", "", renderDiff(outcome.replaced));
      }
      if (outcome.saved !== null) {
        console.error(`Saved ${outcome.saved.join(" and ")}`);
      }
      const failed = outcome.result.failures.length > 0;
      return { document: outcome.result, text: sections.join("\n"), exitCode: failed ? 1 : 0 };
    }
    case "check": {
      console.error(`Building ${suite.subjectPackage.name}…`);
      buildWorkingTree(suite.subjectPackage.name, suite.directory);
      const result = await runCheck(suite, invocation, selectLibraries(suite, invocation.libraries));
      return { document: result, text: renderCheck(result), exitCode: checkPassed(result) ? 0 : 1 };
    }
    case "ab": {
      const result = await runAb(suite, invocation);
      const failed = result.failures.length > 0 || result.missing.length > 0;
      return { document: result, text: renderAbReport(result), exitCode: failed ? 1 : 0 };
    }
    case "diff": {
      const committed = readCommittedResult(suite.directory);
      if (committed === null) {
        throw new Error("The suite has no committed results.json to compare with; run bench --save first");
      }
      const path = invocation.run === null ? newestRunFile(suite.directory) : resolve(invocation.run);
      if (path === null) {
        throw new Error("No run under bench-results/ to compare; run bench first, or name a run file");
      }
      console.error(`Comparing ${path} with the committed results.json`);
      const diff = compareResults(committed, readResult(path));
      return { document: diff, text: renderDiff(diff), exitCode: 0 };
    }
    case "list": {
      const catalog = await runList(suite);
      return { document: catalog, text: renderCatalog(catalog), exitCode: 0 };
    }
    case "profile": {
      const result = await runProfile(suite, invocation);
      return { document: result, text: renderProfile(result), exitCode: result.failures.length > 0 ? 1 : 0 };
    }
  }
}

/**
 * Runs a suite from its command line and sets the process exit code: 0 when the command succeeded, 1 when it found a
 * failure, 2 when the command line was wrong.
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
  const outcome = await execute(suite, invocation);
  console.log(invocation.json ? JSON.stringify(outcome.document, null, 2) : outcome.text);
  process.exitCode = outcome.exitCode;
}
