/** Renders a result for the terminal and as `RESULTS.md`. */
import type { Fingerprint } from "#protocol";
import type { RunResult, ScenarioRow } from "#result";
import { ratioOf } from "#result";

/** Formats a throughput compactly: `1.23M`, `456k`, `78.9`. */
export function formatOps(value: number): string {
  const units: ReadonlyArray<[number, string]> = [
    [1e9, "G"],
    [1e6, "M"],
    [1e3, "k"],
  ];
  for (const [size, suffix] of units) {
    // Compare after rounding, so 999.7 reads 1.00k rather than 1.00e+3.
    const scaled = (value / size).toPrecision(3);
    if (Number(scaled) >= 1) {
      return `${scaled}${suffix}`;
    }
  }
  return value.toPrecision(3);
}

/** Formats a subject-over-competitor ratio: `1.42×`, `—` when there is none. */
export function formatRatio(ratio: number | null): string {
  return ratio === null ? "—" : `${ratio.toFixed(2)}×`;
}

/** A spread above this, on either side of a ratio, marks the ratio as a direction rather than a figure. */
export const NOISY_SPREAD = 0.2;

/** The mark a ratio carries when either side's rounds spread past {@link NOISY_SPREAD}. */
const NOISY_MARK = "†";

function formatSpread(spread: number): string {
  return `±${Math.round(spread * 100)}%`;
}

/** A table the text and Markdown reports render. */
export type Table = {
  readonly headers: ReadonlyArray<string>;
  readonly rows: ReadonlyArray<ReadonlyArray<string>>;
  /** Columns from this index on hold figures and align right; text columns before it align left. */
  readonly figuresFrom?: number | undefined;
};

/** Renders `table` as aligned plain text. */
export function renderText({ headers, rows, figuresFrom = 1 }: Table): string {
  const widths = headers.map((header, column) =>
    Math.max(header.length, ...rows.map((row) => (row[column] ?? "").length)),
  );
  const line = (cells: ReadonlyArray<string>): string =>
    cells
      .map((cell, column) =>
        column < figuresFrom ? cell.padEnd(widths[column] ?? 0) : cell.padStart(widths[column] ?? 0),
      )
      .join("  ")
      .trimEnd();
  return [line(headers), widths.map((width) => "─".repeat(width)).join("  "), ...rows.map(line)].join("\n");
}

function renderMarkdownTable({ headers, rows, figuresFrom = 1 }: Table): string {
  const line = (cells: ReadonlyArray<string>): string => `| ${cells.join(" | ")} |`;
  const divider = headers.map((_, column) => (column < figuresFrom ? "---" : "---:"));
  return [line(headers), line(divider), ...rows.map(line)].join("\n");
}

function subjectName(result: RunResult): string {
  return result.libraries.find((library) => library.role === "subject")?.name ?? "subject";
}

function competitorNames(result: RunResult): Array<string> {
  return result.libraries.filter((library) => library.role === "competitor").map((library) => library.name);
}

function summaryTable(result: RunResult): Table {
  return {
    headers: ["Competitor", "Compared", "Faster", "Slower", "Geomean", "Median"],
    rows: result.summary.map((entry) => [
      entry.library,
      String(entry.compared),
      String(entry.wins),
      String(entry.losses),
      formatRatio(entry.geomeanRatio),
      formatRatio(entry.medianRatio),
    ]),
  };
}

function scenarioTable(result: RunResult, rows: ReadonlyArray<ScenarioRow>): Table {
  const subject = subjectName(result);
  const competitors = competitorNames(result);
  return {
    headers: ["Scenario", `${subject} ops/s`, "Spread", ...competitors.map((name) => `vs ${name}`)],
    rows: rows.map((row) => {
      const cell = row.cells[subject];
      return [
        row.id,
        cell == null ? "—" : formatOps(cell.opsPerSecond),
        cell == null || result.rounds < 2 ? "—" : formatSpread(cell.spread),
        ...competitors.map((name) => {
          const ratio = formatRatio(ratioOf(row, subject, name));
          return ratio !== "—" && isNoisy(result, row, [subject, name]) ? `${ratio}${NOISY_MARK}` : ratio;
        }),
      ];
    }),
  };
}

/** Whether a cell measured over `rounds` rounds spread past {@link NOISY_SPREAD}, judged as the tables print it. */
export function isNoisyCell(rounds: number, spread: number): boolean {
  // Judge the spread as the table prints it, so a cell reading ±20% never carries the mark.
  return rounds >= 2 && Math.round(spread * 100) > Math.round(NOISY_SPREAD * 100);
}

function isNoisy(result: RunResult, row: ScenarioRow, libraries: ReadonlyArray<string>): boolean {
  return libraries.some((name) => isNoisyCell(result.rounds, row.cells[name]?.spread ?? 0));
}

function noisyNote(result: RunResult): string | null {
  const subject = subjectName(result);
  const anyNoisy = result.scenarios.some((row) =>
    competitorNames(result).some(
      (name) => ratioOf(row, subject, name) !== null && isNoisy(result, row, [subject, name]),
    ),
  );
  return anyNoisy
    ? `${NOISY_MARK} Either side's rounds spread past ±${String(NOISY_SPREAD * 100)}%: read the ratio as a direction, not a figure.`
    : null;
}

function groups(result: RunResult): Map<string, Array<ScenarioRow>> {
  const byGroup = new Map<string, Array<ScenarioRow>>();
  for (const row of result.scenarios) {
    byGroup.set(row.group, [...(byGroup.get(row.group) ?? []), row]);
  }
  return byGroup;
}

/** Describes the runtime a figure was measured on, in one line. */
export function fingerprintLine(fingerprint: Fingerprint): string {
  return `Node ${fingerprint.node} · ${fingerprint.platform}/${fingerprint.arch} · ${fingerprint.cpu} ×${String(fingerprint.cpuCount)}`;
}

function runLine(result: RunResult): string {
  const profile = result.quick ? "quick" : "default";
  return `${fingerprintLine(result.fingerprint)} · ${String(result.rounds)} rounds · ${profile} profile · seed ${String(result.seed)}`;
}

/** Renders a result for the terminal: every scenario, then the summary and any failures. */
export function renderConsoleReport(result: RunResult): string {
  const sections = [`${result.title}`, runLine(result), "", renderText(scenarioTable(result, result.scenarios))];
  if (result.summary.length > 0) {
    sections.push(
      "",
      `Spread is how far the subject's rounds landed apart. ${NOISY_MARK} marks a ratio either of whose sides spread ` +
        `past ±${String(NOISY_SPREAD * 100)}%: a direction, not a figure. Every library's spread is in the run file.`,
    );
  }
  if (result.summary.length > 0) {
    sections.push("", `Ratios are ${subjectName(result)} throughput over each competitor's.`, "");
    sections.push(renderText(summaryTable(result)));
  }
  if (result.failures.length > 0) {
    sections.push("", "Failures:", ...result.failures.map((f) => `  ${f.library} · ${f.id}: ${f.message}`));
  }
  return sections.join("\n");
}

/** Renders `RESULTS.md`; the page is generated, and says so. */
export function renderMarkdownReport(result: RunResult): string {
  const subject = subjectName(result);
  const sections = [
    `# ${result.title}`,
    "Generated by the suite's `bench --save` from `results.json`; never edit it by hand.",
    `Every ratio is ${subject} throughput over the competitor's, so above 1× means ${subject} is faster.`,
    "## Environment",
    runLine(result),
    renderMarkdownTable({
      headers: ["Library", "Version", "Role"],
      figuresFrom: 3,
      rows: result.libraries.map((library) => [library.name, library.version, library.role]),
    }),
  ];
  if (result.summary.length > 0) {
    sections.push("## Summary", renderMarkdownTable(summaryTable(result)));
  }
  sections.push("## Scenarios");
  const note = noisyNote(result);
  if (note !== null) {
    sections.push(note);
  }
  for (const [group, rows] of groups(result)) {
    sections.push(`### ${group}`, renderMarkdownTable(scenarioTable(result, rows)));
  }
  if (result.failures.length > 0) {
    sections.push(
      "## Failures",
      ...result.failures.map((failure) => `- ${failure.library} · \`${failure.id}\`: ${failure.message}`),
    );
  }
  return `${sections.join("\n\n")}\n`;
}
