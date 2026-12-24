/** Compound variants and compound slots reduced to flat condition lists, and the tests a call's values face. */

import { pickClassProp, toClassText, toPlanClasses } from "#compile/class-values";
import type { PlanClasses } from "#compile/class-values";
import type { CompoundSlot, CompoundVariant, SlotCompoundVariant, VariantSchema } from "#types/config";

/**
 * One `variant: value` test from a compound definition, every value already reduced to the key it is compared by.
 *
 * @since 0.6.0
 */
export interface CompoundCondition {
  /** The key to equal, or the list of keys any of which satisfies the condition. */
  readonly expected: unknown;
  /** The configured default's key, which an omitted value takes. */
  readonly fallback: unknown;
  readonly isList: boolean;
  readonly name: string;
}

/**
 * The key a compound condition compares a value by, whichever side of the comparison it is on.
 *
 * @remarks Every spelling a variant group reads alike has one key, and an absent value reads as `"false"`. A value
 * no group key spells, an object or a `bigint`, is its own key, so it equals only itself.
 *
 * @since 0.13.0
 */
export const toConditionKey = (value: unknown): unknown => {
  if (typeof value === "string") {
    return value === "" ? "false" : value;
  }

  if (value === undefined || value === null || value === false) {
    return "false";
  }

  if (value === true) {
    return "true";
  }

  if (typeof value === "number") {
    return Number.isNaN(value) ? "false" : String(value);
  }

  return value;
};

/**
 * Whether a value a call resolved satisfies one configured compound value, a list meaning any of its values.
 *
 * @since 0.11.0
 */
export const matchesCompoundValue = (expected: unknown, actual: unknown): boolean => {
  const key = toConditionKey(actual);

  return Array.isArray(expected)
    ? expected.some((value) => toConditionKey(value) === key)
    : toConditionKey(expected) === key;
};

/**
 * The keys a condition tells apart, so a selection key can keep them apart too.
 *
 * @since 0.11.0
 */
export const listComparedKeys = (condition: CompoundCondition): ReadonlyArray<unknown> => {
  return condition.isList ? (condition.expected as ReadonlyArray<unknown>) : [condition.expected];
};

/**
 * A compound variant reduced to the conditions to test and the classes to apply.
 *
 * @since 0.6.0
 */
export interface CompoundPlanEntry {
  readonly classes: PlanClasses;
  readonly conditions: ReadonlyArray<CompoundCondition>;
}

/**
 * A compound slot reduced to its conditions, its classes, and the slot positions they land on.
 *
 * @since 0.6.0
 */
export interface CompoundSlotPlanEntry {
  readonly classes: string;
  readonly conditions: ReadonlyArray<CompoundCondition>;
  readonly slotIndexes: ReadonlyArray<number>;
}

const EMPTY_COMPOUNDS: ReadonlyArray<CompoundPlanEntry> = [];
const EMPTY_COMPOUND_SLOTS: ReadonlyArray<CompoundSlotPlanEntry> = [];

const compileCondition = (name: string, expected: unknown, fallback: unknown): CompoundCondition => {
  const isList = Array.isArray(expected);

  return {
    expected: isList ? expected.map(toConditionKey) : toConditionKey(expected),
    fallback: toConditionKey(fallback),
    isList,
    name,
  };
};

const compileConditions = (
  definition: Record<string, unknown>,
  defaultVariantProps: Record<string, unknown>,
  skipSlots: boolean,
): ReadonlyArray<CompoundCondition> => {
  const conditions: Array<CompoundCondition> = [];

  for (const name of Object.keys(definition)) {
    if (name === "class" || name === "className" || (skipSlots && name === "slots")) {
      continue;
    }

    conditions.push(compileCondition(name, definition[name], defaultVariantProps[name]));
  }

  return conditions;
};

/**
 * Compiles compound variants into condition lists.
 *
 * @remarks A `null` `slotIndexByName` says the configuration has no slots.
 *
 * @since 0.6.0
 */
export const compileCompoundVariants = <Variants extends VariantSchema>(
  compoundVariants: ReadonlyArray<CompoundVariant<Variants> | SlotCompoundVariant<Variants, never>> | undefined,
  defaultVariantProps: Record<string, unknown>,
  slotIndexByName: Record<string, number> | null,
): ReadonlyArray<CompoundPlanEntry> => {
  if (compoundVariants === undefined || compoundVariants.length === 0) {
    return EMPTY_COMPOUNDS;
  }

  const entries: Array<CompoundPlanEntry> = [];

  for (const compoundVariant of compoundVariants) {
    entries.push({
      classes: toPlanClasses(pickClassProp(compoundVariant), slotIndexByName),
      conditions: compileConditions(compoundVariant, defaultVariantProps, false),
    });
  }

  return entries;
};

/**
 * Compiles compound slots into condition lists paired with the slots they target.
 *
 * @since 0.6.0
 */
export const compileCompoundSlots = <Variants extends VariantSchema>(
  compoundSlots: ReadonlyArray<CompoundSlot<Variants, never>> | undefined,
  defaultVariantProps: Record<string, unknown>,
  slotIndexByName: Record<string, number>,
): ReadonlyArray<CompoundSlotPlanEntry> => {
  if (compoundSlots === undefined || compoundSlots.length === 0) {
    return EMPTY_COMPOUND_SLOTS;
  }

  const entries: Array<CompoundSlotPlanEntry> = [];

  for (const compoundSlot of compoundSlots) {
    const classes = toClassText(pickClassProp(compoundSlot));
    const slotIndexes: Array<number> = [];

    // A slot is listed once per mention, so a repeated one takes the classes twice; empty classes target nothing.
    for (const slotKey of classes === "" ? [] : (compoundSlot.slots as ReadonlyArray<string>)) {
      const slotIndex = slotIndexByName[slotKey];

      if (slotIndex !== undefined) {
        slotIndexes.push(slotIndex);
      }
    }

    entries.push({
      classes,
      conditions: compileConditions(compoundSlot, defaultVariantProps, true),
      slotIndexes,
    });
  }

  return entries;
};

/**
 * Whether every condition holds, reading slot props first, then variant props, then the default.
 *
 * @remarks `slotProps` is `null` when the slot was called without props of its own.
 *
 * @since 0.6.0
 */
export const matchesCompoundConditions = (
  conditions: ReadonlyArray<CompoundCondition>,
  variantProps: Record<string, unknown>,
  slotProps: Record<string, unknown> | null,
): boolean => {
  for (const condition of conditions) {
    let value = slotProps === null ? undefined : slotProps[condition.name];

    if (value === undefined) {
      value = variantProps[condition.name];
    }

    const key = value === undefined ? condition.fallback : toConditionKey(value);

    if (condition.isList ? !(condition.expected as ReadonlyArray<unknown>).includes(key) : key !== condition.expected) {
      return false;
    }
  }

  return true;
};
