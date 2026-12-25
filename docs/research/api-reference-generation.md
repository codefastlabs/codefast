# API reference generation under TypeScript 7

Should the docs sites generate their API reference with TypeDoc, with API Extractor and API Documenter, or with an
extractor of our own, given that the repo builds and type-checks with native TypeScript 7 only?

**Status:** Adopt (reviewed 2026-12-25) — a custom extractor on TypeScript 7's own type-server API; don't adopt TypeDoc
or API Extractor.

- TypeScript 7 ships a programmatic type-server API (`typescript/unstable/sync` in 7.0, `typescript/sync` from 7.1), and
  `@codefast/cli` already loads it for `audit:props`, as an optional peer (`typescript >=7.1.0`) that its own build
  takes from the catalog as a dev dependency [source: `packages/cli/package.json`, `src/core/type-server.ts`]. Pointed
  at the emitted `dist/*.d.ts`, it returned every export, per-overload docs and tags, generics, and a component's own
  props apart from the inherited DOM ones [measured].
- TypeDoc 0.28 crashes on load under TypeScript 7 and its peer range stops at 6.0; its TypeScript 7 port is unreleased
  [measured] [docs].
- API Extractor runs today only because it bundles TypeScript 6.0.3, takes one entry point per run, and emits a doc
  model whose only renderers are Markdown and DocFX YAML [measured] [docs].
- Either third-party tool brings the classic `typescript` runtime back into the lockfile, which contradicts an accepted
  `@codefast/cli` decision; see [Conflict with the one-TypeScript rule](#conflict-with-the-one-typescript-rule).

## What TypeScript 7 exposes

- The installed `typescript@7.0.2` exports `./unstable/sync`, `./unstable/async`, `./unstable/ast` and helpers
  (`ast/is`, `ast/factory`, `ast/visitor`); its root export `.` is only `lib/version.cjs`, so the classic
  `ts.createProgram` API is gone [source].
- The sync `API` spawns the bundled native binary and talks to it over a pipe. `Checker` offers `getExportsOfModule`,
  `getAliasedSymbol`, `getTypeOfSymbol`, `getDeclaredTypeOfSymbol`, `getSignaturesOfType`, `getPropertiesOfType`,
  `typeToString`, `getJsDocTagsOfSymbol` and `getDocumentationCommentOfSymbol`; `Signature` offers `declaration`,
  `getTypeParameters` and `getParameters` [source].
- `typescript/unstable/ast` exports `getJSDocTags` and `getTextOfJSDocComment`, and every node carries `jsDoc`, so a
  signature's own comment is reachable through `signature.declaration.resolve(project)` [source] [measured].
- The 7.0 announcement says 7.0 "does not ship with an API" and that 7.1 brings "a new (and different) API"; the
  `unstable/` prefix is how the shipped package marks that [docs] [source].
- `typescript@7.1.2` drops the `unstable/` prefix (`typescript/sync`, `typescript/ast`), keeps every checker method
  above under the same name, and replaces the snapshot bootstrap: `createSnapshot`, then `getConfiguredProject` or
  `getDefaultProjectForFile` [source]. Moving the extractor and the CLI to it changed that setup code and none of the
  queries [measured]. The 7.1 announcement lists the entry points and makes no stability promise [docs].

## Measured against the built packages

Each probe ran from a scratch directory with the repo's installed `typescript@7.0.2`, a scratch `tsconfig.json` listing
the `dist/*.d.ts` entry, and a Node script calling the sync API (`node probe.mjs <tsconfig> <entry> <names>`).

| Criterion                                   | Custom on TS 7 API           | TypeDoc 0.28.20 (+ TS 6.0.3)          | API Extractor 7.60.2                       |
| ------------------------------------------- | ---------------------------- | ------------------------------------- | ------------------------------------------ |
| Runs with TypeScript 7 alone                | Yes [measured]               | No: crashes at import [measured]      | Bundles TS 6.0.3 [measured]                |
| All `exports` subpaths in one run           | Yes: script reads `exports`  | Yes: several `entryPoints` [docs]     | No: one entry point [source]               |
| `#` imports inside `dist/*.d.ts`            | Resolved [measured]          | Resolved [measured]                   | Resolved [measured]                        |
| `@remarks`, `@example`, `@throws`, `@since` | Tag name and text [measured] | Parsed `blockTags` [measured]         | Raw comment; `@since` undefined [measured] |
| JSON the site renders itself                | Our own schema               | `--json`, schema unversioned in docs  | `.api.json` doc model                      |
| Overloads, one doc each (`di` `binding`)    | Yes [measured]               | Yes [measured]                        | Yes, `overloadIndex` [measured]            |
| Own props apart from DOM props (`ui`)       | Filter by declaring file     | `inheritedFrom` marks them [measured] | Not tried                                  |

- **Custom extractor.** On `packages/di/dist/index.d.ts` it listed every export of the entry; `binding` came back as two
  call signatures, each with its own summary and tags, the implementation signature absent because the `.d.ts` drops it
  [measured]. On the same symbol read from `src/index.ts`, the symbol-level comment concatenated both overloads and the
  implementation, so reading `dist/` is the better input [measured]. `token` and `tag` returned their type parameters,
  defaults and constraints through `typeToString` [measured]. `ButtonProps` from
  `packages/ui/dist/components/button.d.ts` resolved its `#variants/button` import through `package.json#imports` and
  gave its full prop set, of which three (`asChild`, `size`, `variant`) are declared outside `@types/react`, with `size`
  and `variant` as literal unions [measured].
- **TypeDoc.** Under `typescript@7.0.2` it throws `Cannot read properties of undefined (reading 'PropertyDeclaration')`
  on load [measured]. Under 6.0.3 it produced JSON for both packages, followed declaration maps back to `src/`, and
  warned for each referenced but unexported type (`SelfDefinition`, `InjectedParameters`) [measured]. The port is
  tracked in TypeStrong/typedoc#3098: open, aiming at a beta on the 7.1 RC that will not read TypeDoc options from
  `tsconfig.json` and has no watch mode [docs]. `typedoc-plugin-markdown` 4.14.1 peers on `typedoc` 0.28 and so inherits
  the same block [source].
- **API Extractor.** It printed "Analysis will use the bundled TypeScript version 6.0.3" and succeeded on `di`, with
  `ae-missing-release-tag` on every export and `tsdoc-undefined-tag` on every `@since` until a `tsdoc.json` defines it
  [measured]. Its config schema has only `mainEntryPointFilePath`, so each of a package's subpath exports needs its own
  run and doc model [source]. API Documenter reads those models and writes only Markdown or DocFX YAML [docs].
  TypeScript 7 support is microsoft/rushstack#6033, open with no maintainer reply [docs].
- **ts-morph.** `ts-morph` 28.0.0 wraps `@ts-morph/common` 0.29.1, which bundles TypeScript 6.0.2; it has the same
  classic-runtime cost as the two above with less doc-specific output, so it was not run [source] [inference].

## Conflict with the one-TypeScript rule

- Root `CLAUDE.md` says one TypeScript type-checks and builds everything; a doc extractor does neither, so the wording
  alone does not forbid a second major [inference]. But TypeDoc and API Extractor each type-check the declarations again
  with TypeScript 6, so a 6-versus-7 difference in how a type prints would reach the reference unseen [inference].
- The accepted decision
  [Parse TypeScript with `oxc-parser`](../../packages/cli/DECISIONS.md#parse-typescript-with-oxc-parser) records as a
  consequence that nothing in the repository depends on the classic `typescript` runtime [source]. TypeDoc (peer
  `typescript` 6.0.x), API Extractor (`typescript` 6.0.3 as a dependency) and ts-morph (bundled 6.0.2) each break that,
  so adopting one needs a new decision that supersedes it [source] [inference].
- With `catalogMode: strict` and `typescript: ^7.0.2` in the catalog, TypeDoc's peer resolves to 7 and crashes; making
  it run means an npm alias to `@typescript/typescript6` (6.0.2, which re-exports the 6.0 API and ships `tsc6`) in the
  package that runs TypeDoc [source] [docs] [inference].
- The custom extractor uses the catalog `typescript` that already builds the repo, so it needs no new dependency beyond
  `@microsoft/tsdoc`, already in the catalog for `audit:comments` [source].

## Shape of the recommended extractor

- Input: each published package's `package.json#exports`, read for its `types` targets, so the reference covers exactly
  the subpaths a consumer can import, and the per-file `dist/*.d.ts` they name [inference].
- Per export: `getAliasedSymbol` to the declaration, `getSignaturesOfType` for each overload with its own `jsDoc`, type
  text from `typeToString`, and for a `*Props` type the properties whose declarations lie outside `@types/react`
  [measured].
- Comments: re-parse each declaration's raw comment with `@microsoft/tsdoc` so `{@link}`, `@example` fences,
  `@deprecated` and `@see` come out structured rather than as flattened text; `@deprecated` and `@see` were not present
  on the probed symbols [inference].
- Output: one JSON file per package, in a schema the site's components own, written by a command and never by hand
  [inference].
- Home: not `@codefast/cli`, whose Charter lists type-checking as a Non-goal except for `audit:props`; an `internal/`
  package or the docs app's build is the inference [source] [inference].

## Sources

- `node_modules/.pnpm/typescript@7.0.2/node_modules/typescript/` — `package.json` (`gitHead`
  2bd066d87f5bafd315be9f40889d0a60b9e58e0b), `dist/api/sync/api.d.ts`, `dist/api/options.d.ts`, `dist/ast/jsdoc.d.ts`;
  catalog pin `typescript: ^7.0.2` in `pnpm-workspace.yaml`; `npm view typescript version` → 7.0.2, dist-tags `rc`
  7.1.1-rc, `beta` 7.1.0-beta.
- `typescript@7.1.2` tarball from `npm pack` — `package.json#exports`, `dist/api/sync/api.d.ts`.
- `packages/cli/src/core/type-server.ts`, `packages/cli/src/audit/props/type-probe.ts`, `packages/cli/DECISIONS.md` and
  `packages/typescript-config/DECISIONS.md` at commit 8a1441ef5.
- `packages/di/dist/index.d.ts`, `packages/ui/dist/components/button.d.ts`, `packages/ui/src/components/button.tsx` at
  commit 8a1441ef5, built locally.
- npm registry: `typedoc` 0.28.20 (peer `typescript` 5.0.x–6.0.x), `typedoc-plugin-markdown` 4.14.1,
  `@microsoft/api-extractor` 7.60.2 (dependency `typescript` 6.0.3), `@microsoft/api-documenter` 7.30.21,
  `@microsoft/tsdoc` 0.17.1, `ts-morph` 28.0.0, `@ts-morph/common` 0.29.1, `@typescript/typescript6` 6.0.2.
- <https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/> (posted 2026-07-08).
- <https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/> (posted 2026-12-17).
- <https://github.com/TypeStrong/typedoc/issues/3098>, read through its 2026-12-04 comment.
- <https://github.com/microsoft/rushstack/issues/6033>, read through its 2026-10-02 activity.
- <https://api-extractor.com/pages/setup/generating_docs/> and <https://typedoc.org/documents/Options.Output.html>, read
  2026-12-08.

## Revisit when

- A TypeScript release renames or drops an entry point or a checker method the extractor calls.
- TypeDoc releases a version whose peer range accepts `typescript` 7 (TypeStrong/typedoc#3098 closes): its JSON and
  plugin ecosystem would then cost no second compiler, and the comparison reopens.
- API Extractor resolves microsoft/rushstack#6033 or gains several entry points per run.
- The owner supersedes the `@codefast/cli` decision on the classic `typescript` runtime, which removes the main cost of
  the third-party tools.
