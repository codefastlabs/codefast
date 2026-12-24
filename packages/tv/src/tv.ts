/** The package's public entry point: `tv`, which wraps a configuration in a resolver, and `createTV`. */

import { twMerge } from "cn";

import { cn, createMergingCn, cx } from "#class-names";
import { pickClassProp } from "#compile/class-values";
import { hasExtendConfig, hasSlotsConfig, mergeVariantConfigs } from "#compile/configuration";
import type { VariantPlan } from "#compile/plan";
import { compileVariantPlan } from "#compile/plan";
import { compileSelectionEncoder, UNENCODABLE } from "#compile/selection";
import type { ResolutionCache } from "#resolve/cache";
import { createResolutionCache } from "#resolve/cache";
import { createColdSlotResolvers, resolveColdVariantClasses } from "#resolve/cold";
import { resolveVariantClasses } from "#resolve/flat";
import type { ClassDoorkeeper, FlatSelection } from "#resolve/flat-selection";
import { createClassDoorkeeper, createFlatSelection, resolveFlatSelectionWithClass } from "#resolve/flat-selection";
import { createSlotResolvers } from "#resolve/slots";
import type { AbsentKeys, ClassMerger, ClassValue, TailwindVariantsOptions } from "#types/common";
import type {
  ExtensionVariantConfig,
  MergedSlotSchema,
  MergedVariantSchema,
  SlotSchema,
  SlotVariantConfig,
  VariantConfig,
  VariantSchema,
} from "#types/config";
import type {
  Extendable,
  ExtendedSlots,
  ExtendedVariants,
  FlatVariantResolver,
  SlotClassResolver,
  SlotVariantResolver,
  VariantResolver,
  VariantSelection,
} from "#types/resolver";

/** Shared stand-in for a call that passed no props, so the common case allocates nothing. */
const EMPTY_PROPS: Record<string, unknown> = {};

/** Shared answer for a configuration without variants, so defining one allocates no array. */
const NO_VARIANT_KEYS: ReadonlyArray<string> = [];

/** One resolver's selection encoder paired with the store it fills. */
interface ResolverMemo<Value> {
  readonly cache: ResolutionCache<Value>;
  readonly keyOf: (variantProps: Record<string, unknown>) => number | string;
}

/** Everything a resolver settles when it compiles: the plan, and the store for the lane it runs. */
interface CompiledResolver {
  /** Admits a caller's class string to a selection's pairs from its second sighting. */
  readonly flatDoorkeeper: ClassDoorkeeper | null;
  readonly flatMemo: ResolverMemo<FlatSelection | string> | null;
  readonly plan: VariantPlan;
  readonly slotMemo: ResolverMemo<Record<string, SlotClassResolver<VariantSchema>>> | null;
}

/** The caller classes a flat-lane entry remembers, which the store charges against its limit like entries. */
const countRememberedPairs = (entry: FlatSelection | string): number => {
  return typeof entry === "object" && entry.pairs !== null ? entry.pairs.size : 0;
};

/** The merge a `twMerge` option selects: `cn`'s by default, none for `false`, or the caller's own. */
const toClassMerger = (option: TailwindVariantsOptions["twMerge"]): ClassMerger | null => {
  if (option === false) {
    return null;
  }

  return option === undefined || option === true ? twMerge : option;
};

const compileResolver = (
  configuration: VariantConfig<VariantSchema> | SlotVariantConfig<VariantSchema, SlotSchema>,
  mergeClasses: ClassMerger | null,
  shouldCacheResolutions: boolean,
): CompiledResolver => {
  const plan = compileVariantPlan(configuration, mergeClasses);
  const encoder = shouldCacheResolutions ? compileSelectionEncoder(plan) : null;

  if (encoder === null) {
    return { flatDoorkeeper: null, flatMemo: null, plan, slotMemo: null };
  }

  return plan.slots === null
    ? {
        flatDoorkeeper: createClassDoorkeeper(),
        flatMemo: { cache: createResolutionCache(countRememberedPairs), keyOf: encoder.keyOf },
        plan,
        slotMemo: null,
      }
    : {
        flatDoorkeeper: null,
        flatMemo: null,
        plan,
        slotMemo: { cache: createResolutionCache(), keyOf: encoder.keyOf },
      };
};

/**
 * The caller's own classes as a key fragment, or `null` for a clsx-shaped value no key can carry.
 *
 * @remarks Tested before the selection is encoded: a call the cache can never answer should not pay
 * to find that out.
 */
const toCustomClassKey = (customClasses: ClassValue): string | null => {
  // Every falsy value contributes nothing, so they all share the selection's own key.
  if (!customClasses) {
    return "";
  }

  return typeof customClasses === "string" ? customClasses : null;
};

/**
 * Creates a class resolver for a component without slots.
 *
 * @since 0.3.16-canary.0
 */
export function tv<Variants extends VariantSchema = Record<never, never>>(
  config: VariantConfig<Variants> & AbsentKeys<"compoundSlots" | "extend" | "slots">,
  options?: TailwindVariantsOptions,
): VariantResolver<Variants>;

/**
 * Creates a class resolver for a component whose classes are split across named slots.
 *
 * @since 0.3.16-canary.0
 */
export function tv<
  Variants extends VariantSchema = Record<never, never>,
  Slots extends SlotSchema = Record<never, never>,
>(
  config: SlotVariantConfig<Variants, Slots> & AbsentKeys<"extend">,
  options?: TailwindVariantsOptions,
): VariantResolver<Variants, Slots>;

/**
 * Creates a class resolver that extends another resolver's configuration, or that of several.
 *
 * @since 0.3.16-canary.0
 */
export function tv<
  Extended extends Extendable,
  // Defaulted because an omitted `variants` or `slots` leaves its parameter no inference candidate, and the
  // constraint it would fall back to is a string index that widens every merged key.
  ExtensionVariants extends VariantSchema = Record<never, never>,
  ExtensionSlots extends SlotSchema = Record<never, never>,
>(
  config: ExtensionVariantConfig<
    ExtendedVariants<Extended>,
    ExtensionVariants,
    ExtendedSlots<Extended>,
    ExtensionSlots,
    Extended
  >,
  options?: TailwindVariantsOptions,
): VariantResolver<
  MergedVariantSchema<ExtendedVariants<Extended>, ExtensionVariants>,
  MergedSlotSchema<ExtendedSlots<Extended>, ExtensionSlots>
>;

/**
 * Wraps a configuration in a resolver that reads it directly for its first calls, then compiles it into a plan.
 *
 * @remarks The first calls resolve straight from the configuration — two without slots, one with them — so
 * a component rendered no more often never pays for a plan; the next call compiles, and every call after runs it.
 *
 * @since 0.3.16-canary.0
 */
export function tv<Variants extends VariantSchema, Slots extends SlotSchema>(
  configuration:
    | VariantConfig<Variants>
    | SlotVariantConfig<Variants, Slots>
    | ExtensionVariantConfig<VariantSchema, Variants, SlotSchema, Slots>,
  options: TailwindVariantsOptions = {},
): FlatVariantResolver<Variants> | SlotVariantResolver<Variants, Slots> {
  const { cacheResolutions: shouldCacheResolutions = true } = options;
  const mergeClasses = toClassMerger(options.twMerge);

  const mergedConfiguration: VariantConfig<VariantSchema> | SlotVariantConfig<VariantSchema, SlotSchema> =
    hasExtendConfig(configuration)
      ? mergeVariantConfigs(
          configuration.extend,
          configuration as VariantConfig<VariantSchema> | SlotVariantConfig<VariantSchema, SlotSchema>,
        )
      : (configuration as VariantConfig<VariantSchema> | SlotVariantConfig<VariantSchema, SlotSchema>);

  if (mergedConfiguration.compoundVariants && !Array.isArray(mergedConfiguration.compoundVariants)) {
    throw new Error("compoundVariants must be an array");
  }

  const slotConfiguration = hasSlotsConfig(mergedConfiguration) ? mergedConfiguration : null;

  // Compiled on the third call without slots and the second with them, so a component rendered once or twice pays
  // for no plan it would not use; a cold slot call costs more than a compile.
  let compiled: CompiledResolver | null = null;
  let coldCallsLeft = slotConfiguration === null ? 2 : 1;

  // Typed as what the engine builds; the public, per-config result type is applied once, below.
  const variantResolverFunction = (
    variantProps?: VariantSelection<Variants>,
  ): string | Record<string, SlotClassResolver<VariantSchema>> => {
    const props = variantProps ?? EMPTY_PROPS;

    if (compiled === null) {
      if (coldCallsLeft > 0) {
        coldCallsLeft--;

        return slotConfiguration === null
          ? resolveColdVariantClasses(mergedConfiguration, mergeClasses, props)
          : createColdSlotResolvers(slotConfiguration, mergeClasses, props);
      }

      compiled = compileResolver(mergedConfiguration, mergeClasses, shouldCacheResolutions);
    }

    const plan = compiled.plan;
    const slots = plan.slots;

    if (slots !== null) {
      const memo = compiled.slotMemo;

      if (memo !== null) {
        const selectionKey = memo.keyOf(props);

        if (selectionKey !== UNENCODABLE) {
          const hit = memo.cache.get(selectionKey);

          if (hit !== undefined) {
            return hit;
          }

          const resolvers = createSlotResolvers(plan, slots, props);

          memo.cache.set(selectionKey, resolvers);

          return resolvers;
        }
      }

      return createSlotResolvers(plan, slots, props);
    }

    const customClasses = pickClassProp(props);
    const memo = compiled.flatMemo;
    const customClassKey = memo === null ? null : toCustomClassKey(customClasses);

    if (memo !== null && customClassKey !== null) {
      const selectionKey = memo.keyOf(props);

      if (selectionKey !== UNENCODABLE) {
        // Keyed by the selection alone: its answer is stored as is, and becomes a record of the caller
        // classes it meets only once one arrives, so a hit builds no key and most selections hold a string.
        const hit = memo.cache.get(selectionKey);

        if (customClassKey === "") {
          if (hit === undefined) {
            const resolved = resolveVariantClasses(plan, props, undefined);

            memo.cache.set(selectionKey, resolved);

            return resolved;
          }

          return typeof hit === "string" ? hit : hit.merged;
        }

        let selection: FlatSelection;

        if (typeof hit === "object") {
          selection = hit;
        } else {
          selection = createFlatSelection(plan, props, hit);
          memo.cache.set(selectionKey, selection);
        }

        return resolveFlatSelectionWithClass(
          plan,
          memo.cache,
          compiled.flatDoorkeeper as ClassDoorkeeper,
          selection,
          customClassKey,
        );
      }
    }

    return resolveVariantClasses(plan, props, customClasses);
  };

  const configuredVariantResolver = variantResolverFunction as VariantResolver<Variants, Slots>;
  const metadata = configuredVariantResolver as { config: unknown; variantKeys: unknown };

  // Plain stores: defining a property with attributes costs more than the rest of this call.
  metadata.config = mergedConfiguration;
  metadata.variantKeys =
    mergedConfiguration.variants === undefined ? NO_VARIANT_KEYS : Object.keys(mergedConfiguration.variants);

  return configuredVariantResolver;
}

/**
 * The type of `tv`, which `createTV` returns bound to shared options.
 *
 * @since 0.3.16-canary.0
 */
export type TailwindVariantsFactory = typeof tv;

/**
 * A `tv` and a `cn` that share one set of options.
 *
 * @since 0.3.16-canary.0
 */
export interface TailwindVariantsApi {
  /** Joins class values, resolving Tailwind conflicts as the shared `twMerge` option says. */
  readonly cn: (...classes: Array<ClassValue>) => string;
  /** Creates a class resolver whose options fall back, one by one, to the shared ones. */
  readonly tv: TailwindVariantsFactory;
}

/**
 * Creates a `tv` and a `cn` that share one set of options, so components need not repeat them.
 *
 * @since 0.3.16-canary.0
 */
export function createTV(sharedOptions: TailwindVariantsOptions = {}): TailwindVariantsApi {
  const mergeClasses = toClassMerger(sharedOptions.twMerge);

  // Forwards any configuration untouched, so it takes `tv`'s overloads rather than restating them.
  const tvWithOptions = (configuration: Parameters<TailwindVariantsFactory>[0], options?: TailwindVariantsOptions) =>
    tv(configuration, {
      cacheResolutions: options?.cacheResolutions ?? sharedOptions.cacheResolutions,
      twMerge: options?.twMerge ?? sharedOptions.twMerge,
    });

  return {
    // The default engine's own `cn` already caches whole calls, so only a supplied merge needs our memo.
    cn: mergeClasses === null ? cx : mergeClasses === twMerge ? cn : createMergingCn(mergeClasses),
    tv: tvWithOptions as TailwindVariantsFactory,
  };
}
