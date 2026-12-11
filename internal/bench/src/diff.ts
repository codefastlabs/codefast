/**
 * A run against the committed result: whether the two are comparable at all, what changed in the suite, and which
 * ratios moved further than two separate runs move on their own.
 */
import type { Fingerprint } from "#protocol";
import { fingerprintLine, formatRatio, isNoisyCell, renderText } from "#report";
import type { RunResult } from "#result";
import { ratioOf } from "#result";
import { median } from "#stats";

/**
 * How far a ratio has to move between two separate runs before a diff lists it: past `1 + DRIFT_THRESHOLD` times its
 * old value, or below its inverse. Separate runs share no rounds, so a ratio moves between them on its own; a move
 * inside this says nothing.
 */
export const DRIFT_THRESHOLD = 0.25;

/** A fingerprint field that differs between two runs. */
export interface MachineDifference {
  readonly field: keyof Fingerprint;
  readonly before: string;
  readonly after: string;
}

/** A library whose installed version differs between two runs. */
export interface VersionChange {
  readonly library: string;
  readonly before: string | null;
  readonly after: string | null;
}

/** One subject-over-competitor ratio that moved past {@link DRIFT_THRESHOLD}. */
export interface RatioChange {
  readonly id: string;
  readonly competitor: string;
  readonly before: number;
  readonly after: number;
  /** `after / before`. */
  readonly change: number;
}

/** Everything a diff found: the document `diff --json` prints. */
export interface ResultDiff {
  readonly before: { readonly createdAt: string; readonly fingerprint: Fingerprint; readonly rounds: number };
  readonly after: { readonly createdAt: string; readonly fingerprint: Fingerprint; readonly rounds: number };
  /** Empty when both ran on the same runtime and hardware; otherwise their absolute figures do not compare. */
  readonly machine: ReadonlyArray<MachineDifference>;
  readonly versions: ReadonlyArray<VersionChange>;
  /** Rows only the newer result has, and rows it lacks. */
  readonly addedScenarios: ReadonlyArray<string>;
  readonly missingScenarios: ReadonlyArray<string>;
  /** The median, over rows both measured, of the subject's throughput after over before; `null` when none were. */
  readonly subjectThroughputChange: number | null;
  /** Ratios that moved past the threshold, both sides of each quiet; sorted by how far they moved. */
  readonly ratioChanges: ReadonlyArray<RatioChange>;
  readonly threshold: number;
}

const FINGERPRINT_FIELDS: ReadonlyArray<keyof Fingerprint> = ["node", "v8", "platform", "arch", "cpu", "cpuCount"];

/** Returns every fingerprint field that differs between two runs. */
export function machineDifferences(before: Fingerprint, after: Fingerprint): Array<MachineDifference> {
  return FINGERPRINT_FIELDS.filter((field) => before[field] !== after[field]).map((field) => ({
    field,
    before: String(before[field]),
    after: String(after[field]),
  }));
}

function subjectOf(result: RunResult): string | undefined {
  return result.libraries.find((library) => library.role === "subject")?.name;
}

/** Compares `after`, usually a fresh run, with `before`, usually the committed result. */
export function compareResults(before: RunResult, after: RunResult): ResultDiff {
  const subject = subjectOf(after) ?? subjectOf(before) ?? "";
  const beforeIds = new Set(before.scenarios.map((row) => row.id));
  const afterIds = new Set(after.scenarios.map((row) => row.id));
  const names = new Set([...before.libraries, ...after.libraries].map((library) => library.name));
  const versions = [...names].flatMap((library) => {
    const was = before.libraries.find((entry) => entry.name === library)?.version ?? null;
    const now = after.libraries.find((entry) => entry.name === library)?.version ?? null;
    return was === now ? [] : [{ library, before: was, after: now }];
  });
  const throughput: Array<number> = [];
  const ratioChanges: Array<RatioChange> = [];
  for (const row of after.scenarios) {
    const old = before.scenarios.find((candidate) => candidate.id === row.id);
    if (old === undefined) {
      continue;
    }
    const mine = row.cells[subject];
    const mineBefore = old.cells[subject];
    if (mine != null && mineBefore != null) {
      throughput.push(mine.opsPerSecond / mineBefore.opsPerSecond);
    }
    for (const competitor of names) {
      if (competitor === subject) {
        continue;
      }
      const was = ratioOf(old, subject, competitor);
      const now = ratioOf(row, subject, competitor);
      const quiet =
        [old.cells[subject], old.cells[competitor]].every((cell) => !isNoisyCell(before.rounds, cell?.spread ?? 0)) &&
        [row.cells[subject], row.cells[competitor]].every((cell) => !isNoisyCell(after.rounds, cell?.spread ?? 0));
      if (was === null || now === null || !quiet) {
        continue;
      }
      const change = now / was;
      if (Math.abs(Math.log(change)) > Math.log(1 + DRIFT_THRESHOLD)) {
        ratioChanges.push({ id: row.id, competitor, before: was, after: now, change });
      }
    }
  }
  ratioChanges.sort((left, right) => Math.abs(Math.log(right.change)) - Math.abs(Math.log(left.change)));
  return {
    before: { createdAt: before.createdAt, fingerprint: before.fingerprint, rounds: before.rounds },
    after: { createdAt: after.createdAt, fingerprint: after.fingerprint, rounds: after.rounds },
    machine: machineDifferences(before.fingerprint, after.fingerprint),
    versions,
    addedScenarios: [...afterIds].filter((id) => !beforeIds.has(id)),
    missingScenarios: [...beforeIds].filter((id) => !afterIds.has(id)),
    subjectThroughputChange: throughput.length === 0 ? null : median(throughput),
    ratioChanges,
    threshold: DRIFT_THRESHOLD,
  };
}

/**
 * Returns why `result` does not cover the suite as it stands: scenarios or libraries the suite has and the result
 * lacks, or the reverse. Empty when it covers exactly the suite.
 */
export function coverageGaps(
  result: RunResult,
  scenarioIds: ReadonlyArray<string>,
  libraryNames: ReadonlyArray<string>,
): Array<string> {
  const rows = result.scenarios.map((row) => row.id);
  const libraries = result.libraries.map((library) => library.name);
  const gaps: Array<string> = [];
  const absent = (from: ReadonlyArray<string>, to: ReadonlyArray<string>): Array<string> =>
    from.filter((item) => !to.includes(item));
  const noRow = absent(scenarioIds, rows);
  const oldRow = absent(rows, scenarioIds);
  const noLibrary = absent(libraryNames, libraries);
  const oldLibrary = absent(libraries, libraryNames);
  if (noRow.length > 0) {
    gaps.push(`results.json has no row for ${noRow.join(", ")}`);
  }
  if (oldRow.length > 0) {
    gaps.push(`results.json has rows the suite no longer declares: ${oldRow.join(", ")}`);
  }
  if (noLibrary.length > 0) {
    gaps.push(`results.json has no figures for ${noLibrary.join(", ")}`);
  }
  if (oldLibrary.length > 0) {
    gaps.push(`results.json has libraries the suite no longer runs: ${oldLibrary.join(", ")}`);
  }
  return gaps;
}

function formatChange(change: number): string {
  const percent = Math.round((change - 1) * 100);
  return `${percent >= 0 ? "+" : ""}${String(percent)}%`;
}

/** Names the drift threshold both ways: a ratio has to grow past `1 + threshold` or shrink past its inverse. */
function drift(threshold: number): string {
  return `+${String(Math.round(threshold * 100))}% or ${String(Math.round((1 / (1 + threshold) - 1) * 100))}%`;
}

/** Renders a diff for the terminal. */
export function renderDiff(diff: ResultDiff): string {
  const sections = [
    `Before: ${diff.before.createdAt} · ${fingerprintLine(diff.before.fingerprint)} · ${String(diff.before.rounds)} rounds`,
    `After:  ${diff.after.createdAt} · ${fingerprintLine(diff.after.fingerprint)} · ${String(diff.after.rounds)} rounds`,
  ];
  if (diff.machine.length > 0) {
    sections.push(
      "",
      `Different machine or runtime (${diff.machine.map((m) => `${m.field} ${m.before} → ${m.after}`).join(", ")}): ` +
        "absolute throughput does not compare, and ratios may shift with the hardware.",
    );
  }
  if (diff.versions.length > 0) {
    sections.push(
      "",
      "Versions:",
      ...diff.versions.map((v) => `  ${v.library} ${v.before ?? "(absent)"} → ${v.after ?? "(absent)"}`),
    );
  }
  if (diff.addedScenarios.length > 0) {
    sections.push("", `New rows: ${diff.addedScenarios.join(", ")}`);
  }
  if (diff.missingScenarios.length > 0) {
    sections.push("", `Rows not in the newer result: ${diff.missingScenarios.join(", ")}`);
  }
  if (diff.subjectThroughputChange !== null) {
    sections.push("", `Subject throughput, median over shared rows: ${formatChange(diff.subjectThroughputChange)}`);
  }
  sections.push(
    "",
    diff.ratioChanges.length === 0
      ? `No ratio moved past ${drift(diff.threshold)} on a row both sides measured quietly.`
      : renderText({
          headers: ["Scenario", "Competitor", "Before", "After", "Change"],
          figuresFrom: 2,
          rows: diff.ratioChanges.map((change) => [
            change.id,
            change.competitor,
            formatRatio(change.before),
            formatRatio(change.after),
            formatChange(change.change),
          ]),
        }),
    `Separate runs move a ratio on their own; only moves past ${drift(diff.threshold)} with both sides quiet ` +
      "are listed, and none of them is a claim: confirm a subject change with bench ab.",
  );
  return sections.join("\n");
}
