/** `check`: every row's check and digest on every library; times nothing. */
import type { CheckInvocation } from "#flags";
import type { ChildResponse } from "#protocol";
import type { Failure } from "#result";
import { digestMismatches } from "#result";
import { runChildProcess } from "#spawn";
import type { LibraryConfig, SuiteConfig } from "#suite";

/**
 * The schema version a check document carries; bumped when a reader would misread the new shape.
 *
 * @since 0.0.0
 */
export const CHECK_SCHEMA = 1;

/**
 * How one library fared on one row: checked and agreeing, failed or disagreeing, or not implemented.
 *
 * @since 0.0.0
 */
export type Mark = "pass" | "fail" | "absent";

/**
 * One row's marks, and with `--show`, every library's digest of it.
 *
 * @since 0.0.0
 */
export interface CheckRow {
  readonly id: string;
  readonly marks: Readonly<Record<string, Mark>>;
  /** Each library's digest, present only with `--show` and only for libraries that produced one. */
  readonly digests?: Readonly<Record<string, string>> | undefined;
}

/**
 * What a check found: the document `check --json` prints.
 *
 * @since 0.0.0
 */
export interface CheckResult {
  readonly schema: typeof CHECK_SCHEMA;
  readonly libraries: ReadonlyArray<string>;
  readonly rows: ReadonlyArray<CheckRow>;
  /** Every failed check and every digest that differs from the subject's; empty when the check passed. */
  readonly failures: ReadonlyArray<Failure>;
}

/**
 * Builds a check's rows from every library's response, failures and digest mismatches marked.
 *
 * @since 0.0.0
 */
export function checkRows(
  suite: SuiteConfig,
  invocation: Pick<CheckInvocation, "only" | "show">,
  libraries: ReadonlyArray<LibraryConfig>,
  responses: ReadonlyArray<ChildResponse>,
  failures: ReadonlyArray<Failure>,
): Array<CheckRow> {
  const { only } = invocation;
  return suite.scenarios
    .filter((scenario) => only === null || only.includes(scenario.id))
    .map((scenario) => {
      const marks: Record<string, Mark> = {};
      const digests: Record<string, string> = {};
      responses.forEach((response, index) => {
        const name = libraries[index]?.name ?? "unknown";
        const failed = failures.some((failure) => failure.library === name && failure.id === scenario.id);
        marks[name] = !response.implemented.includes(scenario.id) ? "absent" : failed ? "fail" : "pass";
        const digest = response.digests[scenario.id];
        if (digest !== undefined) {
          digests[name] = digest;
        }
      });
      return invocation.show ? { id: scenario.id, marks, digests } : { id: scenario.id, marks };
    });
}

/**
 * Runs every selected row's check on every selected library.
 *
 * @since 0.0.0
 */
export async function runCheck(
  suite: SuiteConfig,
  invocation: CheckInvocation,
  libraries: ReadonlyArray<LibraryConfig>,
): Promise<CheckResult> {
  const request = { mode: "check", only: invocation.only, seed: invocation.seed, sampling: "quick" } as const;
  const responses: Array<ChildResponse> = [];
  for (const library of libraries) {
    responses.push(await runChildProcess(suite.directory, library, request));
  }
  const names = libraries.map((library) => library.name);
  const failures: Array<Failure> = [
    ...responses.flatMap((response, index) =>
      response.failures.map((failure) => ({ library: names[index] ?? "unknown", ...failure })),
    ),
    ...digestMismatches(names, responses),
  ];
  return {
    schema: CHECK_SCHEMA,
    libraries: names,
    rows: checkRows(suite, invocation, libraries, responses, failures),
    failures,
  };
}

const SYMBOLS: Readonly<Record<Mark, string>> = { pass: "✓", fail: "✗", absent: "—" };

function indent(text: string): string {
  return text
    .split("\n")
    .map((line) => `      ${line}`)
    .join("\n");
}

/**
 * Renders a check for the terminal: one line per row, a mark per library, then digests and anything wrong.
 *
 * @since 0.0.0
 */
export function renderCheck(result: CheckResult): string {
  const lines = [`scenario · ${result.libraries.join(" · ")}`];
  for (const row of result.rows) {
    lines.push(`${row.id} · ${result.libraries.map((name) => SYMBOLS[row.marks[name] ?? "absent"]).join(" · ")}`);
    for (const [library, digest] of Object.entries(row.digests ?? {})) {
      lines.push(`    ${library}:`, indent(digest));
    }
  }
  lines.push("", "✓ checked, and its digest matches the subject's · ✗ failed or differs · — not implemented");
  if (result.failures.length > 0) {
    lines.push("", "Failures:", ...result.failures.map((f) => `  ${f.library} · ${f.id}: ${f.message}`));
  }
  return lines.join("\n");
}
