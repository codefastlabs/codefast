import type { JSX } from "react";

import { floorOf, listOf, nodeFloor, peerFloor } from "#package-facts";
import type { PackageFacts } from "#site-config";
import { allPackageFacts } from "#site-config";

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
export function baselineFloors(packages: ReadonlyArray<PackageFacts>): Array<BaselineFloor> {
  const floors: Array<BaselineFloor> = [];
  const typescript = peerFloor(packages, "typescript");
  const react = peerFloor(packages, "react");
  const node = nodeFloor(packages);
  const majors = packages.map((facts) => facts.version.split(".")[0] ?? "");
  const licenses = packages.map((facts) => facts.license);

  if (typescript !== undefined) {
    floors.push({
      label: "TypeScript",
      note: "The compiler the packages are built and checked with.",
      value: `${typescript} and up`,
    });
  }

  if (node !== undefined) {
    floors.push({
      label: "Node.js",
      note: same(packages.map((facts) => floorOf(facts.node)))
        ? "The same engines floor in every package.json."
        : "The highest engines floor any package.json declares.",
      value: `${node} and up`,
    });
  }

  if (react !== undefined) {
    const users = packages
      .filter((facts) => facts.peers.some((peer) => peer.name === "react"))
      .map((facts) => facts.id);

    floors.push({
      label: "React",
      note: users.length === packages.length ? "For every package." : `For ${listOf(users)}. The rest need no React.`,
      value: `${react} and up`,
    });
  }

  if (majors.length > 0 && same(majors)) {
    floors.push({
      label: "Versions",
      note:
        majors[0] === "0"
          ? "A minor may break; each package versions on its own."
          : "Each package versions on its own.",
      value: `${majors[0] ?? ""}.x`,
    });
  }

  if (licenses.length > 0 && same(licenses)) {
    floors.push({
      label: "License",
      note: "Every package, with its own copy of the license.",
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
  return (
    <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-px overflow-hidden rounded-xl bg-border ring-1 ring-border">
      {baselineFloors(allPackageFacts()).map((floor) => (
        <div key={floor.label} className="flex flex-col gap-1 bg-background p-4">
          <dt className="text-xs font-medium text-muted-foreground">{floor.label}</dt>
          <dd className="m-0 text-2xl font-semibold tracking-tight">{floor.value}</dd>
          <dd className="m-0 text-sm text-muted-foreground">{floor.note}</dd>
        </div>
      ))}
    </dl>
  );
}
