import type { JSX } from "react";

import { useMessages } from "#messages/context";
import { ScrollRegion } from "#parts/scroll-region";
import type { PackageEdge } from "#site/package-facts";
import { groupSentences, listOf, packageEdges } from "#site/package-facts";
import type { PackageFacts, PackageGroup } from "#site/site-config";
import { PACKAGE_GROUPS, allPackageFacts } from "#site/site-config";

const BOX_WIDTH = 190;
const BOX_HEIGHT = 56;
const BOX_GAP = 46;
const COLUMN_GAP = 32;
const PANEL_PADDING = 20;
const PANEL_GAP = 20;
const PANEL_TOP = 8;
const BOXES_TOP = 48;
const PANEL_BOTTOM_PADDING = 26;
const STRIP_GAP = 16;
const STRIP_HEIGHT = 56;

/** The tooling group: drawn as one strip under the others, since every package is built with it. */
const TOOLING: PackageGroup = "Tooling";

interface Box {
  readonly id: string;
  readonly version: string;
  readonly x: number;
  readonly y: number;
}

interface Panel {
  readonly boxes: ReadonlyArray<Box>;
  readonly group: PackageGroup;
  readonly width: number;
  readonly x: number;
}

/**
 * Where each group's panel and each package's box go: one panel per group, side by side; in a panel, the packages that
 * others depend on in the start column and the ones that depend on them in the end column, each column centered.
 *
 * @since 0.0.1
 */
export function layoutMap(
  packages: ReadonlyArray<Pick<PackageFacts, "group" | "id" | "version">>,
  edges: ReadonlyArray<PackageEdge>,
): { readonly height: number; readonly panels: ReadonlyArray<Panel>; readonly width: number } {
  const groups = PACKAGE_GROUPS.filter((group) => group !== TOOLING);
  const columnsOf = groups.map((group) => {
    const members = packages.filter((facts) => facts.group === group);
    const dependents = members.filter((facts) => edges.some((edge) => edge.from === facts.id));
    const rest = members.filter((facts) => !dependents.includes(facts));

    return dependents.length === 0 ? [rest] : [rest, dependents];
  });
  const tallest = Math.max(1, ...columnsOf.flat().map((column) => column.length));
  const columnHeight = tallest * BOX_HEIGHT + (tallest - 1) * BOX_GAP;
  let x = 0;

  const panels = groups.map((group, index): Panel => {
    const columns = columnsOf[index] ?? [];
    const width = PANEL_PADDING * 2 + columns.length * BOX_WIDTH + (columns.length - 1) * COLUMN_GAP;
    const boxes = columns.flatMap((column, columnIndex) => {
      const height = column.length * BOX_HEIGHT + (column.length - 1) * BOX_GAP;
      const top = BOXES_TOP + (columnHeight - height) / 2;

      return column.map((facts, row) => ({
        id: facts.id,
        version: facts.version,
        x: x + PANEL_PADDING + columnIndex * (BOX_WIDTH + COLUMN_GAP),
        y: top + row * (BOX_HEIGHT + BOX_GAP),
      }));
    });
    const panel = { boxes, group, width, x };

    x += width + PANEL_GAP;

    return panel;
  });

  return { height: BOXES_TOP + columnHeight + PANEL_BOTTOM_PADDING, panels, width: Math.max(0, x - PANEL_GAP) };
}

function ArrowMarker(): JSX.Element {
  return (
    <defs>
      <marker
        id="package-map-arrow"
        markerHeight="7"
        markerWidth="7"
        orient="auto-start-reverse"
        refX="9"
        refY="5"
        viewBox="0 0 10 10"
      >
        <path d="M0 0 L10 5 L0 10 z" fill="var(--muted-foreground)" />
      </marker>
    </defs>
  );
}

function EdgeLine({
  edge,
  from,
  to,
}: {
  readonly edge: PackageEdge;
  readonly from: Box;
  readonly to: Box;
}): JSX.Element {
  const leftward = to.x < from.x;
  const x1 = leftward ? from.x - 2 : from.x + BOX_WIDTH + 2;
  const x2 = leftward ? to.x + BOX_WIDTH + 4 : to.x - 4;

  return (
    <line
      markerEnd="url(#package-map-arrow)"
      stroke="var(--muted-foreground)"
      strokeDasharray={edge.kind === "peer" ? "5 4" : undefined}
      strokeWidth="1.5"
      x1={x1}
      x2={x2}
      y1={from.y + BOX_HEIGHT / 2}
      y2={to.y + BOX_HEIGHT / 2}
    />
  );
}

function legendLine(dashed: boolean): JSX.Element {
  return (
    <svg aria-hidden height="8" width="28">
      <line
        stroke="var(--muted-foreground)"
        strokeDasharray={dashed ? "5 4" : undefined}
        strokeWidth="1.5"
        x1="0"
        x2="28"
        y1="4"
        y2="4"
      />
    </svg>
  );
}

/**
 * How the packages relate, from each `package.json`: a dependency installs with its package, a peer is the reader's to
 * pin. Drawn from 768px as one panel per group with the tooling strip under them; on a phone, one sentence per group.
 *
 * @since 0.0.1
 */
export function PackageMap(): JSX.Element {
  const messages = useMessages();
  const { builtWith, dependency, label, peer } = messages.packageMap;
  const { groups } = messages.packages;
  const packages = allPackageFacts();
  const edges = packageEdges(packages);
  const { height, panels, width } = layoutMap(packages, edges);
  const boxes = new Map(panels.flatMap((panel) => panel.boxes.map((box) => [box.id, box] as const)));
  const tooling = packages.filter((facts) => facts.group === TOOLING).map((facts) => facts.id);
  const stripY = PANEL_TOP + height + STRIP_GAP;
  const sentences = [
    ...PACKAGE_GROUPS.filter((group) => group !== TOOLING).flatMap((group) => {
      const lines = groupSentences(group, packages, edges, messages);

      return lines.length === 0 ? [] : [{ group, text: lines.join(" ") }];
    }),
    ...(tooling.length === 0 ? [] : [{ group: TOOLING, text: builtWith.join(listOf(tooling, messages)) }]),
  ];

  return (
    <figure className="m-0 flex flex-col gap-4 rounded-xl bg-card p-6 text-card-foreground shadow-xs ring-1 ring-foreground/10">
      <ScrollRegion as="section" aria-label={messages.table.scrolls(label)} className="overflow-x-auto max-md:hidden">
        <svg
          aria-label={`${label}. ${sentences.map((sentence) => sentence.text).join(" ")}`}
          className="block h-auto w-full min-w-[760px]"
          role="img"
          viewBox={`0 0 ${width} ${stripY + STRIP_HEIGHT}`}
        >
          <ArrowMarker />
          {panels.map((panel) => (
            <g key={panel.group}>
              <rect
                fill="var(--muted)"
                height={height}
                opacity="0.55"
                rx="12"
                width={panel.width}
                x={panel.x}
                y={PANEL_TOP}
              />
              <text
                fill="var(--muted-foreground)"
                fontFamily="var(--font-sans)"
                fontSize="12"
                fontWeight="600"
                x={panel.x + 16}
                y={PANEL_TOP + 24}
              >
                {groups[panel.group]}
              </text>
            </g>
          ))}
          {edges.map((edge) => {
            const from = boxes.get(edge.from);
            const to = boxes.get(edge.to);

            return from === undefined || to === undefined ? null : (
              <EdgeLine key={`${edge.from}-${edge.to}`} edge={edge} from={from} to={to} />
            );
          })}
          {[...boxes.values()].map((box) => (
            <g key={box.id}>
              <rect
                fill="var(--card)"
                height={BOX_HEIGHT}
                rx="8"
                stroke="var(--border)"
                width={BOX_WIDTH}
                x={box.x}
                y={box.y}
              />
              <text
                fill="var(--foreground)"
                fontFamily="var(--font-mono)"
                fontSize="14"
                fontWeight="600"
                textAnchor="middle"
                x={box.x + BOX_WIDTH / 2}
                y={box.y + 24}
              >
                @codefast/{box.id}
              </text>
              <text
                fill="var(--muted-foreground)"
                fontFamily="var(--font-mono)"
                fontSize="12"
                textAnchor="middle"
                x={box.x + BOX_WIDTH / 2}
                y={box.y + 42}
              >
                v{box.version}
              </text>
            </g>
          ))}
          {tooling.length === 0 ? null : (
            <g>
              <rect fill="var(--muted)" height={STRIP_HEIGHT} opacity="0.55" rx="12" width={width} x="0" y={stripY} />
              <text
                fill="var(--muted-foreground)"
                fontFamily="var(--font-sans)"
                fontSize="12"
                fontWeight="600"
                x="16"
                y={stripY + 24}
              >
                {groups[TOOLING]}
              </text>
              <text fill="var(--foreground)" fontFamily="var(--font-sans)" fontSize="14" x="16" y={stripY + 44}>
                {builtWith[0]}
                {tooling.map((id, index) => (
                  <tspan key={id}>
                    {index === 0 ? "" : index === tooling.length - 1 ? messages.and : ", "}
                    <tspan fontFamily="var(--font-mono)" fontWeight="600">
                      {id}
                    </tspan>
                  </tspan>
                ))}
                {builtWith[1]}
              </text>
            </g>
          )}
        </svg>
      </ScrollRegion>
      <dl className="m-0 flex flex-col gap-4 md:hidden">
        {sentences.map((sentence) => (
          <div key={sentence.group} className="flex flex-col gap-1">
            <dt className="text-xs font-medium text-muted-foreground">{groups[sentence.group]}</dt>
            <dd className="m-0 text-sm">{sentence.text}</dd>
          </div>
        ))}
      </dl>
      <figcaption className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground max-md:hidden">
        <span className="inline-flex items-center gap-2">
          {legendLine(false)}
          {dependency}
        </span>
        <span className="inline-flex items-center gap-2">
          {legendLine(true)}
          {peer}
        </span>
      </figcaption>
    </figure>
  );
}
