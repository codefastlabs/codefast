/** Which of a suite's libraries and scenarios a command line names. */
import type { LibraryConfig, SuiteConfig } from "#suite";

/**
 * Returns the libraries a run includes, subject first, in the suite's order.
 *
 * @param suite - The suite whose libraries are selected.
 * @param names - The names a command line gave, or `null` for every library.
 * @param options - `requireSubject`: whether a list must name the subject, as every run that prices ratios against it
 * must; true when left out.
 * @throws Error when `names` names an unknown library, or leaves the subject out when it is required.
 *
 * @since 0.0.0
 */
export function selectLibraries(
  suite: SuiteConfig,
  names: ReadonlyArray<string> | null,
  options: { readonly requireSubject?: boolean | undefined } = {},
): Array<LibraryConfig> {
  const all = [suite.subject, ...suite.competitors];
  if (names === null) {
    return all;
  }
  const unknown = names.filter((name) => !all.some((library) => library.name === name));
  if (unknown.length > 0) {
    throw new Error(`Unknown library: ${unknown.join(", ")}. Known: ${all.map((library) => library.name).join(", ")}`);
  }
  if (options.requireSubject !== false && !names.includes(suite.subject.name)) {
    throw new Error(`--library must include the subject, ${suite.subject.name}`);
  }
  return all.filter((library) => names.includes(library.name));
}

/**
 * Checks that every id a command line names is a scenario of the suite.
 *
 * @throws Error naming the unknown ids and listing the known ones.
 *
 * @since 0.0.0
 */
export function assertKnownScenarios(suite: SuiteConfig, ids: ReadonlyArray<string> | null): void {
  const unknown = (ids ?? []).filter((id) => !suite.scenarios.some((scenario) => scenario.id === id));
  if (unknown.length > 0) {
    throw new Error(
      `Unknown scenario: ${unknown.join(", ")}. Known: ${suite.scenarios.map((scenario) => scenario.id).join(", ")}`,
    );
  }
}
