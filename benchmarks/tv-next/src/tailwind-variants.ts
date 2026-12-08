/** Upstream `tailwind-variants`' child entry; the only module its process loads a library from. */
import { cn, createTV, tv } from "tailwind-variants";

import type { FlatResolver, SlotsResolver } from "#library";
import { runLibrary } from "#run-library";

type Tv = (config: object, options?: object) => unknown;
const widened = tv as Tv;

await runLibrary({
  cn: cn as (...classes: ReadonlyArray<unknown>) => string,
  flat: (config, merge) => widened(config, { twMerge: merge }) as FlatResolver,
  slots: (config, merge) => widened(config, { twMerge: merge }) as SlotsResolver,
  extend: (base, extension, merge) =>
    widened({ ...extension, extend: widened(base, { twMerge: merge }) }, { twMerge: merge }) as FlatResolver,
  createTv: (merge) => (config) => (createTV({ twMerge: merge }) as Tv)(config) as FlatResolver,
});
