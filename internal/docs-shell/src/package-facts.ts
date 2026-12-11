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
 * The floor of a peer across packages: the highest range any package declares for `name`.
 *
 * @since 0.0.1
 */
export function peerFloor(packages: ReadonlyArray<Pick<PackageFacts, "peers">>, name: string): string | undefined {
  return highestFloor(
    packages.flatMap((facts) => facts.peers.filter((peer) => peer.name === name).map((peer) => floorOf(peer.range))),
  );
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
