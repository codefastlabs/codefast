/** `tailwind-variants` in the shape a sweep drives, so this package's answers can be held to its. */

import { createTV, tv } from "tailwind-variants";

import type { AnyConfig, SweepLibrary } from "#tests/integration/support/behaviour-sweep";
import type { TailwindVariantsOptions } from "#types/common";

/**
 * A configuration whose compound entries leave out a `class` that `className` replaces.
 *
 * @remarks Upstream applies both, the one way the corpus is meant to resolve differently here.
 */
const withoutReplacedClass = (config: AnyConfig): AnyConfig => {
  const compoundVariants = config.compoundVariants as ReadonlyArray<AnyConfig> | undefined;

  return compoundVariants === undefined
    ? config
    : {
        ...config,
        compoundVariants: compoundVariants.map(({ class: replaced, ...entry }) =>
          "className" in entry ? entry : { ...entry, class: replaced },
        ),
      };
};

const toSweepTv = (define: unknown): SweepLibrary["tv"] => {
  return (config, options) => (define as SweepLibrary["tv"])(withoutReplacedClass(config), options);
};

/**
 * Upstream behind this package's surface, where `createTV` returns an object instead of a bare `tv`.
 */
export const UPSTREAM: SweepLibrary = {
  createTV: (options) => ({ tv: toSweepTv((createTV as (shared: TailwindVariantsOptions) => unknown)(options)) }),
  tv: toSweepTv(tv),
};
