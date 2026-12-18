/**
 * `profile`: one row on one library, or on two side by side, under V8's CPU profiler, summarized as the library and
 * runtime functions its time is spent in.
 */
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { fileStamp, RUNS_DIRECTORY } from "#files";
import type { ProfileInvocation } from "#flags";
import { selectLibraries } from "#libraries";
import { SAMPLER_URL } from "#measure";
import type { ScenarioFailure } from "#protocol";
import { renderText } from "#report";
import { runChildProcess } from "#spawn";
import type { LibraryConfig, SuiteConfig } from "#suite";

/**
 * The schema version a profile summary carries; bumped when a reader would misread the new shape.
 *
 * @since 0.0.0
 */
export const PROFILE_SCHEMA = 2;

/**
 * How many functions a side's summary lists.
 *
 * @since 0.0.0
 */
export const PROFILE_TOP = 25;

/**
 * How many functions a comparison lists among those both sides ran.
 *
 * @since 0.0.0
 */
export const SHARED_TOP = 10;

/**
 * The parts of a `.cpuprofile` the summary reads.
 *
 * @since 0.0.0
 */
export interface CpuProfile {
  readonly nodes: ReadonlyArray<{
    readonly id: number;
    readonly callFrame: {
      readonly functionName: string;
      /** `"0"` for V8's own code; one id per script otherwise, including code compiled at runtime. */
      readonly scriptId: string;
      /** Empty for V8's own code and for code compiled at runtime without a `sourceURL`. */
      readonly url: string;
      /** Zero-based. */
      readonly lineNumber: number;
    };
  }>;
  readonly samples: ReadonlyArray<number>;
  readonly timeDeltas: ReadonlyArray<number>;
}

/**
 * Where a frame's code comes from: `library` (an installed package, the subject's build, or code compiled at runtime
 * from neither the suite nor the harness), `runtime` (V8 and Node), `suite` (the suite's own adapters and fixtures) or `harness` (`@internal/bench` and its
 * sampling loop).
 *
 * @since 0.0.0
 */
export type FrameOrigin = "library" | "runtime" | "suite" | "harness";

/**
 * The origins a summary lists by function; `suite` and `harness` frames count only toward their origin's share.
 *
 * @since 0.0.0
 */
export type ListedOrigin = Extract<FrameOrigin, "library" | "runtime">;

/**
 * The directories that decide a frame's origin.
 *
 * @since 0.0.0
 */
export interface FrameRoots {
  /** The suite's root directory; its files outside `node_modules/` are `suite` frames. */
  readonly suite: string;
  /** The harness's package directory; its files are `harness` frames. */
  readonly harness: string;
}

/**
 * One function's own time: what it ran itself, not counting what it called.
 *
 * @since 0.0.0
 */
export interface ProfileEntry {
  readonly function: string;
  /**
   * `path:line`, a package path for a dependency, a `node:` module, `(native)` for V8's own code, or `(generated)` for
   * code compiled at runtime.
   */
  readonly location: string;
  readonly origin: ListedOrigin;
  readonly selfMs: number;
  /** Its share of every sampled millisecond but idle time. */
  readonly selfPercent: number;
}

/**
 * One origin's share of a profile.
 *
 * @since 0.0.0
 */
export interface OriginShare {
  readonly selfMs: number;
  readonly selfPercent: number;
}

/**
 * What one library's profile of the row comes to.
 *
 * @since 0.0.0
 */
export interface ProfileSummary {
  /** Every sampled millisecond but idle time, setup and warmup included. */
  readonly totalMs: number;
  /** Self time by origin; the four shares add up to the total. */
  readonly origins: Readonly<Record<FrameOrigin, OriginShare>>;
  /** The `library` and `runtime` functions with the most self time, most first. */
  readonly top: ReadonlyArray<ProfileEntry>;
}

/**
 * One library's side of a profile run.
 *
 * @since 0.0.0
 */
export interface ProfileSide extends ProfileSummary {
  readonly library: string;
  /** The raw profile, for Chrome DevTools or an editor's profile viewer. */
  readonly profilePath: string | null;
  readonly failures: ReadonlyArray<ScenarioFailure>;
}

/**
 * A function both sides spent self time in, such as the garbage collector or a Node built-in.
 *
 * @since 0.0.0
 */
export interface SharedFrame {
  readonly function: string;
  readonly location: string;
  readonly origin: ListedOrigin;
  /** Its self-time share on each side, in the order of `sides`. */
  readonly selfPercent: readonly [number, number];
}

/**
 * What a profile run produced: the document `profile --json` prints.
 *
 * @since 0.0.0
 */
export interface ProfileResult {
  readonly schema: typeof PROFILE_SCHEMA;
  readonly createdAt: string;
  readonly scenario: string;
  /** One side, or two with `--vs`: the first library, then the one it is compared with. */
  readonly sides: readonly [ProfileSide] | readonly [ProfileSide, ProfileSide];
  /** With two sides, the functions both ran, the widest gap in share first; `null` with one. */
  readonly shared: ReadonlyArray<SharedFrame> | null;
}

/**
 * The harness's package directory, which its source and its build both sit one level below.
 *
 * @since 0.0.0
 */
export const HARNESS_DIRECTORY: string = fileURLToPath(new URL("..", import.meta.url));

function pathOf(url: string): string {
  return url.startsWith("file:") ? fileURLToPath(url) : url;
}

function within(path: string, directory: string): boolean {
  const root = directory.endsWith(sep) ? directory : `${directory}${sep}`;
  return path.startsWith(root);
}

/** The `scriptId` V8 gives its own code, which no script holds. */
const NATIVE_SCRIPT = "0";

/**
 * Shortens a script URL to where a reader would look for it: a dependency by its package path, anything else relative
 * to `directory`. A frame with no URL is `(native)` in V8's own code and `(generated)` in a script compiled at runtime.
 *
 * @since 0.0.0
 */
export function locate(url: string, line: number, directory: string, scriptId: string = NATIVE_SCRIPT): string {
  if (url === "") {
    return scriptId === NATIVE_SCRIPT ? "(native)" : "(generated)";
  }
  if (url === SAMPLER_URL || url.startsWith("node:")) {
    return url;
  }
  const path = pathOf(url);
  const marker = "/node_modules/";
  const inPackage = path.lastIndexOf(marker);
  const shown = inPackage === -1 ? relative(directory, path) : path.slice(inPackage + marker.length);
  return `${shown}:${String(line + 1)}`;
}

/**
 * Returns where a frame's code comes from, given the suite's and the harness's directories. Code compiled at runtime
 * with no URL counts as the library's: the harness names its own sampling loop, and a suite's adapters compile none.
 *
 * @since 0.0.0
 */
export function classifyFrame(url: string, roots: FrameRoots, scriptId: string = NATIVE_SCRIPT): FrameOrigin {
  if (url === "") {
    return scriptId === NATIVE_SCRIPT ? "runtime" : "library";
  }
  if (url.startsWith("node:")) {
    return "runtime";
  }
  if (url === SAMPLER_URL) {
    return "harness";
  }
  const path = pathOf(url);
  if (within(path, roots.harness)) {
    return "harness";
  }
  if (within(path, roots.suite) && !path.slice(roots.suite.length).includes("/node_modules/")) {
    return "suite";
  }
  return "library";
}

interface Tally {
  readonly function: string;
  readonly location: string;
  readonly origin: FrameOrigin;
  us: number;
}

function tally(profile: CpuProfile, roots: FrameRoots): { readonly totalUs: number; readonly frames: Array<Tally> } {
  const nodes = new Map(profile.nodes.map((node) => [node.id, node.callFrame]));
  // V8 leaves some frames of a script without the URL others of it carry, such as a `sourceURL` it read late.
  const urls = new Map(
    profile.nodes
      .filter((node) => node.callFrame.url !== "")
      .map((node) => [node.callFrame.scriptId, node.callFrame.url]),
  );
  const byKey = new Map<string, Tally>();
  let totalUs = 0;
  profile.samples.forEach((id, index) => {
    const frame = nodes.get(id);
    const us = profile.timeDeltas[index] ?? 0;
    if (frame === undefined || frame.functionName === "(idle)") {
      return;
    }
    totalUs += us;
    const name = frame.functionName === "" ? "(anonymous)" : frame.functionName;
    const url = frame.url === "" ? (urls.get(frame.scriptId) ?? "") : frame.url;
    const location = locate(url, frame.lineNumber, roots.suite, frame.scriptId);
    const key = `${name}\0${location}`;
    const origin = classifyFrame(url, roots, frame.scriptId);
    const entry = byKey.get(key) ?? { function: name, location, origin, us: 0 };
    entry.us += us;
    byKey.set(key, entry);
  });
  return { totalUs, frames: [...byKey.values()].sort((left, right) => right.us - left.us) };
}

function isListed(frame: Tally): frame is Tally & { readonly origin: ListedOrigin } {
  return frame.origin === "library" || frame.origin === "runtime";
}

function percentOf(us: number, totalUs: number): number {
  return totalUs === 0 ? 0 : (us / totalUs) * 100;
}

/**
 * Sums each function's own time over the profile's samples, splits it by origin, and lists the heaviest `library` and
 * `runtime` functions, most first; the suite's and the harness's frames count only toward their origin's share.
 *
 * @since 0.0.0
 */
export function summarizeProfile(profile: CpuProfile, roots: FrameRoots, limit: number = PROFILE_TOP): ProfileSummary {
  const { totalUs, frames } = tally(profile, roots);
  const originUs: Record<FrameOrigin, number> = { library: 0, runtime: 0, suite: 0, harness: 0 };
  for (const frame of frames) {
    originUs[frame.origin] += frame.us;
  }
  const share = (us: number): OriginShare => ({ selfMs: us / 1000, selfPercent: percentOf(us, totalUs) });
  return {
    totalMs: totalUs / 1000,
    origins: {
      library: share(originUs.library),
      runtime: share(originUs.runtime),
      suite: share(originUs.suite),
      harness: share(originUs.harness),
    },
    top: frames
      .filter(isListed)
      .slice(0, limit)
      .map((frame) => ({
        function: frame.function,
        location: frame.location,
        origin: frame.origin,
        selfMs: frame.us / 1000,
        selfPercent: percentOf(frame.us, totalUs),
      })),
  };
}

/**
 * Returns the `library` and `runtime` functions both profiles spent self time in, with each side's share, the widest
 * gap first.
 *
 * @since 0.0.0
 */
export function sharedFrames(
  left: CpuProfile,
  right: CpuProfile,
  roots: FrameRoots,
  limit: number = SHARED_TOP,
): Array<SharedFrame> {
  const leftTally = tally(left, roots);
  const rightTally = tally(right, roots);
  const rightByKey = new Map(rightTally.frames.map((frame) => [`${frame.function}\0${frame.location}`, frame]));
  const shared: Array<SharedFrame> = [];
  for (const frame of leftTally.frames.filter(isListed)) {
    const other = rightByKey.get(`${frame.function}\0${frame.location}`);
    if (other !== undefined) {
      shared.push({
        function: frame.function,
        location: frame.location,
        origin: frame.origin,
        selfPercent: [percentOf(frame.us, leftTally.totalUs), percentOf(other.us, rightTally.totalUs)],
      });
    }
  }
  const gap = (frame: SharedFrame): number => Math.abs(frame.selfPercent[0] - frame.selfPercent[1]);
  return shared.sort((a, b) => gap(b) - gap(a)).slice(0, limit);
}

/** The libraries a profile runs, first side first: `--library` (default: the subject), then `--vs` if given. */
function profiledLibraries(suite: SuiteConfig, invocation: ProfileInvocation): Array<LibraryConfig> {
  const names = [invocation.library ?? suite.subject.name, ...(invocation.vs === null ? [] : [invocation.vs])];
  if (names[0] === names[1]) {
    throw new Error(`--vs names the library already profiled, ${String(names[0])}`);
  }
  const selected = selectLibraries(suite, names, { requireSubject: false });
  return names.map((name) => selected.find((library) => library.name === name) as LibraryConfig);
}

/**
 * Checks a profile's command line against the suite.
 *
 * @throws Error when a library is unknown, or `--vs` names the library already profiled.
 *
 * @since 0.0.0
 */
export function validateProfile(suite: SuiteConfig, invocation: ProfileInvocation): void {
  profiledLibraries(suite, invocation);
}

async function profileSide(
  suite: SuiteConfig,
  invocation: ProfileInvocation,
  library: LibraryConfig,
  directory: string,
): Promise<{ readonly side: ProfileSide; readonly profile: CpuProfile | null }> {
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
    failures.push({ id: invocation.id, message: "the library does not implement it" });
  }
  const file = readdirSync(directory).find((name) => name.endsWith(".cpuprofile"));
  const profilePath = file === undefined ? null : join(directory, file);
  if (profilePath === null) {
    failures.push({ id: invocation.id, message: "the child wrote no CPU profile" });
  }
  const profile = profilePath === null ? null : (JSON.parse(readFileSync(profilePath, "utf8")) as CpuProfile);
  const roots = { suite: suite.directory, harness: HARNESS_DIRECTORY };
  const summary = summarizeProfile(profile ?? { nodes: [], samples: [], timeDeltas: [] }, roots);
  return { side: { library: library.name, profilePath, ...summary, failures }, profile };
}

/**
 * Profiles one row on one library, or on two one after the other, and summarizes where each spent its time.
 *
 * @remarks Each child runs the row alone, sampling long enough that its own frames outweigh building and checking it.
 * The caller builds the subject first, as for every run.
 *
 * @throws Error when a library is unknown, or `--vs` names the library already profiled.
 *
 * @since 0.0.0
 */
export async function runProfile(suite: SuiteConfig, invocation: ProfileInvocation): Promise<ProfileResult> {
  const libraries = profiledLibraries(suite, invocation);
  const createdAt = new Date().toISOString();
  const directory = join(suite.directory, RUNS_DIRECTORY, "profiles", fileStamp(createdAt));
  const runs: Array<{ readonly side: ProfileSide; readonly profile: CpuProfile | null }> = [];
  for (const [index, library] of libraries.entries()) {
    const folder = `${String(index + 1)}-${library.name.replaceAll(/[^\w.-]+/g, "_")}`;
    runs.push(await profileSide(suite, invocation, library, join(directory, folder)));
  }
  const [first, second] = runs;
  if (first === undefined) {
    throw new Error("profile found no library to run");
  }
  if (second === undefined) {
    return { schema: PROFILE_SCHEMA, createdAt, scenario: invocation.id, sides: [first.side], shared: null };
  }
  const roots = { suite: suite.directory, harness: HARNESS_DIRECTORY };
  const shared =
    first.profile === null || second.profile === null ? [] : sharedFrames(first.profile, second.profile, roots);
  return { schema: PROFILE_SCHEMA, createdAt, scenario: invocation.id, sides: [first.side, second.side], shared };
}

/**
 * Every side's failures, each naming its library.
 *
 * @since 0.0.0
 */
export function profileFailures(result: ProfileResult): Array<ScenarioFailure> {
  return result.sides.flatMap((side) =>
    side.failures.map((failure) => ({ id: failure.id, message: `${side.library}: ${failure.message}` })),
  );
}

const ORIGINS: ReadonlyArray<FrameOrigin> = ["library", "runtime", "suite", "harness"];

function percent(value: number): string {
  return `${value.toFixed(1)}%`;
}

function renderTop(side: ProfileSide): string {
  return renderText({
    headers: ["Function", "Location", "Origin", "Self ms", "Self %"],
    figuresFrom: 3,
    rows: side.top.map((entry) => [
      entry.function,
      entry.location,
      entry.origin,
      entry.selfMs.toFixed(1),
      percent(entry.selfPercent),
    ]),
  });
}

/**
 * Renders a profile summary for the terminal: one side's top functions, or two sides and what they share.
 *
 * @since 0.0.0
 */
export function renderProfile(result: ProfileResult): string {
  const { sides } = result;
  const names = sides.map((side) => side.library);
  const sections = [
    `${result.scenario} on ${names.join(" vs ")}: ` +
      sides.map((side) => `${side.totalMs.toFixed(0)} ms`).join(" vs ") +
      " sampled, setup and warmup included",
    "",
    renderText({
      headers: ["Origin", ...names.map((name) => `${name} %`)],
      figuresFrom: 1,
      rows: ORIGINS.map((origin) => [origin, ...sides.map((side) => percent(side.origins[origin].selfPercent))]),
    }),
  ];
  if (result.shared !== null && result.shared.length > 0) {
    sections.push(
      "",
      "Run by both, widest gap first:",
      renderText({
        headers: ["Function", "Location", ...names.map((name) => `${name} %`)],
        figuresFrom: 2,
        rows: result.shared.map((frame) => [
          frame.function,
          frame.location,
          ...frame.selfPercent.map((value) => percent(value)),
        ]),
      }),
    );
  }
  for (const side of sides) {
    sections.push("", `${side.library}:`, renderTop(side));
    if (side.profilePath !== null) {
      sections.push(`Profile: ${side.profilePath}`);
    }
  }
  sections.push(
    "",
    "Self time is what a function ran itself, not what it called. Functions list library and runtime frames only; the " +
      "suite's adapters and the harness's sampling loop count toward their origin's share. (native) is V8's own " +
      "code; (generated) is code compiled at runtime, counted as the library's. Open a profile in Chrome DevTools' " +
      "Performance panel or an editor for every frame.",
  );
  const failures = profileFailures(result);
  if (failures.length > 0) {
    sections.push("", "Failures:", ...failures.map((f) => `  ${f.id}: ${f.message}`));
  }
  return sections.join("\n");
}
