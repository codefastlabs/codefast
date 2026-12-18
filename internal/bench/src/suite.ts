/** What a suite declares to the parent: its scenarios, its subject and the libraries it is compared with. */
import type { Scenario } from "#scenario";

/**
 * One library's child process.
 *
 * @since 0.0.0
 */
export interface LibraryConfig {
  /** The name every report shows. */
  readonly name: string;
  /** The npm package whose installed version the report records. */
  readonly packageName: string;
  /** The child entry, relative to the suite directory; it calls `runChild`. */
  readonly entry: string;
  /** Node arguments for the child, e.g. `["--import", "tsx/esm"]`. */
  readonly execArgv?: ReadonlyArray<string> | undefined;
  /** Environment added to the child's, e.g. the tsconfig tsx should load. */
  readonly env?: Readonly<Record<string, string>> | undefined;
}

/**
 * The workspace package a suite measures.
 *
 * @since 0.0.0
 */
export interface SubjectPackage {
  /** Its package name, which `pnpm --filter` builds before every run. */
  readonly name: string;
  /** Its directory, relative to the suite directory. */
  readonly directory: string;
}

/**
 * Everything the parent needs to run a suite.
 *
 * @since 0.0.0
 */
export interface SuiteConfig {
  readonly title: string;
  /** The suite's root directory, holding its git-ignored `bench-results/`. */
  readonly directory: string;
  readonly scenarios: ReadonlyArray<Scenario<never>>;
  /** The library under test; every ratio is its throughput over a competitor's. */
  readonly subject: LibraryConfig;
  readonly subjectPackage: SubjectPackage;
  readonly competitors: ReadonlyArray<LibraryConfig>;
}
