/** The surface every library offers the suite, and the adapter for a `tailwind-variants`-shaped API. */

/** A selection of variants, possibly with the caller's `className`. */
export type Props = Readonly<Record<string, unknown>>;

/** A flat resolver: one class string per call. */
export type FlatResolver = (props: Props) => string;

/** A slot resolver: per call, one function per slot. */
type SlotsResolver = (props: Props) => Readonly<Record<string, (props?: Props) => string>>;

/**
 * One library as the scenarios drive it. A library that cannot express a workload leaves its method out, and every
 * scenario needing it reads `—` for that library.
 */
export interface VariantLibrary {
  /** Joins class values and resolves Tailwind conflicts between them. */
  readonly cn: (...classes: ReadonlyArray<unknown>) => string;
  readonly flat: (config: object, merge: boolean) => FlatResolver;
  readonly slots?: ((config: object, merge: boolean) => SlotsResolver) | undefined;
  /** A resolver for `extension` that extends a resolver for `base`. */
  readonly extend?: ((base: object, extension: object, merge: boolean) => FlatResolver) | undefined;
  /** A resolver from the library's factory, the factory call outside the timed loop. */
  readonly createTv?: ((merge: boolean) => (config: object) => FlatResolver) | undefined;
}

/** A `tv()` as the suite calls it: any configuration, the merge option, and a resolver of either shape back. */
type TvFunction = (config: object, options?: { readonly twMerge: boolean }) => unknown;

/**
 * The parts of a `tailwind-variants`-shaped API the suite drives.
 *
 * @remarks A library's own generics are widened to these shapes at its entry wherever they do not already fit, so one
 * fixture fits every library.
 */
export interface TvApi {
  readonly tv: TvFunction;
  readonly cn: (...classes: ReadonlyArray<unknown>) => string;
  /** The `tv()` the library's factory returns for the merge option. */
  readonly createTv: (options: { readonly twMerge: boolean }) => TvFunction;
}

/** A {@link VariantLibrary} over a `tailwind-variants`-shaped API: `@codefast/tv` and upstream alike. */
export function tvLibrary({ tv, cn, createTv }: TvApi): VariantLibrary {
  const resolver = <Resolver>(config: object, merge: boolean): Resolver => tv(config, { twMerge: merge }) as Resolver;
  return {
    cn,
    flat: (config, merge) => resolver<FlatResolver>(config, merge),
    slots: (config, merge) => resolver<SlotsResolver>(config, merge),
    extend: (base, extension, merge) =>
      resolver<FlatResolver>({ ...extension, extend: tv(base, { twMerge: merge }) }, merge),
    createTv: (merge) => (config) => createTv({ twMerge: merge })(config) as FlatResolver,
  };
}
