/** What a scenario renders, and how a workload becomes the function each library times. */
import type { Builder } from "@internal/bench/scenario";

import type { FlatResolver, Props, VariantLibrary } from "#library";

/** A slot render: the selection, the `className` each slot is called with, and variants a slot overrides for itself. */
export interface SlotCall {
  readonly props: Props;
  readonly classes?: Readonly<Record<string, string>> | undefined;
  readonly slotProps?: Readonly<Record<string, Props>> | undefined;
}

/**
 * How a configuration row renders its calls: a pass of every call against a resolver built before timing, a cursor
 * that walks the calls `perPass` at a time so no pass repeats the last, or a resolver defined inside the timed call.
 */
type Render =
  | { readonly mode: "pass" }
  | { readonly mode: "walk"; readonly perPass: number }
  | { readonly mode: "cold" };

const PASS: Render = { mode: "pass" };

/** What one scenario renders; one timed call renders one pass of it and returns every class string produced. */
export type Workload =
  | {
      readonly kind: "flat";
      readonly config: object;
      readonly calls: ReadonlyArray<Props>;
      readonly render?: Render | undefined;
    }
  | {
      readonly kind: "slots";
      readonly config: { readonly slots: object };
      readonly calls: ReadonlyArray<SlotCall>;
      readonly render?: Render | undefined;
    }
  | {
      readonly kind: "extends";
      readonly base: object;
      readonly extension: object;
      readonly calls: ReadonlyArray<Props>;
    }
  | { readonly kind: "create-tv"; readonly config: object; readonly calls: ReadonlyArray<Props> }
  | { readonly kind: "cn"; readonly calls: ReadonlyArray<ReadonlyArray<unknown>> }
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

/** Times `render` over `calls` as `mode` says, building the resolver with `build`. */
function rendered<Resolver, Call>(
  build: () => Resolver,
  calls: ReadonlyArray<Call>,
  render: (resolve: Resolver, calls: ReadonlyArray<Call>) => Array<string>,
  mode: Render,
): Builder<Array<string>> {
  switch (mode.mode) {
    case "pass":
      return () => {
        const resolve = build();
        return () => render(resolve, calls);
      };
    case "cold":
      return () => () => render(build(), calls);
    case "walk":
      return () => {
        const resolve = build();
        let cursor = 0;
        return () => {
          const pass: Array<Call> = [];
          for (let index = 0; index < mode.perPass; index += 1) {
            pass.push(calls[cursor] as Call);
            cursor = cursor + 1 === calls.length ? 0 : cursor + 1;
          }
          return render(resolve, pass);
        };
      };
  }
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
      return rendered(
        () => library.flat(workload.config, merge),
        workload.calls,
        (resolve, calls) => calls.map((props) => resolve({ ...props })),
        workload.render ?? PASS,
      );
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
      return rendered(
        () => slots(workload.config, merge),
        workload.calls,
        (resolve, calls) => {
          const out: Array<string> = [];
          for (const call of calls) {
            const slotsOf = resolve({ ...call.props });
            for (const name of names) {
              const className = call.classes?.[name];
              const own = call.slotProps?.[name];
              const slot = slotsOf[name];
              const props =
                own === undefined && className === undefined
                  ? undefined
                  : { ...own, ...(className === undefined ? {} : { className }) };
              out.push(`${name}: ${slot === undefined ? "" : props === undefined ? slot() : slot(props)}`);
            }
          }
          return out;
        },
        workload.render ?? PASS,
      );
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
