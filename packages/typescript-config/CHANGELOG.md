# @codefast/typescript-config

## 0.13.1

### Patch Changes

- [#1818](https://github.com/codefastlabs/codefast/pull/1818) The package supports Node.js 24.15 and later.

- [#1789](https://github.com/codefastlabs/codefast/pull/1789) `npm fund` and the package's page on npm lead to the sponsor page of the project.

- [#1771](https://github.com/codefastlabs/codefast/pull/1771) The README leads to the package's docs site, `https://<package>.codefastlabs.com`, on its first screen, and `npm docs`
  opens that site.

## 0.13.0

### Minor Changes

- [#1660](https://github.com/codefastlabs/codefast/pull/1660) **Breaking:** the package needs Node.js 26 or later. It is not tested on Node.js 24.

  An app in the browser meets this only where it builds, tests or renders on a server.

## 0.12.1

### Patch Changes

- [#1393](https://github.com/codefastlabs/codefast/pull/1393) The npm description and `base.json`'s display name now describe the presets for any project, not only the Codefast
  monorepo.

## 0.12.0

### Minor Changes

- [#1188](https://github.com/codefastlabs/codefast/pull/1188) Every `@codefast/*` package now requires Node.js 24.15 or later and drops Node 22. The packages ship as one set, so they
  share one floor instead of each sitting on its own 22.x release. `@codefast/typescript-config` removes the `node22.json`
  and `node22-dom.json` overlays; extend a preset alone. `codefast audit engines` reports a published package whose floor
  differs from the highest one any published package declares.

## 0.11.0

### Minor Changes

- [#1068](https://github.com/codefastlabs/codefast/pull/1068) Add the `node22.json` and `node22-dom.json` overlays, which narrow `lib` and `target` to what Node 22 ships for a
  package whose floor is on Node 22, and lower the package's own Node.js floor to 22.12.

## 0.10.0

### Minor Changes

- [#976](https://github.com/codefastlabs/codefast/pull/976) `engines.node` is now `>=24.0.0`, up from `>=22.12.0`, and Node 22 is no longer supported. Node 24.0.0 is the first
  release with explicit resource management built in (`using`, `await using`, `DisposableStack`, `AsyncDisposableStack`,
  `SuppressedError`) and all of ES2025, so the packages use both as the platform ships them instead of shimming them for
  an older line, and the CI matrix runs the unit suite on 24.0.0 itself. Move to Node 24, or stay on the current minor
  while a deployment still runs Node 22.

- [#976](https://github.com/codefastlabs/codefast/pull/976) The presets' `lib` and `target` move from `ES2024` to `ES2025`, the newest edition that Node 24 and the supported
  browsers both ship. `base.json`, and so `react.json` and `next.json`, lists `DOM`, `DOM.Iterable` and `ES2025`;
  `library.json` lists `ES2025`. A program on a preset can use ES2025 builtins with no `lib` entry of its own, and a
  builtin newer than that, such as `Map.prototype.getOrInsert`, is still a type error.

- [#965](https://github.com/codefastlabs/codefast/pull/965) The `typescript` peer range is now `>=7.0.0`, up from `>=5.0.0`: TypeScript 7 is the one compiler the presets are
  checked against, so it is the floor they support. A project pinned to TypeScript 6 or older now fails npm's peer
  resolution (`ERESOLVE`) and gets a pnpm peer warning. Move it to TypeScript 7, or stay on 0.9.x while its tooling still
  needs TypeScript 6. A Next.js app on `next.json` needs Next.js 16.3 or later, the first release that type-checks with
  TypeScript 7.

- [#977](https://github.com/codefastlabs/codefast/pull/977) `library-build.json` sets `types: []` instead of `["node"]`, so a build loads only the ambient types its own config
  names. A package that runs on Node adds `types: ["node"]` to its `tsconfig.build.json`, which also brings explicit
  resource management. A browser or universal package leaves it empty, so a Node global in its source fails the build. No
  preset lists `ESNext.Disposable`: a Node program gets explicit resource management from `@types/node` 24 or later, and a
  browser program adds it once the browsers it targets ship it, which Safari has not.

## 0.9.1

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

## 0.9.0

### Minor Changes

- [#809](https://github.com/codefastlabs/codefast/pull/809) [`7485645`](https://github.com/codefastlabs/codefast/commit/74856453cc18f38aed156af0ccb2970c0199477f) Thanks [@thevuong](https://github.com/thevuong)! - `exactOptionalPropertyTypes` now defaults to `true` in `base.json`, so every preset (`base`, `library`, `react`) turns
  it on and each package inherits one source of truth instead of repeating the flag. Packages not yet ready for it opt out
  explicitly with `"exactOptionalPropertyTypes": false` (`@codefast/cli`, `@codefast/tailwind-variants`, and the private
  benchmark packages). A consumer extending these presets will now type-check under `exactOptionalPropertyTypes`; set it
  back to `false` locally if that surfaces errors you are not ready to fix.

### Patch Changes

- [#791](https://github.com/codefastlabs/codefast/pull/791) [`37a212b`](https://github.com/codefastlabs/codefast/commit/37a212b4d805588413159e11e872b98db82326bf) Thanks [@thevuong](https://github.com/thevuong)! - Point the README's license badge and "License" section at the package's own `LICENSE` file instead of the monorepo root.

- [#793](https://github.com/codefastlabs/codefast/pull/793) [`83cceeb`](https://github.com/codefastlabs/codefast/commit/83cceeb2168e063441125643a83e9555fb2d2048) Thanks [@thevuong](https://github.com/thevuong)! - Make "MIT" in the README's License section the link to the package's `LICENSE` file.

- [#796](https://github.com/codefastlabs/codefast/pull/796) [`ba04d27`](https://github.com/codefastlabs/codefast/commit/ba04d2703c59a1677f52e6a9fffd0ec202328218) Thanks [@thevuong](https://github.com/thevuong)! - Rewrite the README around one structure — what the package is, installation and requirements, a complete quick start,
  the concepts in learning order, then the documents and the license — with every API claim checked against the current
  code and no figures that go stale.

## 0.8.0

### Minor Changes

- [#746](https://github.com/codefastlabs/codefast/pull/746) [`3dc0808`](https://github.com/codefastlabs/codefast/commit/3dc0808674b23f8ec0f869600b2c44478d91ccda) Thanks [@thevuong](https://github.com/thevuong)! - chore(typescript-config): hoist noImplicitOverride and verbatimModuleSyntax into the base preset

  Both flags were copy-pasted across five workspace tsconfigs and were absent from the shared preset. They now live in
  `base.json`, so every workspace inherits them and the redundant per-package copies are removed. Enabling them repo-wide
  was verified to produce zero new type errors. `exactOptionalPropertyTypes` is intentionally left per-package: turning it
  on everywhere surfaces mostly-benign errors in the component/CLI packages, so it stays opt-in for the logic-heavy
  packages that benefit from it.

Releases up to and including 0.7.0 are in [CHANGELOG.archive.md](CHANGELOG.archive.md).
