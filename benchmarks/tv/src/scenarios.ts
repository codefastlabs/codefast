/** Every row of the suite, declared once: what it renders, whether it merges, and the digest all sides must match. */
import { defineScenarios } from "@internal/bench/scenario";

import * as cn from "#fixtures/cn";
import * as complex from "#fixtures/complex";
import * as compoundSlots from "#fixtures/compound-slots";
import * as dataCells from "#fixtures/data-cells";
import { distinctSelections, MISS_STREAM_LENGTH } from "#fixtures/distinct";
import * as extendsFixture from "#fixtures/extends";
import * as extreme from "#fixtures/extreme";
import * as extremeSlots from "#fixtures/extreme-slots";
import * as override from "#fixtures/override";
import * as simple from "#fixtures/simple";
import * as slotClass from "#fixtures/slot-class";
import * as slotOverride from "#fixtures/slot-override";
import * as slots from "#fixtures/slots";
import * as wideSlots from "#fixtures/wide-slots";
import type { Workload } from "#workload";
import { classDigest } from "#workload";

/** Calls of the timed pass per sample; one pass is a dozen or so renders. */
const BATCH = 100;

/** Renders one walking pass takes from its stream, so no pass repeats the last. */
const PER_PASS = 16;

/**
 * Where a row's cost comes from, by what the resolver's caches already hold:
 * - `hit` repeats a few selections, as a list re-renders them, so a library that keeps a resolution answers from it;
 * - `miss` walks selections no cache holds a cycle of, so every call computes;
 * - `cold` defines the component inside the call and renders it once, as a page that shows it once does;
 * - `merge` is the `miss` stream without the merge, which prices the merge on its own;
 * - `composition` renders through a resolver built from another, and `call-site` prices what each call passes in.
 */
type Group = "hit" | "miss" | "cold" | "merge" | "composition" | "call-site";

interface Row {
  readonly id: string;
  readonly group: Group;
  readonly description: string;
  readonly workload: Workload;
  readonly merge: boolean;
  /** Passes the digest covers, for a workload whose passes differ; one by default. */
  readonly checkCalls?: number | undefined;
}

/** A `hit` row: a fixture's few selections, every pass, merging as an application does. */
function hit(id: string, description: string, workload: Workload): Row {
  return { id, group: "hit", description: `${description}, its selections repeated`, workload, merge: true };
}

/** Passes a walking row takes to cover its whole stream once, which its digest checks. */
function cycle(calls: ReadonlyArray<unknown>): number {
  return Math.ceil(calls.length / PER_PASS);
}

const simpleStream = distinctSelections(simple.config, MISS_STREAM_LENGTH);
const slotsStream = distinctSelections(slots.config, MISS_STREAM_LENGTH / 2).map((props) => ({ props }));

/** Each row's workload and merge flag, by id; the child entries build from this. */
export const ROWS: ReadonlyArray<Row> = [
  hit("simple-hit", "A button's variants", { kind: "flat", config: simple.config, calls: simple.calls }),
  hit("complex-hit", "Many variants with compound variants and booleans", {
    kind: "flat",
    config: complex.config,
    calls: complex.calls,
  }),
  hit("extreme-hit", "A deliberately oversized variant matrix", {
    kind: "flat",
    config: extreme.config,
    calls: extreme.calls,
  }),
  hit("slots-hit", "A card's slots, every slot rendered", { kind: "slots", config: slots.config, calls: slots.calls }),
  hit("compound-slots-hit", "Compound variants that target slots, every slot rendered", {
    kind: "slots",
    config: compoundSlots.config,
    calls: compoundSlots.calls,
  }),
  hit("extreme-slots-hit", "An oversized variant matrix over many slots", {
    kind: "slots",
    config: extremeSlots.config,
    calls: extremeSlots.calls,
  }),
  hit("wide-slots-hit", "Many slots and compound-tested variants, every slot rendered", {
    kind: "slots",
    config: wideSlots.config,
    calls: wideSlots.calls,
  }),
  {
    id: "simple-miss",
    group: "miss",
    description: "The button over a stream of selections, each resolving to classes no other does",
    workload: { kind: "flat", config: simple.config, calls: simpleStream, render: { mode: "walk", perPass: PER_PASS } },
    merge: true,
    checkCalls: cycle(simpleStream),
  },
  {
    id: "slots-miss",
    group: "miss",
    description: "The card over a stream of selections no two alike, every slot rendered",
    workload: { kind: "slots", config: slots.config, calls: slotsStream, render: { mode: "walk", perPass: PER_PASS } },
    merge: true,
    checkCalls: cycle(slotsStream),
  },
  {
    id: "simple-miss-without-merge",
    group: "merge",
    description: "The simple-miss stream with the merge turned off",
    workload: { kind: "flat", config: simple.config, calls: simpleStream, render: { mode: "walk", perPass: PER_PASS } },
    merge: false,
    checkCalls: cycle(simpleStream),
  },
  {
    id: "simple-cold",
    group: "cold",
    description: "Define the button and render its dozen selections once",
    workload: { kind: "flat", config: simple.config, calls: simple.calls, render: { mode: "cold" } },
    merge: true,
  },
  {
    id: "slots-cold",
    group: "cold",
    description: "Define the card and render each of its selections once, every slot",
    workload: { kind: "slots", config: slots.config, calls: slots.calls, render: { mode: "cold" } },
    merge: true,
  },
  {
    id: "extends",
    group: "composition",
    description: "A configuration extending another resolver, its selections repeated",
    workload: {
      kind: "extends",
      base: extendsFixture.base,
      extension: extendsFixture.extension,
      calls: extendsFixture.calls,
    },
    merge: true,
  },
  // The button through the factory, so the pair against `simple-hit` prices the factory alone.
  {
    id: "create-tv",
    group: "composition",
    description: "The button from the createTV factory, its selections repeated",
    workload: { kind: "create-tv", config: simple.config, calls: simple.calls },
    merge: true,
  },
  {
    id: "cn",
    group: "call-site",
    description: "cn() over a static class list with the caller's usually absent className",
    workload: { kind: "cn", calls: cn.calls },
    merge: true,
  },
  {
    id: "override",
    group: "call-site",
    description: "The button from many call sites, each passing its own className, some conflicting",
    workload: { kind: "flat", config: simple.config, calls: override.calls },
    merge: true,
  },
  {
    id: "unique-class",
    group: "call-site",
    description: "The button from many call sites, each with a className no earlier call passed",
    workload: {
      kind: "unique-class",
      config: simple.config,
      calls: override.calls,
      className: (serial) => `w-[${String(serial)}px] gap-[${String(serial % 97)}px]`,
    },
    merge: true,
    // Every pass mints new classNames; a second pass shows that what a library kept from the first changes no answer.
    checkCalls: 2,
  },
  {
    id: "slot-class",
    group: "call-site",
    description: "Card slots each called with the className their sub-component was given",
    workload: { kind: "slots", config: slots.config, calls: slotClass.calls },
    merge: true,
  },
  {
    id: "slot-override",
    group: "call-site",
    description: "Card slots, some called with a variant of their own that overrides the card's",
    workload: { kind: "slots", config: slots.config, calls: slotOverride.calls },
    merge: true,
  },
  {
    id: "data-cells",
    group: "call-site",
    description: "Table cells keyed by row status and column, walking a long stream of calls that repeat",
    workload: {
      kind: "flat",
      config: dataCells.config,
      calls: dataCells.calls,
      render: { mode: "walk", perPass: PER_PASS },
    },
    merge: true,
    checkCalls: cycle(dataCells.calls),
  },
];

/** The suite's scenarios; one timed call renders one pass of the row's workload. */
export const scenarios = defineScenarios(
  ROWS.map(({ id, group, description, checkCalls }) => ({
    id,
    group,
    description,
    batch: BATCH,
    checkCalls,
    digest: (output: ReadonlyArray<string>) => classDigest(output),
  })),
);
