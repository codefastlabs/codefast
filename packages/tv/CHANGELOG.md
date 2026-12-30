# @codefast/tailwind-variants

## 0.14.1

### Patch Changes

- [#1818](https://github.com/codefastlabs/codefast/pull/1818) The package supports Node.js 24.15 and later.

- [#1789](https://github.com/codefastlabs/codefast/pull/1789) `npm fund` and the package's page on npm lead to the sponsor page of the project.

- [#1771](https://github.com/codefastlabs/codefast/pull/1771) The README leads to the package's docs site, `https://<package>.codefastlabs.com`, on its first screen, and `npm docs`
  opens that site.

## 0.14.0

### Minor Changes

- [#1660](https://github.com/codefastlabs/codefast/pull/1660) **Breaking:** the package needs Node.js 26 or later. It is not tested on Node.js 24.

  An app in the browser meets this only where it builds, tests or renders on a server.

## 0.13.0

### Minor Changes

- [#1506](https://github.com/codefastlabs/codefast/pull/1506) `extend` takes a list of variant functions, as in `tailwind-variants`: `tv({ extend: [button, focusRing] })`.

  - They join from first to last, then the configuration itself; props and slots of every one are typed.
  - The overload with `extend` now has three type parameters, starting with what it extends. Only a call that writes them
    out changes.

### Patch Changes

- [#1502](https://github.com/codefastlabs/codefast/pull/1502) A compound condition matches every spelling its variant group reads alike, as in `tailwind-variants` 4.1.0.

  - `cols: 1` matches `"1"`, `true` matches `"true"`, and `false` matches `"false"` and `""`.
  - A component that adds `slots` to a parent without them puts its own `base` last, so it wins, as in 4.2.0.

- [#1502](https://github.com/codefastlabs/codefast/pull/1502) `interface Props extends ComponentProps<"button">, VariantProps<typeof button>` compiles when a variant shares a name
  and a type with one of the element's props, such as `disabled`, as it does with `tailwind-variants`.

## 0.12.0

### Minor Changes

- [#1238](https://github.com/codefastlabs/codefast/pull/1238) **Breaking:** `@codefast/tailwind-variants` is now published as `@codefast/tv`, and only the name changes. Swap the
  dependency and change every `from "@codefast/tailwind-variants"` import to `from "@codefast/tv"`; the API and the
  version line carry on unchanged. `@codefast/tailwind-variants` receives no further releases.

## 0.11.0

### Minor Changes

- [#1188](https://github.com/codefastlabs/codefast/pull/1188) Every `@codefast/*` package now requires Node.js 24.15 or later and drops Node 22. The packages ship as one set, so they
  share one floor instead of each sitting on its own 22.x release. `@codefast/typescript-config` removes the `node22.json`
  and `node22-dom.json` overlays; extend a preset alone. `codefast audit engines` reports a published package whose floor
  differs from the highest one any published package declares.

- [#1185](https://github.com/codefastlabs/codefast/pull/1185) **Breaking:** three exported types are renamed or removed so each name says what the type is.

  - `ExtendedVariantConfig` is now `ExtensionVariantConfig`: it configures the extension, not the resolver it extends.
  - `SlotResolverProps` is removed; a slot resolver takes `VariantSelection`, the same selection a resolver call takes.
  - `HasBooleanVariant` and `VariantResolverResult` are removed. Nothing read them: `VariantValue` already admits a
    boolean for a `"true"`/`"false"` group, and `ReturnType` of a resolver gives what a call returns.

- [#1182](https://github.com/codefastlabs/codefast/pull/1182) **Breaking:** a slot call that passes both `class` and `className` now uses `className` alone, as a resolver call and a
  compound entry already did; it used to append both, `className` then `class`, so `class` won a conflict. One rule now
  covers every place a class prop appears: `className` when it is given, `class` otherwise.

- [#1172](https://github.com/codefastlabs/codefast/pull/1172) **Breaking:** the merge engine is now [`cn`](https://github.com/shadcn-ui/cn), which replaces `tailwind-merge` as the
  peer dependency (`cn >= 0.5.0`). `cn` produces the same output as `tailwind-merge` and merges a string no cache has seen
  several times faster, so a first render, a cold page load and a `className` unique to its call all cost less. The
  exported `cn` is the engine's own, whose argument cache answers a repeated call before any join. Install `cn` in place
  of `tailwind-merge`; custom class groups come from `extendTailwindMerge` in `cn/config`, and an app that still imports
  `tailwind-merge` elsewhere can alias it to `cn` so the bundle carries one engine.

- [#1182](https://github.com/codefastlabs/codefast/pull/1182) **Breaking:** a compound condition treats `undefined`, `null` and `false` as the same value, inside a list as well, in
  compound variants and compound slots of every configuration — the rule upstream `tailwind-variants` applies. A slot
  configuration's compound variant on `false` now matches an omitted variant, and a condition on `false` or `[false]`
  matches a `null` one.

- [#1182](https://github.com/codefastlabs/codefast/pull/1182) **Breaking:** a resolver or slot whose resolution has no classes now returns `""`, as upstream `tailwind-variants` does,
  instead of `undefined`.

- [#1182](https://github.com/codefastlabs/codefast/pull/1182) **Breaking:** `extend` now merges a configuration the way upstream `tailwind-variants` does. A variant value, a slot or
  a slot-map entry the child redeclares joins the parent's classes, parent first, instead of replacing them; a child's
  `base` joins a parent's `slots.base`; a slot child over a flat parent puts its own base before the parent's; a child's
  `compoundSlots` apply without redeclaring `slots`; and the child's variant names come first, in `variantKeys` and in the
  order their classes are emitted.

- [#1162](https://github.com/codefastlabs/codefast/pull/1162) **Breaking:** `twMergeConfig` is removed. The `twMerge` option now takes `true` (the default engine's `twMerge`),
  `false` (keep every declared class), or a merge function `(classes: string) => string` that replaces the merge for `tv`
  and for the `cn` a `createTV` factory returns. Custom class groups move to `twMerge: extendTailwindMerge(config)`, built
  by the caller from `cn/config` or any drop-in engine, so no bundle carries the configuration compiler unless the
  application builds one. The new `ClassMerger` type names the function the option accepts.

- [#1182](https://github.com/codefastlabs/codefast/pull/1182) **Breaking:** a slot resolves the way upstream `tailwind-variants` resolves it. A compound slot reads the slot's own
  props, so `item({ disabled: true })` no longer gets a `disabled: false` compound slot; a slot prop set to `null` or
  `undefined` keeps the call's selection; a slot listed twice in a compound slot takes its classes twice on every path; an
  empty compound slot adds no stray space; and calling a slot with `null` returns its classes instead of throwing. The
  first call no longer reads the caller's props object when a slot is called later, so a reused props object cannot change
  what it resolved to.

- [#1182](https://github.com/codefastlabs/codefast/pull/1182) **Breaking:** `tv`'s types now describe what it returns for every configuration, not only for a fresh object literal.

  - A configuration held in a variable selects the same overload as the literal would: one with `slots` yields slot
    resolvers rather than a string, and one with `extend` keeps the variants it inherits.
  - A resolver without variants takes no variant props, slots or not, so `card({ bogus: "x" })` and
    `createTV().tv({ base: "flex" })({ bogus: "x" })` no longer compile, `keyof VariantProps` of a slot-only resolver is
    `never`, and extending it keeps the extension's literal values. Extending a resolver without slots and adding `slots`
    yields slot resolvers.
  - A call without slots, and every slot resolver, is typed `string`.
  - `VariantResolver<Variants, Slots>` now selects between two exported shapes, `FlatVariantResolver` and
    `SlotVariantResolver`, and its `Slots` defaults to none, so a resolver of one kind is no longer assignable to the
    other. Its `config` is `readonly`.
  - `TailwindVariantsFactory` is `typeof tv`, so `createTV().tv` carries exactly `tv`'s overloads.
  - A slot map in a compound variant's `class`/`className`, or in an extension's `variants`, must name a declared slot.
  - A compound slot's condition accepts an array of alternatives, as compound variants already did.
  - Readonly class arrays (`as const`) are accepted wherever classes are.

- [#1182](https://github.com/codefastlabs/codefast/pull/1182) **Breaking:** a variant value is read the way upstream `tailwind-variants` reads it, the same in every lane. A slot
  component now selects key `"0"` for `0` instead of ignoring it; `""`, `NaN` and `0n` read as `"false"`, so they select a
  boolean group's `false` value and no other key; and `null`, an array or an object selects nothing rather than looking up
  its string form. Only an omitted or `undefined` value takes the configured default.

- [#1182](https://github.com/codefastlabs/codefast/pull/1182) **Breaking:** a numeric variant key is typed in both spellings the resolver reads it by, so `cols: { 1: "…" }` accepts
  `cols: "1"` and `cols: { "1": "…" }` accepts `cols: 1`. `VariantProps` widens to match: code that narrows such a prop to
  the numbers alone now has to admit the strings too. `defaultVariants` also accepts an explicit `undefined`.

### Patch Changes

- [#1182](https://github.com/codefastlabs/codefast/pull/1182) A resolver whose callers keep re-reading more selections than its cache holds no longer grows without bound: an entry
  read back from the older generation now counts toward the limit, together with the caller classes it remembers, so the
  store retires a generation the way a fresh one does. A generation's limit is sized so a table whose cells take their
  selection and `className` from data still fits once those classes are counted.

- [#1169](https://github.com/codefastlabs/codefast/pull/1169) The `cn` a `createTV` factory returns over a merge function of the caller's answers a repeated call of two strings — a
  static class list and the caller's `className` — from a memo keyed on the strings as passed, so a repeat skips both the
  join and the merge engine's lookup of a freshly joined key. `cx` joins its arguments in one pass, so a value that is not
  a string no longer restarts the join.

- [#1182](https://github.com/codefastlabs/codefast/pull/1182) A `tv` from `createTV` falls back to each shared option the call leaves `undefined`, so `{ twMerge: undefined }` no
  longer overrides a shared `twMerge: false`. `cacheResolutions` admits an explicit `undefined`, so a possibly-undefined
  value can be forwarded under `exactOptionalPropertyTypes`.

- [#1174](https://github.com/codefastlabs/codefast/pull/1174) A call that passes a variant's default explicitly resolves from the same cache entry as one that omits it, so a page
  mixing `size: "default"` with no `size` at all merges that answer once.

- [#1175](https://github.com/codefastlabs/codefast/pull/1175) A caller's class on a component without slots merges onto the selection's joined text. Under the default merge, a
  selection that has met several classes settles on reusing its shorter merged answer instead when merging dropped nothing
  but repeats, so the first class a selection meets costs one merge and nothing more. A selection also stops remembering
  caller classes past a fixed count, which keeps a long-lived selection's memory bounded.

- [#1176](https://github.com/codefastlabs/codefast/pull/1176) A component without slots compiles its plan on the third call instead of the second, so one rendered exactly twice —
  common on a server render or a page that shows it twice — pays for no plan; a cold call without slots costs less than a
  compile, and the gap grows with the number of variants. Slot components still compile on their second call.

- [#1173](https://github.com/codefastlabs/codefast/pull/1173) A resolver without slots remembers each selection once and the classes callers pass it inside that entry, so a repeated
  call builds no cache key, and a caller's class is remembered only from its second sighting — a `className` unique to its
  call no longer churns the store.

- [#1170](https://github.com/codefastlabs/codefast/pull/1170) The call that compiles a resolver's plan — the third for a component without slots, the second for one with them —
  compiles only the variant values that call selects, plus each group's default, instead of every value the configuration
  declares; the rest compile the first time a call selects them. A component rendered only a few times pays far less, and
  a group nobody selects from costs nothing.

- [#1168](https://github.com/codefastlabs/codefast/pull/1168) A resolver keeps answering from its cache where it used to stop: a compound-tested variant no longer runs out of keys
  however many distinct values callers pass, a configuration whose selection space is past one safe integer is still
  cached, and the store holds enough selections for a component whose variants and `className` come from data.

- [#1167](https://github.com/codefastlabs/codefast/pull/1167) A slot called with props that carry only `class` or `className` — how a sub-component passes on the `className` it was
  given — no longer re-resolves the slot on every call. An absent or empty class returns the slot's memoised answer, and a
  present one is merged onto the call's shared text, so `root({ className })` costs a lookup instead of a full resolve and
  merge. Answers are unchanged.

## 0.10.0

### Minor Changes

- [#1068](https://github.com/codefastlabs/codefast/pull/1068) Lower the Node.js floor from 24 to the lowest release the package, its dependencies and its full test suite run on:
  22.12 for `@codefast/cli` and `@codefast/tailwind-variants`, 22.18 for `@codefast/di` and `@codefast/di-testing`, and
  22.22.2 for `@codefast/theme`, `@codefast/tracking` and `@codefast/ui`. Each floor is type-checked against what Node 22
  ships and proven by running the package's tests on that release in CI.

### Patch Changes

- [#1107](https://github.com/codefastlabs/codefast/pull/1107) The README's benchmark section links the suite's generated `RESULTS.md`, the committed baseline behind the "faster"
  claim.

- [#1126](https://github.com/codefastlabs/codefast/pull/1126) `@codefast/tailwind-variants` will be renamed `@codefast/tv` in a future release, and the README now says so at the top.
  Only the name changes: when that release lands, replace the dependency
  (`pnpm remove @codefast/tailwind-variants && pnpm add @codefast/tv`) and change every
  `from "@codefast/tailwind-variants"` import to `from "@codefast/tv"`. Code that imports `tv` and `cn` through
  `@codefast/ui/lib/utils` instead needs no change. Nothing changes in this release, and `@codefast/tailwind-variants`
  stays the package to install until then.

## 0.9.1

### Patch Changes

- [#1028](https://github.com/codefastlabs/codefast/pull/1028) `tv({ extend })` keeps the extended resolver's variant and slot names when the extension declares no `variants` or
  `slots` of its own. With nothing to infer from, the extension's schema fell back to its string-indexed constraint, so
  the merged props took any key: `button({ sise: "sm" })` and `VariantProps<typeof button>` accepted a misspelt variant,
  and a slot resolver accepted any slot name, though an unknown variant value was still caught. An extension that only
  adds `base` or `compoundVariants` is now typed exactly like the resolver it extends. Compounds and defaults no longer
  take part in inferring the extension's schema, so they cannot widen it either.

## 0.9.0

### Minor Changes

- [#976](https://github.com/codefastlabs/codefast/pull/976) `engines.node` is now `>=24.0.0`, up from `>=22.12.0`, and Node 22 is no longer supported. Node 24.0.0 is the first
  release with explicit resource management built in (`using`, `await using`, `DisposableStack`, `AsyncDisposableStack`,
  `SuppressedError`) and all of ES2025, so the packages use both as the platform ships them instead of shimming them for
  an older line, and the CI matrix runs the unit suite on 24.0.0 itself. Move to Node 24, or stay on the current minor
  while a deployment still runs Node 22.

### Patch Changes

- [#977](https://github.com/codefastlabs/codefast/pull/977) The README states the browser floor: Chrome and Edge 136, Firefox 136, and Safari 18.4 or later, the first releases that
  ship every ES2025 builtin. `@codefast/di`'s README also says what a browser program without explicit resource management
  does: it keeps `skipLibCheck` on and calls `dispose()` instead of `await using`.

- [#965](https://github.com/codefastlabs/codefast/pull/965) `README.md` now states TypeScript 7 or later as the floor for the package's types — the one compiler every `@codefast/*`
  package is built and checked with. No code or declaration changed.

## 0.8.1

### Patch Changes

- [#892](https://github.com/codefastlabs/codefast/pull/892) [`4c97c5b`](https://github.com/codefastlabs/codefast/commit/4c97c5b8c2314f25ee9df7eac5a4b5dd723d6d90) Thanks [@thevuong](https://github.com/thevuong)! - Lower the monorepo's Node floor from 24 to 22.12, so the packages install and run on the active Node 22 LTS line.

  `engines.node` becomes `>=22.12.0` across every package — the floor the shared toolchain (oxlint, Vite, Vitest, TanStack
  Start) already requires. Development stays on the latest Node (`.node-version`) for speed, and a CI matrix exercises the
  floor and the active LTS directly, so the floor is a contract CI proves rather than one everyone has to run.
  `@types/node` is pinned to the floor's major (`^22`), with a workspace override holding the whole tree there so a dev
  tool's `@types/node: "*"` peer can no longer pull a newer major and mask an API the floor lacks. The floor stays
  mechanical, not advisory: `@codefast/di` keeps its own `Map` upsert helpers rather than the ES2025
  `Map.prototype.getOrInsert` (which would raise the floor to 26) and its `lib` stays `ES2024`. `@codefast/cli`'s mirror
  step now calls the `node:path` functions directly instead of aliasing them, which the floor's types correctly flag as
  unbound methods.

  The shared `@codefast/typescript-config` presets pin `lib` and `target` to `ES2024` (was `ESNext`) so the compiler's
  ECMAScript surface matches the Node floor: an ES2025 builtin such as `Map.prototype.getOrInsert` now fails to type-check
  rather than compiling and crashing on Node 22.12. `@codefast/di` and `@codefast/di-testing` already pinned `lib` and are
  unchanged.

  Internal subpath imports move from a `#/` prefix to a bare `#` (`#core/token`, not `#/core/token`), and the
  `package.json#imports` keys become `#*`/`#tests/*`/`#examples/*` to match. Node's native ESM resolver rejects a
  `#/`-prefixed specifier with `ERR_INVALID_MODULE_SPECIFIER` on the whole Node 22 line (and on Node 24 before 24.14), and
  each package ships those specifiers verbatim inside its published `dist/*.js` for a consumer's Node to resolve — so this
  rename is what actually lets the packages import on the new floor. Purely internal: a consumer's own import paths are
  unchanged.

## 0.8.0

### Minor Changes

- [#824](https://github.com/codefastlabs/codefast/pull/824) [`98fc6c7`](https://github.com/codefastlabs/codefast/commit/98fc6c76421c35e687f115dd4969f3cc60cd1282) Thanks [@thevuong](https://github.com/thevuong)! - `tv()` no longer compiles at definition. The first call resolves straight from the configuration through a cold lane
  that answers exactly what the compiled plan answers, and the second call compiles the plan, so defining a component and
  rendering it once both cost less than upstream while every render after keeps its speed. Two visible consequences:
  `config` is a plain property rather than a defined read-only one, and a slot component returns the same slot object for
  a repeated selection from the second call on.

  The second call is cheaper too: a flat-lane variant group whose values are all strings is read in place rather than
  copied onto a prototype-less object, behind the type check the flat lane already makes. Resolvers expose `variantKeys`,
  the variant names in declaration order, as upstream does.

  For editors, `VariantProps` is now read off the resolver's call signature instead of re-derived from its schema, which
  makes it far cheaper for the checker on large configurations, and every configuration field and option carries a doc
  comment that shows on hover.

## 0.7.1

### Patch Changes

- [#791](https://github.com/codefastlabs/codefast/pull/791) [`37a212b`](https://github.com/codefastlabs/codefast/commit/37a212b4d805588413159e11e872b98db82326bf) Thanks [@thevuong](https://github.com/thevuong)! - Point the README's license badge and "License" section at the package's own `LICENSE` file instead of the monorepo root.

- [#793](https://github.com/codefastlabs/codefast/pull/793) [`83cceeb`](https://github.com/codefastlabs/codefast/commit/83cceeb2168e063441125643a83e9555fb2d2048) Thanks [@thevuong](https://github.com/thevuong)! - Make "MIT" in the README's License section the link to the package's `LICENSE` file.

- [#796](https://github.com/codefastlabs/codefast/pull/796) [`ba04d27`](https://github.com/codefastlabs/codefast/commit/ba04d2703c59a1677f52e6a9fffd0ec202328218) Thanks [@thevuong](https://github.com/thevuong)! - Rewrite the README around one structure — what the package is, installation and requirements, a complete quick start,
  the concepts in learning order, then the documents and the license — with every API claim checked against the current
  code and no figures that go stale.

- [#784](https://github.com/codefastlabs/codefast/pull/784) [`ad2f93a`](https://github.com/codefastlabs/codefast/commit/ad2f93a688e99c3ed8be6ceeae9d6cdd6be861bc) Thanks [@thevuong](https://github.com/thevuong)! - Ship the MIT `LICENSE` file in the published package. `files` already listed it, but the file was missing from the
  package directory, so the tarball had none.

- [#809](https://github.com/codefastlabs/codefast/pull/809) [`6cd6a0e`](https://github.com/codefastlabs/codefast/commit/6cd6a0e88f8c004c2e4e646c104d46169f3e86ed) Thanks [@thevuong](https://github.com/thevuong)! - `VariantSelection` — the type a variant function accepts at its call site — now admits an explicit `undefined` on every
  field, so a consumer under `exactOptionalPropertyTypes` can forward a possibly-undefined prop (`variant={variant}`)
  without first omitting it. `VariantValues`, which `defaultVariants` declares, stays strict. Types only — no runtime
  change.

Releases up to and including 0.7.0 are in [CHANGELOG.archive.md](CHANGELOG.archive.md).
