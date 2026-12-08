/** Every row of the suite, declared once: what it renders, whether it merges, and the digest all sides must match. */
import { defineScenarios } from "@internal/bench/scenario";

import { cnTestCalls } from "#data-cn";
import { complexTestProps, complexVariants } from "#data-complex";
import { compoundSlotsTestProps, compoundSlotsVariants } from "#data-compound-slots";
import { buttonVariants as createTvVariants, simpleTestProps as createTvTestProps } from "#data-create-tv";
import { DATA_CELLS_PER_ITERATION, dataCellTestCalls, dataCellVariants } from "#data-data-cells";
import { extendsBaseVariants, extendsExtensionVariants, extendsTestProps } from "#data-extends";
import { extremeSlotsTestProps, extremeSlotsVariants, extremeTestProps, extremeVariants } from "#data-extreme";
import { overrideTestProps } from "#data-override";
import { buttonVariants, simpleTestProps } from "#data-simple";
import { slotClassTestCalls } from "#data-slot-class";
import { slotsTestProps, slotsVariants } from "#data-slots";
import { wideSlotsTestProps, wideSlotsVariants } from "#data-wide-slots";
import type { Props, SlotCall, Workload } from "#library";
import { classDigest } from "#library";

/** Calls of the timed pass per sample; one pass is a dozen or so renders. */
const BATCH = 100;

interface Row {
  readonly id: string;
  readonly group: string;
  readonly description: string;
  readonly workload: Workload;
  readonly merge: boolean;
  /** Passes the digest covers, for a workload whose passes differ; one by default. */
  readonly checkCalls?: number | undefined;
}

const asSlotCalls = (calls: ReadonlyArray<Props>): ReadonlyArray<SlotCall> => calls.map((props) => ({ props }));

/** A workload measured twice, merging and not, so the cost of the merge reads off the pair. */
function paired(group: string, description: string, workload: Workload): Array<Row> {
  return [
    { id: `${group}-without-merge`, group, description: `${description}, without merging`, workload, merge: false },
    { id: `${group}-with-merge`, group, description: `${description}, with merging`, workload, merge: true },
  ];
}

/** Each row's workload and merge flag, by id; the child entries build from this. */
export const ROWS: ReadonlyArray<Row> = [
  ...paired("simple", "A button's variants over a dozen selections", {
    kind: "flat",
    config: buttonVariants,
    calls: simpleTestProps,
  }),
  ...paired("complex", "Many variants with compound variants and booleans", {
    kind: "flat",
    config: complexVariants,
    calls: complexTestProps,
  }),
  ...paired("slots", "A card's slots, every slot rendered", {
    kind: "slots",
    config: slotsVariants,
    calls: asSlotCalls(slotsTestProps),
  }),
  ...paired("compound-slots", "Compound variants that target slots, every slot rendered", {
    kind: "slots",
    config: compoundSlotsVariants,
    calls: asSlotCalls(compoundSlotsTestProps),
  }),
  ...paired("extends", "A configuration extending another resolver", {
    kind: "extends",
    base: extendsBaseVariants,
    extension: extendsExtensionVariants,
    calls: extendsTestProps,
  }),
  ...paired("create-tv", "A resolver from the createTV factory", {
    kind: "create-tv",
    config: createTvVariants,
    calls: createTvTestProps,
  }),
  ...paired("extreme", "A deliberately oversized variant matrix", {
    kind: "flat",
    config: extremeVariants,
    calls: extremeTestProps,
  }),
  ...paired("extreme-slots", "An oversized variant matrix over many slots", {
    kind: "slots",
    config: extremeSlotsVariants,
    calls: asSlotCalls(extremeSlotsTestProps),
  }),
  {
    id: "cn",
    group: "render",
    description: "cn() over a static class list with the caller's usually absent className",
    workload: { kind: "cn", calls: cnTestCalls },
    merge: true,
  },
  {
    id: "override",
    group: "render",
    description: "One button from many call sites, each passing its own className, some conflicting",
    workload: { kind: "flat", config: buttonVariants, calls: overrideTestProps },
    merge: true,
  },
  {
    id: "slot-class",
    group: "render",
    description: "Card slots each called with the className their sub-component was given",
    workload: { kind: "slots", config: slotsVariants, calls: slotClassTestCalls },
    merge: true,
  },
  {
    id: "data-cells",
    group: "render",
    description: "Table cells keyed by row status and column, walking a long stream of distinct calls",
    workload: {
      kind: "stream",
      config: dataCellVariants,
      calls: dataCellTestCalls.map((call) => ({ ...call.props, className: call.className })),
      perPass: DATA_CELLS_PER_ITERATION,
    },
    merge: true,
    // Every pass walks on through the stream, so the digest covers all of it once.
    checkCalls: Math.ceil(dataCellTestCalls.length / DATA_CELLS_PER_ITERATION),
  },
  {
    id: "wide-slots",
    group: "render",
    description: "Many slots and compound-tested variants, every slot rendered",
    workload: { kind: "slots", config: wideSlotsVariants, calls: asSlotCalls(wideSlotsTestProps) },
    merge: true,
  },
  {
    id: "unique-class",
    group: "render",
    description: "One button from many call sites, each with a className no earlier call passed",
    workload: {
      kind: "unique-class",
      config: buttonVariants,
      calls: overrideTestProps,
      className: (serial) => `w-[${String(serial)}px] gap-[${String(serial % 97)}px]`,
    },
    merge: true,
    // Each pass passes new classNames; a few passes show every library resolves them the same.
    checkCalls: 8,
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
