/** `@internal/bench`: declare a suite and run it; a library's child entry imports `@internal/bench/child`. */
export { runSuiteMain } from "#main";
export type { RunResult, ScenarioRow, CompetitorSummary, BehindRow, Cell, LibraryEntry, Failure } from "#result";
export { RESULT_SCHEMA } from "#result";
export type { AbFailure, AbResult, AbRow } from "#ab";
export { AB_SCHEMA } from "#ab";
export type { CheckResult, CheckRow, Mark } from "#check";
export { CHECK_SCHEMA } from "#check";
export type { MachineDifference, RatioChange, ResultDiff, VersionChange } from "#diff";
export type { Catalog, CatalogEntry, EstimatedSeconds } from "#list";
export { CATALOG_SCHEMA } from "#list";
export type {
  FrameOrigin,
  OriginShare,
  ProfileEntry,
  ProfileResult,
  ProfileSide,
  ProfileSummary,
  SharedFrame,
} from "#profile";
export { PROFILE_SCHEMA } from "#profile";
export type { Judgement, Verdict } from "#verdict";
export type { Builder, Implementations, Scenario, Timed } from "#scenario";
export { defineScenarios } from "#scenario";
export type { LibraryConfig, SubjectPackage, SuiteConfig } from "#suite";
