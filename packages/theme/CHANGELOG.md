# @codefast/theme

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

- [#1307](https://github.com/codefastlabs/codefast/pull/1307) `AppearanceProvider` and `AppearanceScript` accept a `storage` option that can keep the appearance in a cookie shared
  across subdomains.

  - The cookie holds only `light` or `dark`; choosing `automatic` deletes it.
  - A `legacyLocalStorageKey` is read until the first write, so visitors keep an earlier choice.
  - `storageKey` keeps working unchanged.

- [#1310](https://github.com/codefastlabs/codefast/pull/1310) `AppearanceProvider` keeps one context value for its life, so a change re-renders only the components that call
  `useAppearance`, and a lazily hydrated boundary beneath it keeps its server HTML.

  - `useAppearance` hydrates with what the server rendered, then moves to the visitor's preference, so
    preference-dependent markup no longer fails hydration and needs no mounted flag.
  - Appearance changes apply synchronously instead of as transitions.
  - **Breaking:** `AppearanceContext` now carries an `AppearanceStore` (`subscribe`, `getSnapshot`, `getServerSnapshot`)
    instead of the state; a custom provider or test passes a store. `AppearanceContextValue` is renamed `AppearanceState`.

## 0.12.0

### Minor Changes

- [#1188](https://github.com/codefastlabs/codefast/pull/1188) Every `@codefast/*` package now requires Node.js 24.15 or later and drops Node 22. The packages ship as one set, so they
  share one floor instead of each sitting on its own 22.x release. `@codefast/typescript-config` removes the `node22.json`
  and `node22-dom.json` overlays; extend a preset alone. `codefast audit engines` reports a published package whose floor
  differs from the highest one any published package declares.

## 0.11.0

### Minor Changes

- [#1143](https://github.com/codefastlabs/codefast/pull/1143) `@codefast/theme` no longer depends on zod, so `AppearanceProvider`, `AppearanceScript` and `appearances` stop pulling
  it into the bundle. `appearanceSchema` is removed: check a value with the new `isAppearance` type guard, or build a
  schema from `appearances` in your own validator (`z.enum(appearances)` with zod).

## 0.10.0

### Minor Changes

- [#1068](https://github.com/codefastlabs/codefast/pull/1068) Lower the Node.js floor from 24 to the lowest release the package, its dependencies and its full test suite run on:
  22.12 for `@codefast/cli` and `@codefast/tailwind-variants`, 22.18 for `@codefast/di` and `@codefast/di-testing`, and
  22.22.2 for `@codefast/theme`, `@codefast/tracking` and `@codefast/ui`. Each floor is type-checked against what Node 22
  ships and proven by running the package's tests on that release in CI.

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

## 0.8.4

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

## 0.8.3

### Patch Changes

- [#850](https://github.com/codefastlabs/codefast/pull/850) [`db17956`](https://github.com/codefastlabs/codefast/commit/db17956ca01e5f9c4cca545e194804e8d1591f09) Thanks [@thevuong](https://github.com/thevuong)! - Import Zod as a namespace (`import * as z from "zod"`) so bundlers can tree-shake it. The named `import { z }` kept
  Zod's full locale set in the bundle; the appearance provider's browser bundle now drops roughly 80% (~91 KB → ~18 KB
  gzip).

## 0.8.2

### Patch Changes

- [#812](https://github.com/codefastlabs/codefast/pull/812) [`f051471`](https://github.com/codefastlabs/codefast/commit/f051471eeb33b59dcb73f977b679ba27384e3a17) Thanks [@thevuong](https://github.com/thevuong)! - Raise the published dependency floors: `zod` to 4.5.4 (`@codefast/cli`, `@codefast/theme`), `lucide-react` to 1.41.0 and
  `react-hook-form` to 7.87.0 (`@codefast/ui`).

- [#791](https://github.com/codefastlabs/codefast/pull/791) [`37a212b`](https://github.com/codefastlabs/codefast/commit/37a212b4d805588413159e11e872b98db82326bf) Thanks [@thevuong](https://github.com/thevuong)! - Point the README's license badge and "License" section at the package's own `LICENSE` file instead of the monorepo root.

- [#796](https://github.com/codefastlabs/codefast/pull/796) [`ba04d27`](https://github.com/codefastlabs/codefast/commit/ba04d2703c59a1677f52e6a9fffd0ec202328218) Thanks [@thevuong](https://github.com/thevuong)! - Rewrite the README around one structure — what the package is, installation and requirements, a complete quick start,
  the concepts in learning order, then the documents and the license — with every API claim checked against the current
  code and no figures that go stale.

- [#784](https://github.com/codefastlabs/codefast/pull/784) [`ad2f93a`](https://github.com/codefastlabs/codefast/commit/ad2f93a688e99c3ed8be6ceeae9d6cdd6be861bc) Thanks [@thevuong](https://github.com/thevuong)! - Ship the MIT `LICENSE` file in the published package. `files` already listed it, but the file was missing from the
  package directory, so the tarball had none.

## 0.8.1

### Patch Changes

- [#748](https://github.com/codefastlabs/codefast/pull/748) [`bde6d1b`](https://github.com/codefastlabs/codefast/commit/bde6d1b46f55f65039f8a3c8e062693fe328952a) Thanks [@thevuong](https://github.com/thevuong)! - Mirror the committed appearance ref in a layout effect so a programmatic `setAppearance` landing before the passive
  flush compares against the just-committed appearance instead of the previous one.

## 0.8.0

### Minor Changes

- [#745](https://github.com/codefastlabs/codefast/pull/745) [`5cbb93a`](https://github.com/codefastlabs/codefast/commit/5cbb93aa42a63f2baa320eb1684267d310018741) Thanks [@thevuong](https://github.com/thevuong)! - fix(theme): harden appearance provider/script and tighten public types

  Three correctness fixes plus two type-safety tightenings:

  - Overlapping `setAppearance` calls with `disableTransition` enabled could orphan a transition-suppression `<style>` —
    `enableTransitionsRef` was overwritten before the previous cleanup ran — leaving `*{transition:none}` in `<head>`
    forever and permanently disabling CSS transitions. Each call now flushes the pending suppression before injecting a
    new one.
  - `AppearanceScript` now runtime-validates its `appearance` prop (as `AppearanceProvider` already did), so an invalid
    value can no longer be written to `<html>` before first paint or diverge from the provider's fallback.
  - `applyColorScheme` no-ops during SSR instead of throwing on `window` access, matching its sibling
    `suppressTransitions`.
  - Public props on `AppearanceProvider` and `AppearanceScript` now accept explicit `undefined` (`?: T | undefined`) under
    `exactOptionalPropertyTypes`, so JSX callers can pass possibly-undefined expressions such as `nonce` and `appearance`.

  Breaking (type surface only, no runtime behavior change): `appearances` is now `ReadonlyArray<Appearance>` (was
  `Array<Appearance>`), so assigning it to a mutable `Appearance[]` is now a compile error.

Releases up to and including 0.7.0 are in [CHANGELOG.archive.md](CHANGELOG.archive.md).
