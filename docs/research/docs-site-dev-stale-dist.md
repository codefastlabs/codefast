# Config-time code on a stale `dist/` in a docs site's dev server

**Status:** Adopt (reviewed 2026-12-21) — keep the current `source`/`dist` convention and fix the symptom at the task
graph: make each docs site's Turbo `dev` task depend on `^build`, so `pnpm dev` rebuilds a stale `dist/` before Vite
loads the config. Don't adopt a config-loader change (`runner`, `native` with `--conditions=source`) or inlining the
workspace package into the config bundle.

- Vite's `bundle` loader (the default) externalizes every bare import and resolves it with hard-coded conditions
  (`node`, `module-sync`), so nothing in a project's config can make it pick `source` [source] [measured].
- `runner` is deprecated and warns on use, and `source` is not picked even with `NODE_OPTIONS=--conditions=source`
  [source] [measured]. Only `native` plus the Node flag loads the `source` file [measured].
- `native` on the real shell fails before it starts: Node resolves `#node/package-metadata` under `source` to the first
  array candidate, an extension-less path that does not exist, and never probes the next one [measured] [docs]. Making
  it work means reordering every `#*` candidate list in every config-time package, which contradicts the
  [fallback-array decision](../../packages/typescript-config/DECISIONS.md#a-fallback-array-belongs-only-in-a-lane-no-real-node-reads)
  [source].
- A stale `dist/` is a build-ordering problem, not a resolution problem. Turbo already knows the graph, hashes inputs
  and caches `build`, so a fresh `dist/` costs a cache hit and a stale one is rebuilt [source] [measured].
- A guard written in the shell package cannot detect its own stale `dist/`, because the stale code is what would have to
  run it [inference].

## Question and constraints

[GitHub issue #1387](https://github.com/codefastlabs/codefast/issues/1387): `vite dev` in `apps/{di,hub,ui}` on a stale
`dist/` answers 500 until `pnpm build:packages` runs and the server restarts. The repo constraints that bound the
answer:

- `source` is a development-only condition that no tool enables unless asked; the `types` and `default` lanes never
  point at `src` [source]
  ([the three audiences](../../packages/typescript-config/DECISIONS.md#the-three-conditions-are-three-audiences),
  [the `source` name](../../packages/typescript-config/DECISIONS.md#the-development-condition-is-named-source)).
- A docs site's production build resolves `dist/`; only dev adds `source`
  ([a docs site type-checks against workspace source](../../packages/typescript-config/DECISIONS.md#a-docs-site-type-checks-against-workspace-source)).
- Toolchain is Vite, `tsc`, Node, pnpm and Turborepo; no new tools [source] (root `CLAUDE.md`).

## Mechanism

- `apps/di/vite.config.ts` imports `docsSiteConfig` from `@internal/docs-shell/node/vite-config`; the factory wires the
  `docsContent` and `docsApi` plugins imported from `@internal/docs-content` and `@internal/docs-api` [source].
- Those imports run in Node when the config loads, and Node caches them for the life of the process; the `import` lane
  of each export is `dist/*.js` [source].
- Pages are compiled by the dev server itself, with `resolve.conditions` and Nitro's `exportConditions` adding `source`,
  so they read `src/`. Code built into a stale `dist/` and code read from `src/` therefore disagree; a plugin missing
  from the stale shell leaves `virtual:docs-api/index` unresolved and the page 500s [source] [inference].
- The `dev` script is a bare `vite dev --port …`, and the root `dev` task has no `dependsOn`, so nothing builds first
  [source]. `internal/docs-*` have no watch script, so `dist/` never refreshes during dev [source].

## Candidates

All loader runs: Vite 8.4.2 `loadConfigFromFile` called with each loader against a throwaway workspace whose
`lib/plugin` export has a `source` file (`which = "source"`) and a stale `dist` file (`which = "stale-dist"`), Node
v26.15.1 [measured; scripts under the session scratch directory `exp/`, nothing under the repo].

| Candidate                                                   | Config loads from  | Cost                                                                                                       |
| ----------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------- |
| `bundle` (default)                                          | `dist`             | none; the condition set is fixed in Vite [source] [measured]                                               |
| `bundle` + `NODE_OPTIONS=--conditions=source`               | `dist`             | no effect: bare imports are resolved by Vite, not by Node [measured]                                       |
| `runner`                                                    | `dist`             | deprecated, removed in Vite 9 [source]; the flag does not help either [measured]                           |
| `native`                                                    | `dist`             | none beyond type stripping of the config file itself [measured]                                            |
| `native` + `NODE_OPTIONS=--conditions=source`               | `source`           | see below                                                                                                  |
| Inline the workspace package into the config bundle         | not possible       | the `externalize-deps` plugin has no option; only a hand-written wrapper bundler would [source]            |
| Config-time `resolve.conditions` / alias                    | no effect          | it is read after the config has loaded [inference]                                                         |
| Turbo `dev` `dependsOn: ["^build"]` in each docs app        | `dist`, rebuilt    | `pnpm dev` waits for a cached or fresh build; `pnpm --filter` and `vite dev` by hand bypass it [inference] |
| Mtime or missing-export guard in the app's `vite.config.ts` | `dist`, fails fast | a copy in three configs, and mtimes lie after a branch switch or `git checkout` [inference]                |
| Keep as is                                                  | `dist`             | the 500 and the restart                                                                                    |

### `native` with `--conditions=source`

- Works in the scratch workspace for an extension-ful `.ts` target: `t = ts-source` [measured]. Node type-strips a
  workspace `.ts` file outside `node_modules` [measured].
- In the real shell, `import.meta.resolve("#node/package-metadata")` under `--conditions=source` returns
  `…/src/node/package-metadata`, with no extension and no file there; `…/node/vite-config` itself resolves to the `.ts`
  file [measured]. Node takes the first array entry and never probes, so every `#*` import in `internal/docs-shell`,
  `docs-content` and `docs-api` would need `.ts` listed first [docs]. That reverses the
  [fallback-array decision](../../packages/typescript-config/DECISIONS.md#a-fallback-array-belongs-only-in-a-lane-no-real-node-reads),
  which keeps arrays in the `source` lane because tsc and Vite probe [source]. It is what #1320 did, and is why it was
  judged too wide.
- The flag applies to every transitive import, including third-party packages that ship a `source` condition and any
  workspace package that exports `.tsx`, which Node cannot load [inference].
- Type stripping cannot run `enum`, parameter properties or `namespace`, so it limits config-time code to erasable
  syntax [docs].
- A fix to the same dev server for the `NODE_OPTIONS` form must live in each app's `dev` script (`NODE_OPTIONS` is read
  by the Vite process), and production `build` must not set it, or it reads `src` [inference].

### Why a guard in the shell cannot work

Any check placed in `@internal/docs-shell/node/vite-config` or the plugins loads from `dist/`. A stale `dist/` that
predates the check never runs it; one that is entirely missing throws `ERR_MODULE_NOT_FOUND` naming the missing
`dist/…js` path, which is already a clear failure [measured]. A guard has to live outside `dist/`: in
`apps/*/vite.config.ts` (three copies) or in Turbo [inference].

### Turbo `dev` depending on `^build`

- `turbo run build --filter='@apps/di^...'` lists the builds a docs app needs: `@codefast/di`, `theme`, `tracking`,
  `tv`, `typescript-config`, `ui`, `@internal/docs-api`, `docs-capture`, `docs-content` and `docs-shell` [measured:
  `pnpm exec turbo run build --filter='@apps/di^...' --dry=json`, Turbo 2.11.14].
- The root `dev` task is `persistent` and uncached with no `dependsOn`; `build` is cached with declared inputs [source].
  A persistent task may depend on a non-persistent one, so `dependsOn: ["^build"]` runs the build tasks, hits the cache
  when `dist/` matches, and rebuilds otherwise [docs].
- Task hashing is content-based, so it avoids the mtime false positives of a hand-written guard [inference].
- Limit: it covers `pnpm dev` (`turbo run dev`) and `turbo run dev --filter=…`, not `pnpm --filter @apps/di dev` or a
  bare `vite dev`; an edit to config-time package source while the server is running still needs a restart, because Node
  caches the loaded module [inference]. The root `CLAUDE.md` states that `pnpm dev` builds nothing first, so that
  sentence changes with this fix [source].
- The effect on a full `pnpm dev` (every package and app in watch mode) is a wait for the build graph on first start;
  not measured, because the worktree has no installed app dependencies and the builds need them.

## Verdict

Adopt the Turbo dependency; don't adopt a loader change.

Follow-up code issue scope (small, one PR):

1. In `apps/{di,hub,ui}/turbo.jsonc` add a `dev` task with `dependsOn: ["^build"]`, with a comment naming this note.
2. Update the root `CLAUDE.md` Commands line for `pnpm dev` ("builds nothing first") and
   [apps' dev notes](../../apps/di/turbo.jsonc) if they repeat it, in the same commit.
3. Verify by running, on a deleted or older `internal/docs-shell/dist`, `pnpm dev --filter=@apps/di` and confirming the
   build runs and the home page answers 200. This was not run here.
4. Record in `internal/docs-shell/DECISIONS.md` that config-time code is loaded from `dist/` and kept fresh by the task
   graph, not by a loader.

## Sources

- `packages/typescript-config/DECISIONS.md` at the worktree HEAD (`ef0c31d38`): the three conditions, the fallback
  array, the `source` name, "A docs site type-checks against workspace source".
- `internal/docs-shell/src/node/vite-config.ts`, `internal/docs-shell/package.json` (`exports`, `imports`),
  `apps/di/vite.config.ts`, `apps/di/package.json`, `apps/di/turbo.jsonc`, `turbo.jsonc` at HEAD `ef0c31d38`.
- Vite 8.4.2: `node_modules/.pnpm/vite@8.4.2_…/node_modules/vite/dist/node/chunks/node.js`, functions
  `bundleConfigFile`, `nodeResolveWithVite`, `nativeImportConfigFile`, `runnerImportConfigFile`, and the `runner`
  deprecation warning; `dist/node/index.d.ts` (`configLoader`). A second Vite 8.4.1 sits in the store; the catalog pins
  `^8.4.2`.
- `@tanstack/react-start` 1.170.1 (catalog `^1.170.1`); not read for this question beyond its version.
- Node v26.15.1 (`node -v`); Turbo 2.11.14 (`pnpm exec turbo --version`).
- Closed PR #1320 and issue [#1387](https://github.com/codefastlabs/codefast/issues/1387), read through the issue
  description (`gh issue view 1387`); the #1320 comment text was relayed in the task, not re-read.
- Not read: Vite's online docs for `--configLoader`; the installed `.d.ts` and source were used instead.

## Revisit when

- Vite 9 lands: `runner` is removed, and the `bundle` loader's conditions or externalization may change.
- Vite or Rolldown gains a config-loader option for resolve conditions, which would make `source` at config time a
  one-line setting.
- The `#*` arrays are made Node-resolvable in the shell packages for another reason, which removes the main cost of
  `native` plus `--conditions=source`.
- The Turbo fix still leaves 500s in practice (for example `pnpm --filter … dev` is the common entry point), which would
  justify a guard in the three `vite.config.ts` files.
