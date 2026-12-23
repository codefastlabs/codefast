/**
 * What a raw configuration is: how to ask about its shape, and how to collapse an `extend` chain
 * into the single configuration a plan is compiled from.
 */

import { cx } from "#class-names";
import { isSlotClassMap } from "#compile/class-values";
import type { ClassValue } from "#types/common";
import type {
  CompoundSlot,
  ExtensionVariantConfig,
  SlotSchema,
  SlotVariantConfig,
  VariantConfig,
  VariantSchema,
} from "#types/config";
import type { VariantResolver } from "#types/resolver";

type Configuration = VariantConfig<VariantSchema> | SlotVariantConfig<VariantSchema, SlotSchema>;

type ExtensionConfiguration =
  | Configuration
  | ExtensionVariantConfig<VariantSchema, VariantSchema, SlotSchema, SlotSchema>;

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
 * Whether a configuration extends another resolver's configuration.
 *
 * @since 0.3.16-canary.0
 */
export const hasExtendConfig = <Variants extends VariantSchema, Slots extends SlotSchema>(
  configuration:
    | VariantConfig<Variants>
    | SlotVariantConfig<Variants, Slots>
    | ExtensionVariantConfig<VariantSchema, Variants, SlotSchema, Slots>,
): configuration is ExtensionVariantConfig<VariantSchema, Variants, SlotSchema, Slots> & {
  readonly extend: VariantResolver<VariantSchema>;
} => {
  return "extend" in configuration && configuration.extend !== undefined;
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

/** A slot configuration's slots, with `base` taken from the top-level `base` when the slots leave it out. */
const withBaseSlot = (configuration: SlotVariantConfig<VariantSchema, SlotSchema>): SlotSchema => {
  const slots = configuration.slots ?? {};

  return slots.base === undefined ? { ...slots, base: configuration.base } : slots;
};

/**
 * The slots an extension resolves to, or `undefined` when neither side declares any.
 *
 * @remarks A slot both declare joins with the parent's classes first, and a flat parent's base counts as its
 * `base` slot unless the child declares that slot itself.
 */
const mergeSlots = (
  parent: Configuration,
  child: ExtensionConfiguration,
  childSlots: SlotSchema | undefined,
): SlotSchema | undefined => {
  if (!hasSlotsConfig(parent)) {
    if (childSlots === undefined) {
      return undefined;
    }

    return childSlots.base === undefined
      ? { ...childSlots, base: parent.base ? cx(parent.base, child.base) : child.base }
      : childSlots;
  }

  const ownSlots =
    childSlots === undefined
      ? { base: child.base }
      : childSlots.base === undefined
        ? { ...childSlots, base: child.base }
        : childSlots;

  return mergeRecords(withBaseSlot(parent), ownSlots, joinClassValues);
};

const compoundSlotsOf = (
  configuration: ExtensionConfiguration,
): ReadonlyArray<CompoundSlot<VariantSchema, SlotSchema>> => {
  return "compoundSlots" in configuration && Array.isArray(configuration.compoundSlots)
    ? (configuration.compoundSlots as ReadonlyArray<CompoundSlot<VariantSchema, SlotSchema>>)
    : [];
};

/**
 * Collapses a configuration and the one it extends into one configuration, resolving a chain of any depth.
 *
 * @remarks The base, each variant value, each slot and the compound lists join, the parent's classes first;
 * defaults merge with the child's winning, and the child's variant names lead.
 *
 * @since 0.3.16-canary.0
 */
export const mergeVariantConfigs = (
  parentConfiguration: Configuration,
  childConfiguration: ExtensionConfiguration,
): Configuration => {
  const parent = hasExtendConfig(parentConfiguration)
    ? mergeVariantConfigs(parentConfiguration.extend.config, parentConfiguration)
    : parentConfiguration;
  const childSlots = "slots" in childConfiguration ? childConfiguration.slots : undefined;
  const slots = mergeSlots(parent, childConfiguration, childSlots);
  const base = parent.base ? cx(parent.base, childConfiguration.base) : childConfiguration.base;
  const compoundVariants = [...(parent.compoundVariants ?? []), ...(childConfiguration.compoundVariants ?? [])];
  const defaultVariants = { ...parent.defaultVariants, ...childConfiguration.defaultVariants };
  const variants = mergeVariantGroups(parent.variants, childConfiguration.variants, slots !== undefined);

  if (slots === undefined) {
    return { base, compoundVariants, defaultVariants, variants };
  }

  return {
    base,
    compoundSlots: [...compoundSlotsOf(parent), ...compoundSlotsOf(childConfiguration)],
    compoundVariants,
    defaultVariants,
    slots,
    variants,
  };
};
