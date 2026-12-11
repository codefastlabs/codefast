/** `profile`: one row on one library under V8's CPU profiler, summarized as the functions its time is spent in. */
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { buildWorkingTree } from "#build";
import { fileStamp, RUNS_DIRECTORY } from "#files";
import type { ProfileInvocation } from "#flags";
import { selectLibraries } from "#libraries";
import type { ScenarioFailure } from "#protocol";
import { renderText } from "#report";
import { runChildProcess } from "#spawn";
import type { SuiteConfig } from "#suite";

/** The schema version a profile summary carries; bumped when a reader would misread the new shape. */
export const PROFILE_SCHEMA = 1;

/** How many functions a summary lists. */
export const PROFILE_TOP = 25;

/** The parts of a `.cpuprofile` the summary reads. */
export interface CpuProfile {
  readonly nodes: ReadonlyArray<{
    readonly id: number;
    readonly callFrame: {
      readonly functionName: string;
      readonly url: string;
      /** Zero-based. */
      readonly lineNumber: number;
    };
  }>;
  readonly samples: ReadonlyArray<number>;
  readonly timeDeltas: ReadonlyArray<number>;
}

/** One function's own time: what it ran itself, not counting what it called. */
export interface ProfileEntry {
  readonly function: string;
  /** `path:line`, a package path for a dependency, or `(native)` for V8 and generated code. */
  readonly location: string;
  readonly selfMs: number;
  /** Its share of every sampled millisecond but idle time. */
  readonly selfPercent: number;
}

/** What a profile run produced: the document `profile --json` prints. */
export interface ProfileResult {
  readonly schema: typeof PROFILE_SCHEMA;
  readonly createdAt: string;
  readonly library: string;
  readonly scenario: string;
  /** The raw profile, for Chrome DevTools or an editor's profile viewer. */
  readonly profilePath: string | null;
  /** Every sampled millisecond but idle time, setup and warmup included. */
  readonly totalMs: number;
  readonly top: ReadonlyArray<ProfileEntry>;
  readonly failures: ReadonlyArray<ScenarioFailure>;
}

/**
 * Shortens a script URL to where a reader would look for it: a dependency by its package path, anything else relative
 * to `directory`.
 */
export function locate(url: string, line: number, directory: string): string {
  if (url === "") {
    return "(native)";
  }
  const path = url.startsWith("file:") ? fileURLToPath(url) : url;
  const marker = "/node_modules/";
  const inPackage = path.lastIndexOf(marker);
  const shown = inPackage === -1 ? relative(directory, path) : path.slice(inPackage + marker.length);
  return `${shown}:${String(line + 1)}`;
}

/** Sums each function's own time over the profile's samples and returns the heaviest, most first. */
export function summarizeProfile(
  profile: CpuProfile,
  directory: string,
  limit: number = PROFILE_TOP,
): { readonly totalMs: number; readonly top: Array<ProfileEntry> } {
  const nodes = new Map(profile.nodes.map((node) => [node.id, node.callFrame]));
  const selfUs = new Map<string, { function: string; location: string; us: number }>();
  let totalUs = 0;
  profile.samples.forEach((id, index) => {
    const frame = nodes.get(id);
    const us = profile.timeDeltas[index] ?? 0;
    if (frame === undefined || frame.functionName === "(idle)") {
      return;
    }
    totalUs += us;
    const name = frame.functionName === "" ? "(anonymous)" : frame.functionName;
    const location = locate(frame.url, frame.lineNumber, directory);
    const key = `${name}\0${location}`;
    const entry = selfUs.get(key) ?? { function: name, location, us: 0 };
    entry.us += us;
    selfUs.set(key, entry);
  });
  const top = [...selfUs.values()]
    .sort((left, right) => right.us - left.us)
    .slice(0, limit)
    .map((entry) => ({
      function: entry.function,
      location: entry.location,
      selfMs: entry.us / 1000,
      selfPercent: totalUs === 0 ? 0 : (entry.us / totalUs) * 100,
    }));
  return { totalMs: totalUs / 1000, top };
}

/**
 * Profiles one row on one library and summarizes where its time went.
 *
 * @remarks The child runs the row alone, sampling long enough that its own frames outweigh building and checking it.
 * The subject is rebuilt first, as for every run.
 *
 * @throws Error when the library is unknown.
 */
export async function runProfile(suite: SuiteConfig, invocation: ProfileInvocation): Promise<ProfileResult> {
  const library =
    invocation.library === null
      ? suite.subject
      : selectLibraries(suite, [invocation.library], { requireSubject: false })[0];
  if (library === undefined) {
    throw new Error("profile found no library to run");
  }
  console.error(`Building ${suite.subjectPackage.name}…`);
  buildWorkingTree(suite.subjectPackage.name, suite.directory);
  const createdAt = new Date().toISOString();
  const directory = join(suite.directory, RUNS_DIRECTORY, "profiles", fileStamp(createdAt));
  mkdirSync(directory, { recursive: true });
  console.error(`Profiling ${invocation.id} on ${library.name}…`);
  const response = await runChildProcess(
    suite.directory,
    library,
    { mode: "measure", only: [invocation.id], seed: invocation.seed, sampling: "profile" },
    { execArgv: ["--cpu-prof", `--cpu-prof-dir=${directory}`] },
  );
  const failures: Array<ScenarioFailure> = [...response.failures];
  if (!response.implemented.includes(invocation.id)) {
    failures.push({ id: invocation.id, message: `${library.name} does not implement it` });
  }
  const file = readdirSync(directory).find((name) => name.endsWith(".cpuprofile"));
  const profilePath = file === undefined ? null : join(directory, file);
  if (profilePath === null) {
    failures.push({ id: invocation.id, message: "the child wrote no CPU profile" });
  }
  const summary =
    profilePath === null
      ? { totalMs: 0, top: [] }
      : summarizeProfile(JSON.parse(readFileSync(profilePath, "utf8")) as CpuProfile, suite.directory);
  return {
    schema: PROFILE_SCHEMA,
    createdAt,
    library: library.name,
    scenario: invocation.id,
    profilePath,
    ...summary,
    failures,
  };
}

/** Renders a profile summary for the terminal. */
export function renderProfile(result: ProfileResult): string {
  const sections = [
    `${result.scenario} on ${result.library}: ${result.totalMs.toFixed(0)} ms sampled, setup and warmup included`,
    "",
    renderText({
      headers: ["Function", "Location", "Self ms", "Self %"],
      figuresFrom: 2,
      rows: result.top.map((entry) => [
        entry.function,
        entry.location,
        entry.selfMs.toFixed(1),
        `${entry.selfPercent.toFixed(1)}%`,
      ]),
    }),
    "",
    "Self time is what a function ran itself, not what it called. (native) is V8 and generated code: a compiled " +
      "sampling loop, or code a library generates at runtime.",
  ];
  if (result.profilePath !== null) {
    sections.push(`Profile: ${result.profilePath} (open it in Chrome DevTools' Performance panel or an editor).`);
  }
  if (result.failures.length > 0) {
    sections.push("", "Failures:", ...result.failures.map((f) => `  ${f.id}: ${f.message}`));
  }
  return sections.join("\n");
}
