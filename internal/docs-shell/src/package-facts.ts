import type { PackagePeer, Palette } from "#package-ids";
import type { PackageFacts, PackageGroup } from "#site-config";

/**
 * The lowest version a `>=` range accepts, as a reader says it: `>=24.15.0` → `24.15`, `>=7.0.0` → `7`; any other range
 * as written.
 *
 * @since 0.0.1
 */
export function floorOf(range: string): string {
  const match = /^>=\s*(\d+)(?:\.(\d+))?(?:\.(\d+))?$/.exec(range.trim());

  if (match === null) {
    return range;
  }

  const [, major = "", minor = "0", patch = "0"] = match;

  if (patch !== "0") {
    return `${major}.${minor}.${patch}`;
  }

  return minor === "0" ? major : `${major}.${minor}`;
}

function compareVersions(left: string, right: string): number {
  const a = left.split(".").map(Number);
  const b = right.split(".").map(Number);

  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);

    if (difference !== 0) {
      return difference;
    }
  }

  return 0;
}

/**
 * The highest of several floors, so a reader who meets it meets every package's.
 *
 * @since 0.0.1
 */
export function highestFloor(floors: ReadonlyArray<string>): string | undefined {
  return floors.toSorted(compareVersions).at(-1);
}

/**
 * The Node.js floor every package shares: the highest `engines.node` any of them declares.
 *
 * @since 0.0.1
 */
export function nodeFloor(packages: ReadonlyArray<Pick<PackageFacts, "node">>): string | undefined {
  return highestFloor(packages.map((facts) => floorOf(facts.node)));
}

/**
 * The browsers every package's browser code supports, as [SUPPORT.md](../../../SUPPORT.md#browsers) states them. No
 * `package.json` field carries a browser floor, so this restates that page, and a unit test holds the two equal.
 *
 * @since 0.0.1
 */
export const BROWSER_FLOOR: ReadonlyArray<string> = ["Chrome and Edge 136", "Firefox 136", "Safari 18.4"];

/**
 * The floor of a peer across packages: the highest range any package declares for `name`.
 *
 * @since 0.0.1
 */
export function peerFloor(packages: ReadonlyArray<Pick<PackageFacts, "peers">>, name: string): string | undefined {
  return highestFloor(
    packages.flatMap((facts) => facts.peers.filter((peer) => peer.name === name).map((peer) => floorOf(peer.range))),
  );
}

const COUNT_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/**
 * A count as prose writes it: a word up to ten (`four`), digits above (`67`).
 *
 * @since 0.0.1
 */
export function countWord(count: number): string {
  return COUNT_WORDS[count] ?? String(count);
}

/**
 * Joins names the way a sentence lists them: `a`, `a and b`, `a, b and c`.
 *
 * @since 0.0.1
 */
export function listOf(names: ReadonlyArray<string>): string {
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1) ?? ""}`;
}

/**
 * A `YYYY-MM-DD` day in the reader-facing form: `6 December 2026`, or `6 Dec 2026` when `short`.
 *
 * @since 0.0.1
 */
export function formatDay(day: string, short = false): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: short ? "short" : "long",
    timeZone: "UTC",
    year: "numeric",
  }).format(new Date(`${day}T00:00:00Z`));
}

/**
 * The newest release: its day, and the packages whose current version came out on it.
 *
 * @since 0.0.1
 */
export interface LatestRelease {
  readonly day: string;
  readonly ids: ReadonlyArray<string>;
}

/**
 * The newest day any package's current version was tagged, and which packages it moved; `undefined` when no current
 * version is tagged in this clone.
 *
 * @since 0.0.1
 */
export function latestRelease(
  packages: ReadonlyArray<Pick<PackageFacts, "id" | "release">>,
): LatestRelease | undefined {
  const day = packages
    .flatMap((facts) => (facts.release.date === undefined ? [] : [facts.release.date]))
    .toSorted()
    .at(-1);

  return day === undefined
    ? undefined
    : { day, ids: packages.filter((facts) => facts.release.date === day).map((facts) => facts.id) };
}

/**
 * Packages by the day of their release, newest first; one with no release tag comes last, and a tie keeps its order.
 *
 * @since 0.0.1
 */
export function newestFirst<Facts extends Pick<PackageFacts, "release">>(packages: ReadonlyArray<Facts>): Array<Facts> {
  const day = (facts: Facts): string => facts.release.date ?? "";

  return packages.toSorted((left, right) => (day(left) === day(right) ? 0 : day(left) < day(right) ? 1 : -1));
}

/**
 * One edge between two packages: `from` depends on `to`, installed with it, or takes it as a peer.
 *
 * @since 0.0.1
 */
export interface PackageEdge {
  readonly from: string;
  readonly kind: "dependency" | "peer";
  readonly to: string;
}

/**
 * Every edge between the listed packages, from `dependencies` and `peerDependencies`.
 *
 * @since 0.0.1
 */
export function packageEdges(
  packages: ReadonlyArray<Pick<PackageFacts, "dependencies" | "id" | "peers">>,
): Array<PackageEdge> {
  const ids = new Set<string>(packages.map((facts) => facts.id));

  return packages.flatMap((facts) => [
    ...facts.dependencies
      .filter((id) => ids.has(id))
      .map((to): PackageEdge => ({ from: facts.id, kind: "dependency", to })),
    ...facts.peers
      .filter((peer) => peer.name.startsWith("@codefast/") && ids.has(peer.name.slice("@codefast/".length)))
      .map((peer): PackageEdge => ({ from: facts.id, kind: "peer", to: peer.name.slice("@codefast/".length) })),
  ]);
}

/**
 * How one group's packages relate, in one sentence each: "ui depends on tv, installed with it, and takes theme as a
 * peer." A package no edge touches "stands alone".
 *
 * @since 0.0.1
 */
export function groupSentences(
  group: PackageGroup,
  packages: ReadonlyArray<Pick<PackageFacts, "group" | "id">>,
  edges: ReadonlyArray<PackageEdge>,
): Array<string> {
  const members = packages.filter((facts) => facts.group === group);

  return members.flatMap((facts) => {
    const dependencies = edges.filter((edge) => edge.from === facts.id && edge.kind === "dependency");
    const peers = edges.filter((edge) => edge.from === facts.id && edge.kind === "peer");
    const touched = edges.some((edge) => edge.from === facts.id || edge.to === facts.id);

    if (!touched) {
      return [`${facts.id} stands alone.`];
    }

    const parts = [
      ...(dependencies.length > 0
        ? [`depends on ${listOf(dependencies.map((edge) => edge.to))}, installed with it`]
        : []),
      ...(peers.length > 0 ? [`takes ${listOf(peers.map((edge) => edge.to))} as a peer`] : []),
    ];

    return parts.length === 0 ? [] : [`${facts.id} ${parts.join(", and ")}.`];
  });
}

/**
 * The names under one folder of a package's subpath exports, in manifest order: `./hooks/use-latest` → `use-latest`
 * for `hooks`. A wildcard key such as `./css/*` is not a name.
 *
 * @since 0.0.1
 */
export function subpathNames(exports: ReadonlyArray<string>, folder: string): Array<string> {
  const prefix = `./${folder}/`;

  return exports
    .filter((key) => key.startsWith(prefix) && !key.includes("*"))
    .map((key) => key.slice(prefix.length))
    .filter((name) => !name.includes("/"));
}

/**
 * A kebab-case export path as the identifier it exports: `use-copy-to-clipboard` → `useCopyToClipboard`.
 *
 * @since 0.0.1
 */
export function camelName(name: string): string {
  return name.replaceAll(/-([a-z0-9])/g, (_match, letter: string) => letter.toUpperCase());
}

/**
 * A kebab-case export path as the component it exports: `button-group` → `ButtonGroup`.
 *
 * @since 0.0.1
 */
export function pascalName(name: string): string {
  const camel = camelName(name);

  return `${camel.charAt(0).toUpperCase()}${camel.slice(1)}`;
}

/**
 * The palette a page shows first: `sky`, the one the shell's own stylesheet uses, when the package ships it; else the
 * first by name; `undefined` for a package that ships none.
 *
 * @since 0.0.1
 */
export function defaultPalette(palettes: ReadonlyArray<Palette>): Palette | undefined {
  return palettes.find((palette) => palette.id === "sky") ?? palettes[0];
}

/**
 * A kebab-case export path as a reader says it: `checkbox-group` → `checkbox group`.
 *
 * @since 0.0.1
 */
export function spokenName(name: string): string {
  return name.replaceAll("-", " ");
}

/** Peers every React project already has, so an install command never lists them. */
const HOST_PEER = /^(?:react|react-dom|@types\/.+)$/;

/**
 * The packages an install command adds: a dev dependency alone, since its peers are the project's own; anything else
 * with its required peers, apart from React's: `@codefast/ui` → `@codefast/ui @codefast/theme`.
 *
 * @since 0.0.1
 */
export function installPackages(packageName: string, peers: ReadonlyArray<PackagePeer>, dev: boolean): Array<string> {
  return [
    packageName,
    ...(dev ? [] : peers.filter((peer) => !peer.optional && !HOST_PEER.test(peer.name)).map((peer) => peer.name)),
  ];
}

/**
 * The peers a reader installs or already has, as a sentence names them: React by its floor (`React 19`, with
 * `react-dom` folded into it), another package by name; type packages and optional peers are left out.
 *
 * @since 0.0.1
 */
export function peerNames(peers: ReadonlyArray<PackagePeer>): Array<string> {
  const named = peers.filter((peer) => !peer.optional && !peer.name.startsWith("@types/") && peer.name !== "react-dom");
  const react = named.filter((peer) => peer.name === "react").map((peer) => `React ${floorOf(peer.range)}`);

  // React leads: it is the peer every reader recognizes first.
  return [...react, ...named.filter((peer) => peer.name !== "react").map((peer) => peer.name)];
}
