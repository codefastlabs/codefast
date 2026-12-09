/** `@internal/bench`: declare a suite and run it; a library's child entry imports `@internal/bench/child`. */
export { runSuiteMain } from "#main";
export type { RunResult, ScenarioRow, CompetitorSummary, Cell, LibraryEntry, Failure } from "#result";
export { RESULT_SCHEMA } from "#result";
export type { Builder, Implementations, Scenario, Timed } from "#scenario";
export { defineScenarios } from "#scenario";
export type { LibraryConfig, SubjectPackage, SuiteConfig } from "#suite";
