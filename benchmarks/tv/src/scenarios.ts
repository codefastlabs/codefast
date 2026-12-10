/** Every row of the suite, declared once: what it renders, whether it merges, and the digest all sides must match. */
import { defineScenarios } from "@internal/bench/scenario";

import * as cn from "#fixtures/cn";
import * as complex from "#fixtures/complex";
import * as compoundSlots from "#fixtures/compound-slots";
import * as dataCells from "#fixtures/data-cells";
import * as extendsFixture from "#fixtures/extends";
import * as extreme from "#fixtures/extreme";
import * as extremeSlots from "#fixtures/extreme-slots";
import * as override from "#fixtures/override";
import * as simple from "#fixtures/simple";
import * as slotClass from "#fixtures/slot-class";
import * as slots from "#fixtures/slots";
import * as wideSlots from "#fixtures/wide-slots";
import type { Workload } from "#workload";
import { classDigest } from "#workload";

/** Calls of the timed pass per sample; one pass is a dozen or so renders. */
const BATCH = 100;

/** Cell renders one `data-cells` pass takes as it walks the stream, so no pass repeats the last. */
const DATA_CELLS_PER_PASS = 16;

/**
 * Where a row's cost comes from, and its section in `RESULTS.md`: resolving a flat configuration, resolving slots,
 * building one resolver from another, or what each call site passes in.
 */
type Group = "flat" | "slots" | "composition" | "call-site";

interface Row {
  readonly id: string;
  readonly group: Group;
  readonly description: string;
  readonly workload: Workload;
  readonly merge: boolean;
  /** Passes the digest covers, for a workload whose passes differ; one by default. */
  readonly checkCalls?: number | undefined;
}

/** A workload measured twice, merging and not, so the cost of the merge reads off the pair. */
function paired(stem: string, group: Group, description: string, workload: Workload): Array<Row> {
  return [
    { id: `${stem}-without-merge`, group, description: `${description}, without merging`, workload, merge: false },
    { id: `${stem}-with-merge`, group, description: `${description}, with merging`, workload, merge: true },
  ];
}

/** Each row's workload and merge flag, by id; the child entries build from this. */
export const ROWS: ReadonlyArray<Row> = [
  ...paired("simple", "flat", "A button's variants over a dozen selections", {
    kind: "flat",
    config: simple.config,
    calls: simple.calls,
  }),
  ...paired("complex", "flat", "Many variants with compound variants and booleans", {
    kind: "flat",
    config: complex.config,
    calls: complex.calls,
  }),
  ...paired("extreme", "flat", "A deliberately oversized variant matrix", {
    kind: "flat",
    config: extreme.config,
    calls: extreme.calls,
  }),
  ...paired("slots", "slots", "A card's slots, every slot rendered", {
    kind: "slots",
    config: slots.config,
    calls: slots.calls,
  }),
  ...paired("compound-slots", "slots", "Compound variants that target slots, every slot rendered", {
    kind: "slots",
    config: compoundSlots.config,
    calls: compoundSlots.calls,
  }),
  ...paired("extreme-slots", "slots", "An oversized variant matrix over many slots", {
    kind: "slots",
    config: extremeSlots.config,
    calls: extremeSlots.calls,
  }),
  {
    id: "wide-slots",
    group: "slots",
    description: "Many slots and compound-tested variants, every slot rendered",
    workload: { kind: "slots", config: wideSlots.config, calls: wideSlots.calls },
    merge: true,
  },
  ...paired("extends", "composition", "A configuration extending another resolver", {
    kind: "extends",
    base: extendsFixture.base,
    extension: extendsFixture.extension,
    calls: extendsFixture.calls,
  }),
  // The `simple` button through the factory, so the pair against `simple` prices the factory alone.
  ...paired("create-tv", "composition", "The simple button from the createTV factory", {
    kind: "create-tv",
    config: simple.config,
    calls: simple.calls,
  }),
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
    description: "The simple button from many call sites, each passing its own className, some conflicting",
    workload: { kind: "flat", config: simple.config, calls: override.calls },
    merge: true,
  },
  {
    id: "unique-class",
    group: "call-site",
    description: "The simple button from many call sites, each with a className no earlier call passed",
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
    id: "data-cells",
    group: "call-site",
    description: "Table cells keyed by row status and column, walking a long stream of distinct calls",
    workload: { kind: "stream", config: dataCells.config, calls: dataCells.calls, perPass: DATA_CELLS_PER_PASS },
    merge: true,
    // Every pass walks on through the stream, so the digest covers all of it once.
    checkCalls: Math.ceil(dataCells.calls.length / DATA_CELLS_PER_PASS),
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
