/**
 * Which rules a markdown file answers to, read from its POSIX path from the project root.
 */

const DERIVED_DOC_NAMES: ReadonlySet<string> = new Set([
  "README.md",
  "ARCHITECTURE.md",
  "CONTRIBUTING.md",
  "CLAUDE.md",
  "GUIDE.md",
]);

function segmentsOf(file: string): Array<string> {
  return file.split("/");
}

function baseNameOf(file: string): string {
  return segmentsOf(file).at(-1) ?? file;
}

/**
 * Whether a file is generated, a fixture, a benchmark run's output or a checked-in baseline, which no rule of the docs
 * audit reads.
 *
 * @since 0.17.0
 */
export function isUnauditedDoc(file: string): boolean {
  const name = baseNameOf(file);
  return (
    name.startsWith("CHANGELOG") ||
    name === "RESULTS.md" ||
    file === ".changeset/README.md" ||
    /^benchmarks\/[^/]+\/baselines\//.test(file) ||
    segmentsOf(file).some(
      (segment) => segment === "fixtures" || segment === "__fixtures__" || segment === "bench-results",
    )
  );
}

/**
 * Whether a file records history by design, so prose narrating it is in place: a decision record, a proposal, a
 * changeset, or a template for a PR or an issue.
 *
 * @since 0.17.0
 */
export function mayNarrateHistory(file: string): boolean {
  return (
    baseNameOf(file) === "DECISIONS.md" ||
    segmentsOf(file).includes("proposals") ||
    file.startsWith(".changeset/") ||
    file.startsWith(".github/")
  );
}

/**
 * The line cap a `CLAUDE.md` answers to, or `undefined` for any other file.
 *
 * @since 0.17.0
 */
export function claudeMdCap(
  file: string,
  caps: { readonly rootMaxLines: number; readonly nestedMaxLines: number },
): number | undefined {
  if (baseNameOf(file) !== "CLAUDE.md") {
    return undefined;
  }
  return file === "CLAUDE.md" ? caps.rootMaxLines : caps.nestedMaxLines;
}

/**
 * Whether a file belongs to a package's behavioural contract under `packages/<name>/spec/`.
 *
 * @since 0.17.0
 */
export function isSpecDoc(file: string): boolean {
  return /^packages\/[^/]+\/spec\//.test(file);
}

/**
 * Whether a file is a package's decision record.
 *
 * @since 0.17.0
 */
export function isDecisionRecord(file: string): boolean {
  return /^(?:packages|internal)\/[^/]+\/DECISIONS\.md$/.test(file);
}

/**
 * Whether a file is one proposal; the `README.md` indexing a proposals directory is not one.
 *
 * @since 0.17.0
 */
export function isProposal(file: string): boolean {
  return /(?:^|\/)proposals\/[^/]+\.md$/.test(file) && baseNameOf(file) !== "README.md";
}

/**
 * Whether a file is a changeset waiting at the top of `.changeset/`.
 *
 * @since 0.17.0
 */
export function isPendingChangeset(file: string): boolean {
  return /^\.changeset\/[^/]+\.md$/.test(file) && file !== ".changeset/README.md";
}

/**
 * Whether a file is a derived doc, whose growth the budget measures; a spec or a proposal is a source, whatever its name.
 *
 * @since 0.17.0
 */
export function isDerivedDoc(file: string): boolean {
  const directories = segmentsOf(file).slice(0, -1);
  if (
    !file.endsWith(".md") ||
    isUnauditedDoc(file) ||
    directories.includes("spec") ||
    directories.includes("proposals")
  ) {
    return false;
  }
  return (
    DERIVED_DOC_NAMES.has(baseNameOf(file)) || directories.includes("examples") || file.startsWith(".claude/skills/")
  );
}
