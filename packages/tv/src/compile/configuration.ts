/**
 * What a raw configuration is: how to ask about its shape, and how to collapse it and everything it
 * extends into the single configuration a plan is compiled from.
 */

import { cx } from "#class-names";
import { isSlotClassMap } from "#compile/class-values";
import type { ClassValue } from "#types/common";
import type { CompoundSlot, SlotSchema, SlotVariantConfig, VariantConfig, VariantSchema } from "#types/config";

type Configuration = VariantConfig<VariantSchema> | SlotVariantConfig<VariantSchema, SlotSchema>;

/** The one thing a resolver brings to a configuration that extends it. */
interface ExtendedResolver {
  readonly config: Configuration;
}

/** Several resolvers to extend, whose falsy entries count for nothing. */
type ExtendedResolverList = ReadonlyArray<ExtendedResolver | false | null | undefined>;

/**
 * Whether a configuration declares slots.
 *
 * @since 0.3.16-canary.0
 */
export const hasSlotsConfig = <Variants extends VariantSchema, Slots extends SlotSchema>(
  configuration: VariantConfig<Variants> | SlotVariantConfig<Variants, Slots>,
): configuration is SlotVariantConfig<Variants, Slots> => {
  return "slots" in configuration && configuration.slots !== undefined;
};

/**
 * Whether a configuration extends another resolver, or a list of them.
 *
 * @since 0.3.16-canary.0
 */
export const hasExtendConfig = (
  configuration: object,
): configuration is {
  readonly extend: ExtendedResolver | ExtendedResolverList;
} => {
  return "extend" in configuration && Boolean(configuration.extend);
};

/**
 * Merges two records key by key, the leading record's keys first, combining a key both declare.
 *
 * @remarks Built through `Object.fromEntries`, so a key a configuration names `__proto__` stays an own key.
 */
const mergeRecords = <Value>(
  leading: Readonly<Record<string, Value>>,
  trailing: Readonly<Record<string, Value>>,
  combine: (leadingValue: Value, trailingValue: Value) => Value,
): Record<string, Value> => {
  const entries: Array<[string, Value]> = [];

  for (const key of Object.keys(leading)) {
    const value = leading[key] as Value;

    entries.push([key, Object.hasOwn(trailing, key) ? combine(value, trailing[key] as Value) : value]);
  }

  for (const key of Object.keys(trailing)) {
    if (!Object.hasOwn(leading, key)) {
      entries.push([key, trailing[key] as Value]);
    }
  }

  return Object.fromEntries(entries);
};

/**
 * Two class values declared for one place, the leading one's classes first; two strings stay one string.
 */
const joinClassValues = (leadingValue: ClassValue, trailingValue: ClassValue): ClassValue => {
  if (leadingValue === undefined || trailingValue === undefined) {
    return leadingValue ?? trailingValue;
  }

  return typeof leadingValue === "string" && typeof trailingValue === "string"
    ? cx(leadingValue, trailingValue)
    : [leadingValue, trailingValue];
};

/** A slot configuration's value as a slot map, where anything that is not a map styles `base`. */
const toSlotClassMap = (value: ClassValue): Readonly<Record<string, ClassValue>> => {
  return isSlotClassMap(value) ? value : { base: value };
};

/**
 * Two class values of a slot configuration declared for one place, joined per slot, the leading one's classes first.
 */
const joinSlotClassValues = (leadingValue: ClassValue, trailingValue: ClassValue): ClassValue => {
  if (!isSlotClassMap(leadingValue) && !isSlotClassMap(trailingValue)) {
    return joinClassValues(leadingValue, trailingValue);
  }

  // The trailing value's slots lead, which is the order upstream lists an extension's slot map in.
  return mergeRecords(toSlotClassMap(trailingValue), toSlotClassMap(leadingValue), (trailing, leading) =>
    joinClassValues(leading, trailing),
  );
};

/** A parent's variants under its child's: the child's names and values lead, and a value both declare joins. */
const mergeVariantGroups = (
  parentVariants: VariantSchema | undefined,
  childVariants: VariantSchema | undefined,
  slotMode: boolean,
): VariantSchema => {
  if (parentVariants === undefined || Object.keys(parentVariants).length === 0) {
    return childVariants ?? {};
  }

  if (childVariants === undefined) {
    return parentVariants;
  }

  const joinValues = slotMode ? joinSlotClassValues : joinClassValues;

  return mergeRecords(childVariants, parentVariants, (childGroup, parentGroup) =>
    mergeRecords(childGroup, parentGroup, (child, parent) => joinValues(parent, child)),
  );
};

/** A configuration's slots, with `base` taken from the top-level `base` when the slots leave it out. */
const slotsWithBase = (configuration: Configuration): SlotSchema => {
  const slots = hasSlotsConfig(configuration) ? configuration.slots : undefined;

  return slots?.base === undefined ? { ...slots, base: configuration.base } : slots;
};

/**
 * The slots two configurations resolve to together, or `undefined` when neither declares any.
 *
 * @remarks A slot both declare joins, and the base of a configuration without slots counts as its `base` slot.
 */
const joinSlots = (leading: Configuration, trailing: Configuration): SlotSchema | undefined => {
  return hasSlotsConfig(leading) || hasSlotsConfig(trailing)
    ? mergeRecords(slotsWithBase(leading), slotsWithBase(trailing), joinClassValues)
    : undefined;
};

/**
 * The slots an extension resolves to, or `undefined` when neither side declares any.
 *
 * @remarks They join, except that a child's own `base` slot replaces the base of a parent without slots.
 */
const extendSlots = (parent: Configuration, child: Configuration): SlotSchema | undefined => {
  return !hasSlotsConfig(parent) && hasSlotsConfig(child) && child.slots?.base !== undefined
    ? child.slots
    : joinSlots(parent, child);
};

const compoundSlotsOf = (configuration: Configuration): ReadonlyArray<CompoundSlot<VariantSchema, SlotSchema>> => {
  return "compoundSlots" in configuration && Array.isArray(configuration.compoundSlots)
    ? (configuration.compoundSlots as ReadonlyArray<CompoundSlot<VariantSchema, SlotSchema>>)
    : [];
};

/**
 * Two configurations as one, given the slots they resolve to.
 *
 * @remarks The base, each variant value and the compound lists join, the leading one's classes first; the trailing
 * one's defaults win, and its variant names lead.
 */
const joinConfigurations = (
  leading: Configuration,
  trailing: Configuration,
  slots: SlotSchema | undefined,
): Configuration => {
  const base = leading.base ? cx(leading.base, trailing.base) : trailing.base;
  const compoundVariants = [...(leading.compoundVariants ?? []), ...(trailing.compoundVariants ?? [])];
  const defaultVariants = { ...leading.defaultVariants, ...trailing.defaultVariants };
  const variants = mergeVariantGroups(leading.variants, trailing.variants, slots !== undefined);

  if (slots === undefined) {
    return { base, compoundVariants, defaultVariants, variants };
  }

  return {
    base,
    compoundSlots: [...compoundSlotsOf(leading), ...compoundSlotsOf(trailing)],
    compoundVariants,
    defaultVariants,
    slots,
    variants,
  };
};

/** The one configuration a list of resolvers stands for: theirs joined in order, or an empty one for none. */
const joinParents = (parents: ExtendedResolverList): Configuration => {
  let joined: Configuration | undefined;

  for (const parent of parents) {
    if (parent) {
      const { config } = parent;

      joined = joined === undefined ? config : joinConfigurations(joined, config, joinSlots(joined, config));
    }
  }

  return joined ?? {};
};

/**
 * Collapses a configuration and everything it extends into one configuration.
 *
 * @remarks What it extends was collapsed when its own resolver was created, so a chain of any depth takes one join.
 *
 * @since 0.3.16-canary.0
 */
export const mergeVariantConfigs = (
  extended: ExtendedResolver | ExtendedResolverList,
  configuration: Configuration,
): Configuration => {
  const parent = "config" in extended ? extended.config : joinParents(extended);

  return joinConfigurations(parent, configuration, extendSlots(parent, configuration));
};
