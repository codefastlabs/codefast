import type { TagProps } from "@internal/docs-content/vocabulary";

import type { Messages } from "#messages/table";
import type { PackageId, PackageMetadata, PackagePeer, Palette } from "#site/package-ids";

/**
 * The groups the hub sorts packages into, in its filter's order.
 *
 * @since 0.0.1
 */
export const PACKAGE_GROUPS = ["Interface", "Architecture", "Analytics", "Tooling"] as const;

/**
 * A group of packages on the hub.
 *
 * @since 0.0.1
 */
export type PackageGroup = (typeof PACKAGE_GROUPS)[number];

interface PackageSite {
  /** Whether a project installs the package as a dev dependency. */
  readonly dev: boolean;
  readonly group: PackageGroup;
  readonly live: boolean;
  readonly monogram: string;
  /** Whether any of the package's code runs in a browser, so the browser floor applies to it. */
  readonly runsInBrowser: boolean;
}

/**
 * The shell's own facts about each package site: its menu tile, its group, how it is installed and whether it is
 * deployed. Its description, version and dependencies come from the package's `package.json`, never from here.
 *
 * @since 0.0.4
 */
export const PACKAGE_SITES: Readonly<Record<PackageId, PackageSite>> = {
  cli: { dev: true, group: "Tooling", live: true, monogram: ">_", runsInBrowser: false },
  di: { dev: false, group: "Architecture", live: true, monogram: "di", runsInBrowser: true },
  "di-testing": { dev: true, group: "Architecture", live: true, monogram: "dt", runsInBrowser: false },
  theme: { dev: false, group: "Interface", live: true, monogram: "th", runsInBrowser: true },
  tracking: { dev: false, group: "Analytics", live: true, monogram: "tr", runsInBrowser: true },
  tv: { dev: false, group: "Interface", live: true, monogram: "tv", runsInBrowser: true },
  "typescript-config": { dev: true, group: "Tooling", live: true, monogram: "ts", runsInBrowser: false },
  ui: { dev: false, group: "Interface", live: true, monogram: "ui", runsInBrowser: true },
};

/**
 * Everything the hub shows of one package: its `package.json` facts and current release, its group, and the command
 * that installs it.
 *
 * @since 0.0.1
 */
export interface PackageFacts extends PackageMetadata {
  readonly group: PackageGroup;
  readonly id: PackageId;
  /** `pnpm add` with the package and the peers a project adds by hand; `-D` for a dev dependency. */
  readonly install: string;
  /** Whether any of the package's code runs in a browser. */
  readonly runsInBrowser: boolean;
}

/**
 * The command that installs a package with {@link installPackages}'s peers; `-D` for a dev dependency.
 *
 * @since 0.0.1
 */
export function installCommand(id: PackageId, metadata: Pick<PackageMetadata, "peers">, dev: boolean): string {
  return ["pnpm add", ...(dev ? ["-D"] : []), ...installPackages(`@codefast/${id}`, metadata.peers, dev)].join(" ");
}

/**
 * The hub's facts about one package, from what its folder holds.
 *
 * @since 0.0.4
 */
export function factsOf(id: PackageId, metadata: PackageMetadata): PackageFacts {
  const { dev, group, runsInBrowser } = PACKAGE_SITES[id];

  return { ...metadata, group, id, install: installCommand(id, metadata, dev), runsInBrowser };
}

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

/** The browsers that share a floor, and the floor. */
const BROWSER_FLOOR: ReadonlyArray<{ readonly names: ReadonlyArray<string>; readonly version: string }> = [
  { names: ["Chrome", "Edge"], version: "136" },
  { names: ["Firefox"], version: "136" },
  { names: ["Safari"], version: "18.4" },
];

/**
 * The browsers every package's browser code supports, as [SUPPORT.md](../../../../SUPPORT.md#browsers) states them:
 * `Chrome and Edge 136, Firefox 136, Safari 18.4`. No `package.json` field carries it, so a unit test holds the two
 * equal.
 *
 * @since 0.0.4
 */
export function browserFloor(messages: Messages): string {
  return BROWSER_FLOOR.map(({ names, version }) => `${listOf(names, messages)} ${version}`).join(", ");
}

/**
 * The floor of a peer across packages: the highest range any package requires for `name`. An optional peer sets none,
 * since the package works without it.
 *
 * @since 0.0.1
 */
export function peerFloor(packages: ReadonlyArray<Pick<PackageFacts, "peers">>, name: string): string | undefined {
  return highestFloor(
    packages.flatMap((facts) =>
      facts.peers.filter((peer) => !peer.optional && peer.name === name).map((peer) => floorOf(peer.range)),
    ),
  );
}

/**
 * Joins names the way a sentence lists them: `a`, `a and b`, `a, b and c`.
 *
 * @since 0.0.1
 */
export function listOf(names: ReadonlyArray<string>, messages: Messages): string {
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")}${messages.and}${names.at(-1) ?? ""}`;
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
 * The id of the heading over the `ReleaseList`: a page that shows the badge titles that section "Releases" in English.
 *
 * @since 0.0.4
 */
export const RELEASES_ID = "releases";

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
 * How one group's packages relate, in one sentence each: "ui depends on tv, installed with it." or "di-testing takes di
 * as a peer." A package no edge touches "stands alone".
 *
 * @since 0.0.1
 */
export function groupSentences(
  group: PackageGroup,
  packages: ReadonlyArray<Pick<PackageFacts, "group" | "id">>,
  edges: ReadonlyArray<PackageEdge>,
  messages: Messages,
): Array<string> {
  const members = packages.filter((facts) => facts.group === group);

  return members.flatMap((facts) => {
    const related = (kind: PackageEdge["kind"]): string | undefined => {
      const ids = edges.filter((edge) => edge.from === facts.id && edge.kind === kind).map((edge) => edge.to);

      return ids.length === 0 ? undefined : listOf(ids, messages);
    };
    const dependencies = related("dependency");
    const peers = related("peer");

    if (dependencies !== undefined || peers !== undefined) {
      return [messages.packageMap.relation(facts.id, dependencies, peers)];
    }

    return edges.some((edge) => edge.to === facts.id) ? [] : [messages.packageMap.alone(facts.id)];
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

/**
 * The names a page lists in a comma-separated prop, each checked against the ones the package exports.
 *
 * @throws Error naming the prop and the first name the package does not export.
 */
function pickNames(list: string, known: ReadonlyArray<string>, prop: string): Array<string> {
  const names = list
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name !== "");
  const unknown = names.find((name) => !known.includes(name));

  if (unknown !== undefined) {
    throw new Error(`BuildingBlocks ${prop}: the package exports no "${unknown}"`);
  }

  return names;
}

/**
 * The primitives in the order a page names them, which must name each one the package exports exactly once; the
 * package's order without a pick.
 *
 * @throws Error when the pick leaves a primitive out or names one twice.
 */
function orderPrimitives(primitives: ReadonlyArray<string>, pick: string | undefined): Array<string> {
  if (pick === undefined) {
    return [...primitives];
  }

  const ordered = pickNames(pick, primitives, "primitives");

  if (new Set(ordered).size !== primitives.length || ordered.length !== primitives.length) {
    throw new Error(`BuildingBlocks primitives: name each of ${primitives.join(", ")} once`);
  }

  return ordered;
}

/** How many hooks a page names that picks none, before it counts the rest. */
const NAMED_HOOKS = 4;

/**
 * One kind of building block: how many a package exports, and what they are.
 *
 * @since 0.0.4
 */
export interface BlockGroup {
  /** Names in backticks are code. */
  readonly text: string;
  readonly title: string;
}

/**
 * The building blocks a package exports beside its components: its hooks, its variant functions and its primitives,
 * counted and named from its exports.
 *
 * @throws Error when the page picks a name that the package does not export.
 *
 * @since 0.0.4
 */
export function blockGroups(
  { exports }: Pick<PackageFacts, "exports">,
  picks: TagProps<"BuildingBlocks">,
  messages: Messages,
): Array<BlockGroup> {
  const { buildingBlocks: words } = messages;
  const hooks = subpathNames(exports, "hooks").map(camelName);
  const shown = picks.hooks === undefined ? hooks.slice(0, NAMED_HOOKS) : pickNames(picks.hooks, hooks, "hooks");
  const hidden = hooks.length - shown.length;
  const names = shown.map((hook) => `\`${hook}\``);
  const variants = subpathNames(exports, "variants");
  const variant = variants.includes("button") ? "button" : variants[0];
  const primitives = orderPrimitives(subpathNames(exports, "primitives"), picks.primitives).map(spokenName);

  return [
    ...(hooks.length === 0
      ? []
      : [
          {
            text: hidden > 0 ? `${names.join(", ")}${words.more(hidden)}` : `${listOf(names, messages)}.`,
            title: words.hooks(hooks.length),
          },
        ]),
    ...(variant === undefined
      ? []
      : [{ text: words.style(`${camelName(variant)}Variants()`, "cn()"), title: words.variants(variants.length) }]),
    ...(primitives.length === 0
      ? []
      : [{ text: words.unstyled(primitives.join(", ")), title: words.primitives(primitives.length) }]),
  ];
}

/** Peers every React project already has, so an install command never lists them. */
const HOST_PEER = /^(?:react|react-dom|@types\/.+)$/;

/**
 * The packages an install command adds: a dev dependency alone, since its peers are the project's own; anything else
 * with its required peers, apart from React's.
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

/**
 * The tooling group: every package is built with it, so the map draws it under the others and says it last.
 *
 * @since 0.0.4
 */
export const TOOLING: PackageGroup = "Tooling";

/**
 * How the packages relate, in the words of the map: one entry per group, the tooling last.
 *
 * @since 0.0.4
 */
export function mapSentences(
  packages: ReadonlyArray<PackageFacts>,
  edges: ReadonlyArray<PackageEdge>,
  messages: Messages,
): Array<{ readonly group: PackageGroup; readonly text: string }> {
  const tooling = packages.filter((facts) => facts.group === TOOLING).map((facts) => facts.id);

  return [
    ...PACKAGE_GROUPS.filter((group) => group !== TOOLING).flatMap((group) => {
      const lines = groupSentences(group, packages, edges, messages);

      return lines.length === 0 ? [] : [{ group, text: lines.join(" ") }];
    }),
    ...(tooling.length === 0
      ? []
      : [{ group: TOOLING, text: messages.packageMap.builtWith.join(listOf(tooling, messages)) }]),
  ];
}

/**
 * The day of the newest release and the packages it moved, and what each version in the list opens.
 *
 * @since 0.0.4
 */
export function releaseIntro(packages: ReadonlyArray<PackageFacts>, messages: Messages): string {
  const { day, releases } = messages;
  const latest = latestRelease(packages);

  return `${latest === undefined ? "" : `${releases.intro(day(latest.day), listOf(latest.ids, messages))} `}${releases.opens}`;
}

/**
 * What a reader needs beside a package: the peers it takes (React by its floor, another package by name), its Node.js,
 * the browsers its browser code supports when it has any, and the TypeScript that every package is built and checked
 * with. The hub, which has no package of its own, names what the packages share.
 *
 * @since 0.0.4
 */
export function requirementParts(
  own: PackageFacts | undefined,
  packages: ReadonlyArray<PackageFacts>,
  messages: Messages,
): Array<string> {
  const { requirements } = messages;
  const node = own === undefined ? nodeFloor(packages) : floorOf(own.node);
  const typescript = peerFloor(packages, "typescript");
  const peers = own === undefined ? [] : peerNames(own.peers).filter((name) => name !== "typescript");

  return [
    ...(peers.length === 0 ? [] : [requirements.peers(listOf(peers, messages), peers.length)]),
    ...(node === undefined ? [] : [requirements.node(node)]),
    ...(own?.runsInBrowser === false ? [] : [browserFloor(messages)]),
    ...(typescript === undefined ? [] : [requirements.typescript(typescript)]),
  ];
}

/** The component the second step imports, when the package exports it. */
const FIRST_COMPONENT = "button";

/**
 * One step after the install of a styled package: what to do, and its code.
 *
 * @since 0.0.4
 */
export interface SetupStep {
  readonly code: string;
  readonly label: string;
  readonly lang: "css" | "ts";
}

/**
 * The steps after installing a styled package: import Tailwind, a theme and the preset in that order, then import a
 * component; nothing for a package that ships no themes.
 *
 * @since 0.0.4
 */
export function setupSteps(
  { exports, id, palettes }: Pick<PackageFacts, "exports" | "id" | "palettes">,
  picked: string | undefined,
  { setup }: Messages,
): Array<SetupStep> {
  const name = `@codefast/${id}`;
  const palette = palettes.find((candidate) => candidate.id === picked) ?? defaultPalette(palettes);

  if (palette === undefined) {
    return [];
  }

  return [
    {
      code: [
        `@import "tailwindcss";`,
        `@import "${name}/css/themes/${palette.id}.css";`,
        `@import "${name}/css/preset.css";`,
      ].join("\n"),
      label: setup.styles,
      lang: "css",
    },
    ...(exports.includes(`./${FIRST_COMPONENT}`)
      ? [
          {
            code: `import { ${pascalName(FIRST_COMPONENT)} } from "${name}/${FIRST_COMPONENT}";`,
            label: setup.component,
            lang: "ts" as const,
          },
        ]
      : []),
  ];
}

/**
 * One cell of the baseline: what it is, its value, and a line on where it holds.
 *
 * @since 0.0.1
 */
export interface BaselineFloor {
  readonly label: string;
  readonly note: string;
  readonly value: string;
}

function same<Value>(values: ReadonlyArray<Value>): boolean {
  return values.every((value) => value === values[0]);
}

/**
 * The floors and terms the packages share, each read from their `package.json`: the TypeScript and React peers, the
 * Node.js engines, the major version and the license.
 *
 * @since 0.0.1
 */
export function baselineFloors(packages: ReadonlyArray<PackageFacts>, messages: Messages): Array<BaselineFloor> {
  const { andUp, license, node: nodeNotes, react: reactNotes, typescript: compiler, versions } = messages.baseline;
  const floors: Array<BaselineFloor> = [];
  const typescript = peerFloor(packages, "typescript");
  const react = peerFloor(packages, "react");
  const node = nodeFloor(packages);
  const majors = packages.map((facts) => facts.version.split(".")[0] ?? "");
  const licenses = packages.map((facts) => facts.license);

  if (typescript !== undefined) {
    floors.push({
      label: "TypeScript",
      note: compiler,
      value: andUp(typescript),
    });
  }

  if (node !== undefined) {
    floors.push({
      label: "Node.js",
      note: same(packages.map((facts) => floorOf(facts.node))) ? nodeNotes.same : nodeNotes.highest,
      value: andUp(node),
    });
  }

  if (react !== undefined) {
    const users = Map.groupBy(
      packages.flatMap(({ id, peers }) =>
        peers.filter((peer) => peer.name === "react").map((peer) => ({ floor: floorOf(peer.range), id })),
      ),
      ({ floor }) => floor,
    );
    const namesAt = (floor: string): string =>
      listOf(
        (users.get(floor) ?? []).map(({ id }) => id),
        messages,
      );
    const lower = [...users.keys()]
      .filter((floor) => floor !== react)
      .map((floor) => reactNotes.lower(namesAt(floor), floor))
      .join("");

    floors.push({
      label: "React",
      note: users.get(react)?.length === packages.length ? reactNotes.every : reactNotes.some(namesAt(react), lower),
      value: andUp(react),
    });
  }

  if (majors.length > 0 && same(majors)) {
    floors.push({
      label: versions.label,
      note: majors[0] === "0" ? versions.zero : versions.stable,
      value: `${majors[0] ?? ""}.x`,
    });
  }

  if (licenses.length > 0 && same(licenses)) {
    floors.push({
      label: license.label,
      note: license.note,
      value: licenses[0] ?? "",
    });
  }

  return floors;
}
