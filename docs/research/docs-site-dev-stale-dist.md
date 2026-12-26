# Config-time code from source in a site's dev server

**Status:** Adopt (reviewed 2026-12-26) — in dev, load each site's Vite config with `--configLoader native` under
`node --watch --conditions=source`, so the config and its plugins run from `src/` and no package is built. Don't adopt
the `runner` loader, inlining the workspace packages into the config bundle, or a build before every dev start.

- Vite's `bundle` loader (the default) externalizes every bare import and resolves it with hard-coded conditions
  (`node`, `module-sync`), so nothing in a project's config can make it pick `source` [source] [measured].
- `native` hands the config to Node, which honours `--conditions=source` [measured]. Node takes the first candidate of
  an `imports` list and probes nothing, so each package it loads needs a `.ts` target for Node in its `imports` [docs]
  [measured].
- `native` alone re-imports only the files a config reaches through relative specifiers, so an edit to a workspace
  plugin changes nothing [source]. `node --watch` restarts the process when any file Node loaded changes, and an edit to
  a component, which Vite loads, does not restart it [measured].
- Building first (`dev` depending on `^build` in Turbo) keeps `dist/` fresh at start only: an edit to a plugin still
  needs a build and a restart, and `pnpm --filter` or a preview launcher bypasses Turbo [measured].

## Question and constraints

[GitHub issue #1387](https://github.com/codefastlabs/codefast/issues/1387): on a stale `dist/`, a site's `vite dev`
answers 500 or exits while it loads the config. The owner asks for a dev server that reads `src/` throughout, builds
nothing, and follows edits. What bounds the answer:

- `source` is a development-only condition that no tool enables unless asked; the `types` and `default` lanes never
  point at `src` [source]
  ([the three audiences](../../packages/typescript-config/DECISIONS.md#the-three-conditions-are-three-audiences)).
- A production build resolves `dist/`; only dev adds `source` [source].
- Toolchain is Vite, `tsc`, Node, pnpm and Turborepo; no new tools [source] (root `CLAUDE.md`).

## Mechanism

- `apps/di/vite.config.ts` imports `docsSiteConfig` from `@internal/docs-shell/node/vite-config`; the factory wires the
  `docsContent` and `docsApi` plugins from `@internal/docs-content` and `@internal/docs-api` [source].
- Those imports run in Node when the config loads, and Node caches them for the life of the process [source].
- Pages are compiled by the dev server itself, with `resolve.conditions` and Nitro's `exportConditions` adding `source`,
  so they read `src/`. `resolve.conditions` is part of the config, so it cannot affect how the config is loaded
  [source].
- The `apps/*/vite.config.ts` files are read from the checkout, so a pull that changes the factory's options breaks a
  stale `dist/` before Vite starts [measured].

## Candidates

| Candidate                                             | Config loads from | Cost                                                                                            |
| ----------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------- |
| `bundle` (default)                                    | `dist`            | a build before start and after each plugin edit [measured]                                      |
| `bundle` + `--conditions=source`                      | `dist`            | no effect: bare imports are resolved by Vite, not by Node [measured]                            |
| `runner`                                              | `dist`            | deprecated, removed in Vite 9 [source]                                                          |
| `native` + `--conditions=source`                      | `source`          | a `.ts` target for Node in each package it loads; a plugin edit needs a manual restart [source] |
| `native` + `--conditions=source` under `node --watch` | `source`          | the same targets; a plugin edit restarts the server by itself [measured]                        |
| Inline the workspace packages into the config bundle  | not possible      | the `externalize-deps` plugin has no option; only a hand-written wrapper bundler would [source] |
| Turbo `dev` `dependsOn: ["^build"]`                   | `dist`, rebuilt   | a build at start; edits and every start outside Turbo keep the problem [measured]               |

- No third-party package in the store ships a `source` condition, so the flag reaches workspace packages only
  [measured].
- Type stripping cannot run `enum`, parameter properties or `namespace`; `erasableSyntaxOnly` reports them in
  `check-types` [docs].
- Vite also takes the first candidate of an `imports` list, then probes it, so a package with `.tsx` or CSS cannot move
  `./src/*.ts` to the front. It names a target for each tool instead: Vite and Nitro set the `module` condition, `tsc`
  sets `types`, and Node sets neither [source] [measured].

## The API tab

`docs-api` reads a package's `.d.ts` files, which exist only in `dist/`. TypeScript 7.1's `getDeclarationEmit` returns
them for a program without writing, and `createFileSystemLayer` lays them over `dist/` for a second program [source].
For every package with an API outline, the reference read this way equals the one read from a fresh build, except the
module path of a symbol re-exported from another workspace package [measured].

## Verdict

Adopt `node --watch --conditions=source` with `--configLoader native` in every app's `dev` script, and have `docs-api`
emit declarations in memory in dev. With no `dist/` in the checkout, every app started and answered its home and one
page of each kind it serves; an edited comment reached the API tab, an edited component kept the page's state, and an
edited plugin restarted the server and reloaded the open page [measured]. Recorded in
[A dev server runs from source](../../internal/docs-shell/DECISIONS.md#a-dev-server-runs-from-source).

## Sources

- Vite 8.4.2: `node_modules/.pnpm/vite@8.4.2_…/node_modules/vite/dist/node/chunks/node.js`, functions
  `bundleConfigFile`, `nativeImportConfigFile`, `freshImport`, `trackResolved`, `resolveSubpathImports` and
  `resolveExportsOrImports`, and the constants `DEFAULT_CLIENT_CONDITIONS` and `DEFAULT_SERVER_CONDITIONS`;
  `dist/node/index.d.ts` (`configLoader`).
- Nitro 3.0.261103-rc: `dist/vite.mjs`, where `PORT` is read before the configured port.
- TypeScript 7.1.2: `dist/api/sync/api.d.ts`, `dist/api/fs.d.ts`.
- `packages/typescript-config/DECISIONS.md`, `internal/docs-shell/src/node/vite-config.ts`,
  `internal/docs-shell/package.json` and `turbo.jsonc` at commit 1d264ab96.
- Node v26.8.2 (`node -v`), and v26.15.1 for the conditions it sets; Turbo 2.11.14.
- Issue [#1387](https://github.com/codefastlabs/codefast/issues/1387) and closed PR
  [#1320](https://github.com/codefastlabs/codefast/pull/1320), description and closing comment.

## Revisit when

- Vite makes `native` its default loader, or lets a config loader take resolve conditions: the flags in the `dev`
  scripts shrink or go.
- Vite tracks workspace imports of a `native` config, which would replace `node --watch`.
- A third-party package a site loads ships a `source` condition, which the flag would then select.
