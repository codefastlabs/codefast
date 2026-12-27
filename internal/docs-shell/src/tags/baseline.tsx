import type { JSX } from "react";

import { useMessages } from "#messages/context";
import type { Messages } from "#messages/table";
import { floorOf, listOf, nodeFloor, peerFloor } from "#site/package-facts";
import type { PackageFacts } from "#site/site-config";
import { allPackageFacts } from "#site/site-config";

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
    const users = packages
      .filter((facts) => facts.peers.some((peer) => peer.name === "react"))
      .map((facts) => facts.id);

    floors.push({
      label: "React",
      note: users.length === packages.length ? reactNotes.every : reactNotes.some(listOf(users, messages)),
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

/**
 * What every package shares, one cell each, as hairline-divided tiles.
 *
 * @since 0.0.1
 */
export function Baseline(): JSX.Element {
  const messages = useMessages();

  return (
    <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-px overflow-hidden rounded-xl bg-border ring-1 ring-border">
      {baselineFloors(allPackageFacts(), messages).map((floor) => (
        <div key={floor.label} className="flex flex-col gap-1 bg-background p-4">
          <dt className="text-xs font-medium text-muted-foreground">{floor.label}</dt>
          <dd className="m-0 text-2xl font-semibold tracking-tight">{floor.value}</dd>
          <dd className="m-0 text-sm text-muted-foreground">{floor.note}</dd>
        </div>
      ))}
    </dl>
  );
}
