/** The surface every library offers the suite, and how a workload becomes the function to time. */
import type { Builder } from "@internal/bench/scenario";

/** A selection of variants, possibly with the caller's `className`. */
export type Props = Readonly<Record<string, unknown>>;

/** A flat resolver: one class string per call. */
export type FlatResolver = (props: Props) => string;

/** A slot resolver: per call, one function per slot. */
export type SlotsResolver = (props: Props) => Readonly<Record<string, (props?: Props) => string>>;

/**
 * One library as the scenarios drive it. A library that cannot express a workload leaves its method out, and every
 * scenario needing it reads `—` for that library.
 *
 * @remarks Each library's own generics are widened here, the suite's one typing escape hatch, so one fixture fits all.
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

/** A slot render: the selection, and the `className` each slot is called with. */
export interface SlotCall {
  readonly props: Props;
  readonly classes?: Readonly<Record<string, string>> | undefined;
}

/** What one scenario renders; one timed call renders one pass of it and returns every class string produced. */
export type Workload =
  | { readonly kind: "flat"; readonly config: object; readonly calls: ReadonlyArray<Props> }
  | { readonly kind: "slots"; readonly config: { readonly slots: object }; readonly calls: ReadonlyArray<SlotCall> }
  | {
      readonly kind: "extends";
      readonly base: object;
      readonly extension: object;
      readonly calls: ReadonlyArray<Props>;
    }
  | { readonly kind: "create-tv"; readonly config: object; readonly calls: ReadonlyArray<Props> }
  | { readonly kind: "cn"; readonly calls: ReadonlyArray<ReadonlyArray<unknown>> }
  | {
      readonly kind: "stream";
      readonly config: object;
      readonly calls: ReadonlyArray<Props>;
      /** Calls one pass takes from a cursor that walks the whole stream, so no pass repeats the last. */
      readonly perPass: number;
    }
  | {
      readonly kind: "unique-class";
      readonly config: object;
      readonly calls: ReadonlyArray<Props>;
      /** A `className` no earlier call passed. */
      readonly className: (serial: number) => string;
    };

function renderFlat(resolve: FlatResolver, calls: ReadonlyArray<Props>): () => Array<string> {
  return () => calls.map((props) => resolve({ ...props }));
}

/**
 * Returns the builder that times `workload` on `library`, or `undefined` when the library cannot express it.
 *
 * @remarks Every call gets a fresh props object, as a component does on every render.
 */
export function builderFor(
  library: VariantLibrary,
  workload: Workload,
  merge: boolean,
): Builder<Array<string>> | undefined {
  switch (workload.kind) {
    case "flat":
      return () => renderFlat(library.flat(workload.config, merge), workload.calls);
    case "extends": {
      const { extend } = library;
      return extend === undefined
        ? undefined
        : () => renderFlat(extend(workload.base, workload.extension, merge), workload.calls);
    }
    case "create-tv": {
      const { createTv } = library;
      return createTv === undefined ? undefined : () => renderFlat(createTv(merge)(workload.config), workload.calls);
    }
    case "cn":
      return () => () => workload.calls.map((call) => library.cn(...call));
    case "stream":
      return () => {
        const resolve = library.flat(workload.config, merge);
        const { calls, perPass } = workload;
        let cursor = 0;
        return () => {
          const out: Array<string> = [];
          for (let index = 0; index < perPass; index += 1) {
            out.push(resolve({ ...calls[cursor] }));
            cursor = cursor + 1 === calls.length ? 0 : cursor + 1;
          }
          return out;
        };
      };
    case "unique-class":
      return () => {
        const resolve = library.flat(workload.config, merge);
        let serial = 0;
        return () => workload.calls.map((props) => resolve({ ...props, className: workload.className(serial++) }));
      };
    case "slots": {
      const { slots } = library;
      if (slots === undefined) {
        return undefined;
      }
      const names = Object.keys(workload.config.slots);
      return () => {
        const resolve = slots(workload.config, merge);
        return () => {
          const out: Array<string> = [];
          for (const call of workload.calls) {
            const rendered = resolve({ ...call.props });
            for (const name of names) {
              const className = call.classes?.[name];
              const slot = rendered[name];
              out.push(`${name}: ${slot === undefined ? "" : className === undefined ? slot() : slot({ className })}`);
            }
          }
          return out;
        };
      };
    }
  }
}

/**
 * The digest every library must agree on: each class string's tokens, deduplicated and sorted, one string per line.
 *
 * @remarks Sorting keeps the digest to what a class list means; the order of non-conflicting classes is not part of
 * it, and every conflict was already resolved by the merge the row asked for.
 */
export function classDigest(output: ReadonlyArray<string>): string {
  return output
    .map((line) => {
      const [prefix, classes] = line.includes(": ") ? line.split(/: (.*)/s) : ["", line];
      const tokens = [...new Set((classes ?? "").split(/\s+/).filter((token) => token.length > 0))].sort();
      return `${prefix ?? ""}${prefix ? ": " : ""}${tokens.join(" ")}`;
    })
    .join("\n");
}
