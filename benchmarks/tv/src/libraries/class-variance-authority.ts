/**
 * `class-variance-authority`'s child entry. It has no slots, no extends and no factory, so it runs only the flat rows;
 * where a row merges it calls `tailwind-merge` after `cva()`, the usual production pairing.
 */
import { cva, cx } from "class-variance-authority";
import { twMerge } from "tailwind-merge";

import type { FlatResolver, Props } from "#library";
import { runLibrary } from "#run-library";

type Cva = (base: unknown, config: object) => (props?: Props) => string;
const widened = cva as Cva;

interface FlatConfig {
  readonly base?: unknown;
  readonly variants?: object;
  readonly defaultVariants?: object;
  readonly compoundVariants?: object;
}

await runLibrary({
  cn: (...classes) => twMerge(cx(...(classes as Parameters<typeof cx>))),
  flat: (config: FlatConfig, merge) => {
    const { base, ...rest } = config;
    const resolve = widened(base, rest);
    const resolver: FlatResolver = merge ? (props) => twMerge(resolve(props)) : resolve;
    return resolver;
  },
});
