/** `@codefast/tv`'s child entry, the subject; the only module its process loads a library from. */
import { cn, createTV, tv } from "@codefast/tv";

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
  createTv: (merge) => (config) => (createTV({ twMerge: merge }).tv as Tv)(config) as FlatResolver,
});
