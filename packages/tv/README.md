# @codefast/tv

Typed variant styling for Tailwind CSS: a faster drop-in replacement for `tailwind-variants`, for anyone building
components whose classes depend on props.

[![npm version](https://img.shields.io/npm/v/@codefast/tv)](https://www.npmjs.com/package/@codefast/tv)
[![license](https://img.shields.io/npm/l/@codefast/tv)](./LICENSE)

**Documentation:** [tv.codefastlabs.com](https://tv.codefastlabs.com) —
[your first component](https://tv.codefastlabs.com/guides/tutorials/first-component),
[guides](https://tv.codefastlabs.com/guides) and the [API reference](https://tv.codefastlabs.com/api).

## Overview

`@codefast/tv` turns one configuration into a typed function that returns the right Tailwind classes for a set of props
([why it exists](./DECISIONS.md#charter)).

- **One configuration, one typed function.** Describe `base`, `variants`, `compoundVariants`, `slots`, and
  `defaultVariants` once; get back a function whose props are inferred from it.
- **Conflicts settled by [`cn`](https://github.com/shadcn-ui/cn).** A caller's `className` wins over the configuration,
  and an unknown variant value is a type error.
- **Compiled once, when it pays.** `tv()` only wraps the configuration; a component compiles into a plan after its first
  one or two renders, and a repeated selection is answered from a cache ([how](./ARCHITECTURE.md#the-one-idea)).
- **Drop-in, with no runtime dependencies of its own.** Same configuration shape as `tailwind-variants`; the merge
  engine, `cn`, is a peer, so you get one copy at the version you chose.

## Installation

```bash
pnpm add @codefast/tv cn
# npm install @codefast/tv cn
# yarn add @codefast/tv cn
```

`@codefast/tv` ships ESM only. `cn` is a peer dependency, at the range [`package.json`](./package.json) declares. The
Node.js floor is its `engines.node`; the [browser](../../SUPPORT.md#browsers) and
[TypeScript](../../SUPPORT.md#typescript) floors are in the support policy. While the package is on `0.x`, breaking
changes ship as minor versions. The default caret range stays inside the minor you install, so none arrives unasked;
read the [changelog](./CHANGELOG.md) before you move to the next.

## Quick start

```ts
import { tv } from "@codefast/tv";

const button = tv({
  base: "inline-flex items-center justify-center rounded-md font-medium",
  variants: {
    variant: { primary: "bg-primary text-primary-foreground", outline: "border border-input bg-background" },
    size: { sm: "h-9 px-3 text-sm", md: "h-10 px-4", lg: "h-11 px-8" },
  },
  defaultVariants: { variant: "primary", size: "md" },
});

button();
// => "inline-flex items-center justify-center rounded-md font-medium bg-primary text-primary-foreground h-10 px-4"

button({ variant: "outline", size: "lg" });
// => "... border border-input bg-background h-11 px-8"

button({ size: "sm", className: "w-full" });
// => "... bg-primary text-primary-foreground h-9 px-3 text-sm w-full"
```

Every call accepts `className`, or `class`, for ad-hoc additions. They are appended last, so they win any Tailwind
conflict with the configuration; when both are passed, `className` is used, on a call, a slot and a compound entry
alike. A resolution with no classes at all returns `""`.

A variant value is read as its group key: a number and its string spelling select the same key (`cols: 1` or
`cols: "1"`), `""` reads as `false`, and `null`, an array or an object selects nothing. Only an omitted or `undefined`
value falls back to `defaultVariants`.

## Variants

### Boolean variants

A variant group with `"true"` / `"false"` keys accepts real booleans. When such a group has no entry in
`defaultVariants`, it defaults to `false`:

```ts
const toggle = tv({
  base: "rounded-md text-sm",
  variants: {
    pressed: { true: "bg-accent", false: "bg-transparent" },
    disabled: { true: "pointer-events-none opacity-50" },
  },
});

toggle(); // => "rounded-md text-sm bg-transparent"
toggle({ pressed: true, disabled: true });
// => "rounded-md text-sm bg-accent pointer-events-none opacity-50"
```

### Compound variants

`compoundVariants` apply extra classes only when all listed conditions match. A condition value may be an array,
matching any of its entries. Values compare by the group key they read as, so `1` matches `"1"`, and `undefined`, `null`
and `false` match one another: a condition on `false` also holds for an omitted boolean variant:

```ts
const alert = tv({
  base: "rounded-lg border px-4 py-3",
  variants: {
    variant: { default: "bg-background", destructive: "text-destructive" },
    size: { sm: "text-sm", md: "text-base" },
  },
  compoundVariants: [{ variant: "destructive", size: ["sm", "md"], className: "font-semibold" }],
  defaultVariants: { variant: "default", size: "md" },
});

alert({ variant: "destructive" });
// => "rounded-lg border px-4 py-3 text-destructive text-base font-semibold"
```

## Slots

Add `slots` to style a multi-part component. The variant function then returns an object of per-slot functions. A
variant value can be a plain class string (applied to the `base` slot) or a slot-to-class map:

```ts
const card = tv({
  slots: {
    root: "rounded-xl border bg-card shadow-sm",
    header: "flex flex-col gap-1.5 p-6",
    content: "p-6 pt-0",
  },
  variants: { inset: { true: { content: "px-3" } } },
});

const styles = card({ inset: true });

styles.root(); // => "rounded-xl border bg-card shadow-sm"
styles.content(); // => "p-6 pt-0 px-3"
styles.content({ className: "pb-0" }); // => "p-6 pt-0 px-3 pb-0" — merged per slot
```

Each slot function also accepts variant props of its own, which override the values given at the top-level call for that
slot only; a variant left `null` or `undefined` there keeps the call's selection, and compound variants and compound
slots test the slot's own props before the call's. In a slot configuration, a compound variant's `class` or `className`
may be a slot map.

### Compound slots

`compoundSlots` target several slots at once, optionally gated on variant conditions:

```ts
const pagination = tv({
  slots: { item: "flex flex-wrap", prev: "", next: "" },
  variants: { size: { sm: "", md: "" } },
  compoundSlots: [
    { slots: ["item", "prev", "next"], className: "size-9 rounded-md" },
    { slots: ["item", "prev", "next"], size: "sm", className: "size-7 text-xs" },
  ],
  defaultVariants: { size: "md" },
});

pagination({ size: "sm" }).item();
// => "flex flex-wrap rounded-md size-7 text-xs"
```

## Extending

`extend` inherits another variant function's configuration and merges the child's onto it the way upstream does. What
both declare joins, the parent's classes first: the `base` (a slot parent's `base` slot included), each variant value,
and each slot or slot-map entry. Defaults merge with the child's winning, compound variants and compound slots
concatenate with the parent's first, and a child's `compoundSlots` apply without redeclaring `slots`. The child's
variant names come first, so its variants' classes are emitted before the parent's. The resulting types reflect the
union, and a chain of any depth collapses into one configuration when `tv()` runs:

```ts
const baseButton = tv({
  base: "inline-flex items-center rounded-md",
  variants: { size: { sm: "h-9 px-3", md: "h-10 px-4" } },
  defaultVariants: { size: "md" },
});

const iconButton = tv({
  extend: baseButton,
  base: "aspect-square",
  variants: { tone: { ghost: "hover:bg-accent", outline: "border border-input" } },
  defaultVariants: { tone: "ghost" },
});

iconButton();
// => "inline-flex items-center rounded-md aspect-square hover:bg-accent h-10 px-4"

iconButton({ tone: "outline", size: "sm" });
// => "inline-flex items-center rounded-md aspect-square border border-input h-9 px-3"

const compactButton = tv({ extend: baseButton, variants: { size: { sm: "text-xs" } } });

compactButton({ size: "sm" });
// => "inline-flex items-center rounded-md h-9 px-3 text-xs" — the redeclared value joins the parent's
```

A list extends several functions at once. They join from first to last by the same rules, so a later one's defaults win,
and the configuration itself joins last:

```ts
const focusRing = tv({
  base: "outline-none",
  variants: { ring: { thin: "ring-1", thick: "ring-2" } },
  defaultVariants: { ring: "thin" },
});

const linkButton = tv({ extend: [baseButton, focusRing], base: "underline" });

linkButton({ size: "sm", ring: "thick" });
// => "inline-flex items-center rounded-md outline-none underline ring-2 h-9 px-3"
```

Write the list in the call, or with `as const`: a plain array no longer says which functions are in it, and TypeScript
rejects it.

## Options and `createTV`

`tv(config, options)` takes an optional second argument:

- `twMerge` — how conflicts are resolved: `true` merges with `cn`'s `twMerge` (the default), `false` keeps every
  declared class, and a function `(classes: string) => string` replaces the merge — `extendTailwindMerge(…)` from
  `cn/config` for custom class groups, or another engine.
- `cacheResolutions` — set `false` to resolve every call from scratch (default `true`).

A variant function remembers what each selection resolved to, because a list renders the same few selections many times
and both the plan walk and the merge are pure functions of the selection. Two consequences are worth knowing:

- Once its plan is compiled — from the second call on — a slot component called with a selection it has already seen
  gets back the **same** object of slot functions. That is stable enough for a React dependency array; it also means the
  object is shared, so do not mutate it.
- The store is bounded and keyed by the selection, so a variant whose values are effectively unique per call (an id, a
  timestamp, a fresh object) fills it with entries nothing reads again. `cacheResolutions: false` is the escape hatch
  for that component.

`createTV(options)` bakes those options into a shared factory and returns `{ tv, cn }`:

```ts
import { createTV } from "@codefast/tv";
import { extendTailwindMerge } from "cn/config";

const { tv, cn } = createTV({
  twMerge: extendTailwindMerge({ extend: { classGroups: { "font-size": [{ text: ["huge"] }] } } }),
});

cn("text-base", "text-huge"); // => "text-huge" — the custom group is understood
```

Options passed locally to `tv(config, options)` override the factory's, one by one: an option left out or `undefined`
takes the shared value. Every variant function also exposes `config`, its fully merged configuration (what `extend`
reads), and `variantKeys`, the variant names in declaration order with an extending function's own first — the same list
upstream exposes, for splitting variant props from the rest by hand.

### Choosing the merge engine

The package imports two things from [`cn`](https://github.com/shadcn-ui/cn): its `twMerge`, as the default merge, and
its `cn`, which this package re-exports. `cn` produces the same output as `tailwind-merge`; anything else comes in
through the `twMerge` option, so the application decides which engine runs
([why](./DECISIONS.md#the-merge-engine-is-cn-and-the-application-may-replace-it)). An app that still imports
`tailwind-merge` elsewhere can alias it to `cn` so the bundle carries one engine:

```ts
// vite.config.ts
resolve: { alias: { "tailwind-merge": "cn" } },
```

## Class utilities

```ts
import { cn, cx } from "@codefast/tv";

cn("px-4 py-2", "px-6"); // => "py-2 px-6" — joined, then merged
cx("px-4 py-2", "px-6"); // => "px-4 py-2 px-6" — joined only, no merging
cn("base", isActive && "text-primary", { hidden: false }); // conditional values, the shapes clsx accepts
```

`cn` is the engine's own, re-exported, and answers a repeated call from its argument cache. `cx` joins the same shapes
without merging, and is what `createTV` returns as `cn` under `twMerge: false`.

## TypeScript

`VariantProps` extracts the variant props of a variant function (with `class` / `className` stripped) for reuse in
component props:

```tsx
import { tv } from "@codefast/tv";
import type { VariantProps } from "@codefast/tv";
import type { ComponentProps } from "react";

const button = tv({
  base: "rounded px-4 py-2",
  variants: { variant: { primary: "bg-primary", outline: "border" } },
});

interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof button> {}

function Button({ variant, className, ...props }: ButtonProps) {
  return <button className={button({ variant, className })} {...props} />;
}
```

Variant values, slot names, and compound conditions are all inferred — passing an unknown variant value or accessing a
slot that does not exist is a type error. `ClassValue` is the type of anything accepted where classes are expected
(strings, numbers, nested arrays, readonly ones included, condition objects). Configuration and option types
(`VariantConfig`, `SlotVariantConfig`, `ExtensionVariantConfig`, `TailwindVariantsOptions`, and friends) are exported
for library authors, as are the resolver shapes: `VariantResolver<Variants, Slots>` selects `FlatVariantResolver`
without slots and `SlotVariantResolver` with them, and `TailwindVariantsFactory` is `typeof tv`. A configuration held in
a variable is typed by its shape exactly as the same object literal would be.

## Migrating from `tailwind-variants`

The configuration shape is the same — `base`, `variants`, `slots`, `defaultVariants`, `compoundVariants`,
`compoundSlots`, `extend`, plus the `twMerge` option — so for most codebases the migration is the import:

```diff
- import { tv, cn, cx } from "tailwind-variants";
+ import { tv, cn, cx } from "@codefast/tv";
```

Resolution matches upstream `tailwind-variants` — variant values, `extend`, compounds, slot props, `class` and
`className`, and `""` for no classes. [A test](./tests/integration/conformance/behaviour-sweep.test.ts) asks both
libraries the same calls, at the upstream version [`pnpm-workspace.yaml`](../../pnpm-workspace.yaml) installs. The
differences to check for are in what the package accepts, exports and returns:

- `createTV` returns an object `{ tv, cn }` sharing the global options, rather than a bare `tv` function — destructure
  instead of assigning directly.
- With `extend`, a variant value written as an array joins a slot map as classes of `base`; upstream drops that map and
  writes its slot names out as classes.
- `cnMerge` and a mutable `defaultConfig` are not exported; use `createTV` to configure merging.
- The experimental `debug` option is not read.
- `defineVariants` has no counterpart; `VariantProps<typeof button>` reads the props off the function `tv` returns.
- `clsx`, `twJoin`, `twMerge` and the default export are not re-exported; import them from `cn`, the merge engine this
  package is built on.
- There is no `twMergeConfig`: pass `twMerge: extendTailwindMerge(config)` instead, with `extendTailwindMerge` from
  `cn/config`, which is also how upstream's `lite` entry takes a merge function. The package has one entry point, so
  `tailwind-variants/lite`, `/merge`, `/config` and `/utils` have no counterpart: `twMerge: false` is the merge-free
  `tv`.
- When a call, a slot call or a compound entry passes both `class` and `className`, `className` is used; upstream
  applies both, `class` first.
- `variantKeys` is exposed as upstream exposes it; the other metadata upstream attaches to the function (`base`,
  `variants`, `defaultVariants`, `slots`, `compoundVariants`, `compoundSlots`, `extend`) lives under `config`.

## Documentation

- [tv.codefastlabs.com](https://tv.codefastlabs.com) — guides, live demos and the API reference
- [ARCHITECTURE.md](./ARCHITECTURE.md) — the compile-then-resolve design and the invariants it depends on
- [DECISIONS.md](./DECISIONS.md) — why the package exists and the choices that fix its API
- [Benchmark suite](../../benchmarks/tv) — the same workloads against `tailwind-variants` and
  `class-variance-authority`; run it to see the figures
- [CHANGELOG.md](./CHANGELOG.md) — release history

## Contributing

The package is developed in the [codefast monorepo](https://github.com/codefastlabs/codefast); the repo-wide
[contributing guide](../../CONTRIBUTING.md) covers setup, the test taxonomy, and the release flow.

## License

Released under the [MIT License](./LICENSE).
