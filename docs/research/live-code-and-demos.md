# Live code and demos on the rebuilt docs sites

**Status:** Adopt (reviewed 2026-12-08) — adopt typed demo files rendered as real components, with source shown from the
same file, plus build-time capture of Node and CLI output behind a `--check` mode. Don't adopt Sandpack or WebContainers
for the default demo. Wait on an editable playground until TypeScript 7.1 ships its WebAssembly build as stable.

- A demo that is a real React component in a typed `.tsx` file is the only option whose displayed code is, byte for
  byte, the code `tsc` and `oxlint` already check; `apps/web`, the site in this repo at the commit read, works this way
  through `import.meta.glob` with `?raw` [source].
- On a prerendered TanStack Start page, a real component server-renders to HTML. Its only extra cost is the component's
  own client chunk, which `<Hydrate>` or `<ClientOnly>` can defer [docs].
- Captured Node and CLI output fits the house rule that no text is kept by hand. It needs a generator, a `--check` mode
  and deterministic output: 5 of the 22 `di` examples and every CLI summary line differ from run to run [measured].
- Sandpack adds a large client bundle, runs against published npm packages instead of workspace source, does not
  type-check, and its repository has had no push since 2025-04 [measured] [source].
- WebContainers need a commercial license for production use in a for-profit setting, plus COOP/COEP headers on the page
  [docs].
- TypeScript 7.0 ships no browser build. The 7.1 RC adds an experimental `wasip1` build of about 13.6 MB gzipped, so a
  playground that type-checks with TS 7 is possible but not yet stable [source] [measured].

## Question and constraints

The docs sites are being rebuilt on TanStack Start with Vite 8; that choice is the owner's and is settled. Pages need
three kinds of live code:

1. Interactive React demos of `@codefast/ui`, `tv`, `theme` and `tracking` behaviour.
2. Node-side output shown next to its code: the `packages/di/examples/*` programs, and `@codefast/cli` run against a
   sample project.
3. Possibly an editable playground.

House rules constrain all three:

- Every sample is type-checked by native TypeScript 7 and linted by `oxlint`. One compiler is a repo-wide decision,
  [TypeScript 7 is every package's consumer floor](../../packages/typescript-config/DECISIONS.md#typescript-7-is-every-packages-consumer-floor),
  stated in root `CLAUDE.md`.
- No captured text is kept by hand: generated output comes from a command ([docs rule](../../.claude/rules/docs.md)).

## Options compared

| Criterion                         | Typed demo file + `?raw` source                  | Build-time capture + `--check`         | Sandpack                                                                   | WebContainers / StackBlitz SDK                                      | TS-in-browser playground                                                                     |
| --------------------------------- | ------------------------------------------------ | -------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Client JS added                   | The demo's own chunk only                        | None: static HTML                      | About 280 KB gzipped for `<Sandpack>` alone, plus an iframe bundler        | About 5 KB (API) or 4 KB (SDK), plus the runtime the iframe fetches | Editor, plus about 13.6 MB gzipped of `tsc.wasm`                                             |
| Server render / prerender         | Full HTML                                        | Full HTML                              | CSS only; the preview is an iframe                                         | Browser only                                                        | Browser only                                                                                 |
| Offline after load                | Yes                                              | Yes                                    | Only after its service worker caches transpilers; default host is remote   | No (inference)                                                      | Yes once the wasm is cached                                                                  |
| Shown code equals CI-checked code | Same file                                        | Same file; output checked by `--check` | No: a separate string run against the npm release                          | No: a separate project                                              | Only the starting text                                                                       |
| Type-checks with TS 7             | Yes, by repo `tsc`                               | Yes, by repo `tsc`                     | No checker shipped                                                         | Only by installing TS in the container                              | Only via the experimental 7.1 `wasip1` build                                                 |
| License / terms                   | n/a                                              | n/a                                    | Apache-2.0; bundler hosted by CodeSandbox by default                       | Commercial license for for-profit production use                    | Apache-2.0                                                                                   |
| Accessibility                     | The components' own semantics, in the page's DOM | Plain `<pre>` text                     | Iframe preview titled "Sandpack Preview"; editor keyboard trap not checked | Iframe; COEP can block third-party embeds (inference)               | Depends on editor; CodeMirror 6 leaves Tab alone by default, while Monaco is not yet checked |

Sizes are measured in the sections below. "n/a" means no third-party license or service applies.

### Typed demo files rendered as real components

- `apps/web` does this at the commit read. `registry/<component>/*.example.tsx` exports a component, and `doc.ts`
  imports the component while `highlight-source.impl.ts` loads the same file through
  `import.meta.glob(..., { query: "?raw" })`. The highlighting is server-only Shiki, so neither Shiki nor the raw text
  reaches a client chunk [source].
- These files sit inside `apps/web`'s `tsconfig.json` (`include: ["**/*.ts", "**/*.tsx"]`) and are not in
  `oxc.shared.ts` `ignorePatterns`. As a result, `pnpm check-types` and `pnpm lint` already cover every displayed demo
  [source].
- On a prerendered page, the demo renders to HTML at build time and hydrates with the rest of the route [inference].
  TanStack Start provides three ways to keep its client cost down:
  - `<Hydrate when={visible()}>` from `@tanstack/react-start` keeps the server HTML and defers hydration. By default it
    also splits the children into their own chunk, so their JavaScript is fetched later. It is marked experimental
    [docs], and its export is present in the installed `@tanstack/react-start` 1.170.0 [source].
  - `<ClientOnly fallback>` from `@tanstack/react-router` skips server rendering for browser-only UI, at the cost of the
    fallback in the prerendered HTML [docs] [source].
  - Route-level `ssr: false | 'data-only'` does the same for a whole route. Its server output is the `pendingComponent`
    [docs].
- How each library fits:
  - `ui` demos need Tailwind compiled by the site's own pipeline. The `ui` Non-goal leaves style compilation to the
    consumer, and this is the one place that works with no extra setup [inference].
  - `theme` demos need the before-paint script on a real prerendered page, which is exactly the condition its Charter
    targets [inference].
- Showing a part of the file is a string transform that can drift from what the page renders. An example is the home
  page's import-block split in `home-snippets.impl.ts`. Prefer one demo per file, shown whole [source] [inference].

### Build-time capture of Node and CLI output

- The `di` examples are Node programs under the `di` `tsconfig.json` (`include: ["**/*.ts"]`), so the repo `tsc` already
  checks them. `examples/run.mjs` runs each one with `node --import tsx/esm` and exits non-zero on failure [source].
- Measured: all 22 examples ran twice from `packages/di`, writing one text file per run into a scratch directory, and
  each pair was compared with `cmp`. All 22 exited 0. Five differed between runs [measured]:
  - `07-real-world-web-app`: request duration in `ms` from `Date.now()` in `LoggingMiddleware`.
  - `11-multi-tenant`: random user ids.
  - `12-production-microservice`: health-check timings, job ids and timestamps.
  - `13-ecommerce-platform`: ISO timestamps.
  - `14-auto-register`: order ids made from `Date.now()`.

  The other 17 matched byte for byte. A timing that rounds to the same millisecond can match by chance, so a stable pair
  proves less than a differing one [inference]. A `--check` over raw output would fail on these five.

- The CLI ends each run with `presentSummary`, which prints elapsed time as `(N.NNs)`. Colour is dropped for a non-TTY,
  for `--no-color` and for `NO_COLOR`, and every command takes `--json` [source]. To capture it, either strip the
  elapsed field or render the terminal view from `--json` [inference].
- A generator that writes committed output files, with a `--check` that writes nothing and fails on drift, matches the
  pattern the CLI already uses for exports
  ([A drift check is the command's own verdict](../../packages/cli/DECISIONS.md#a-drift-check-is-the-commands-own-verdict))
  [source].
- Where the command lives is a decision for the owner. As a `@codefast/cli` command it would have to read its policy
  from config: the CLI Non-goal rules out hardcoding one project's policy. A site-local script avoids that question
  [inference].
- Make the examples deterministic rather than masking the output after the run. Seed the ids and inject a clock, which
  is idiomatic in a DI example anyway. A post-run normalizer that rewrites ids would itself be hand-kept policy
  [inference].

### Sandpack

- `@codesandbox/sandpack-react` 2.20.0 is Apache-2.0 [docs].
  - Its dependencies include CodeMirror 6, `react-devtools-inline` and `@stitches/core`, and no `typescript`, so it
    ships no type checker [source].
  - Measured: esbuild 0.28.2 bundled `import { Sandpack }` with `--bundle --minify --format=esm`, with React external,
    to about 1.0 MB minified and about 280 KB at `gzip -9` [measured].
- On the server only CSS renders, through `getSandpackCssText()`; the preview is an iframe [docs].
- Bundling happens in an iframe served from `{version}-sandpack.codesandbox.io` unless you self-host `bundlerURL` from a
  `codesandbox-client` build [docs].
- Sandbox code resolves npm packages, so a demo of unreleased workspace source cannot run there. The demo text is a
  string separate from any file CI type-checks [inference].
- The npm package was last modified 2025-04-29, and the GitHub repository was last pushed 2025-04-24, with 164 open
  issues, per `gh api repos/codesandbox/sandpack` [measured].

### WebContainers and the StackBlitz SDK

- `@webcontainer/api` 1.6.4 is MIT on npm. However, "Licensing is required for production usage of the API in a
  commercial, for-profit setting"; prototypes are exempt and no prices are published [docs].
- The page needs `Cross-Origin-Embedder-Policy: require-corp` (or `credentialless`) and
  `Cross-Origin-Opener-Policy: same-origin` [docs]. On a CDN-served prerendered site, those headers also apply to every
  third-party script and embed on the page, including the analytics tag `tracking` loads [inference].
- `boot()` can be called only once per page [docs].
- Browser support: Chromium is supported, Firefox is alpha or beta (the page says both), and Safari is beta from 16.4 TP
  [docs].
- `@stackblitz/sdk` 1.11.1 (MIT) embeds a project hosted on stackblitz.com instead. The displayed code is a separate
  project, not the checked file [docs] [inference].

### TypeScript in the browser

- The installed `typescript` 7.0.2 is a JS shim plus a native binary per platform, from optional
  `@typescript/typescript-<os>-<arch>` packages. Its `unstable/*` API talks to that binary over a child process. It
  ships no `.wasm` [source].
- TypeScript 7.1 RC (`7.1.1-rc`, announced 2026-12-04, stable expected within two weeks) adds experimental `wasip1`
  support [docs]:
  - `@typescript/typescript-wasip1-wasm` carries `lib/tsc.wasm`, and `typescript/wasm` exposes `instantiateWasm` and a
    `WasmTransport` with an in-memory file system. The README warns that its layout "may change without notice" and
    requires exactly matching versions of both packages [source].
  - Measured: `tsc.wasm` is 53,575,187 bytes and 13,583,297 bytes at `gzip -9` [measured]. The transport source uses no
    `SharedArrayBuffer`, so cross-origin isolation should not be needed [source].
- The JS-based checkers do not use TS 7 [source]:
  - `monaco-editor` 0.58.0 bundles TypeScript 5.9 (`versionMajorMinor = "5.9"`).
  - `twoslash` 0.3.9 peers on `typescript ^5.5.0 || ^6.0.0`.

  Either would add a second compiler, against the one-TypeScript rule.

## Recommendation

1. **Demos.** Every browser demo is a component in its own typed `.tsx` file in `packages/<pkg>/docs/demos/`, inside
   that package's `tsconfig`, shown whole from the same file and highlighted by Shiki at build time. Wrap demos below
   the fold in `<Hydrate when={visible()}>`, and use `<ClientOnly>` only for demos that cannot render on the server
   [inference from the sections above].
2. **Node and CLI output.** Node examples stay in `examples/`. A generator runs each example or CLI scenario and writes
   its output next to the source, as a Generated-zone file, and its `--check` mode joins CI. Make the five
   non-deterministic examples deterministic first, and capture the CLI from `--json` or with the elapsed time stripped
   [inference from the measured drift].
3. **Playground.** None for now. If one is wanted after 7.1 is stable, build it on `typescript/wasm` with CodeMirror 6,
   load it lazily under `ssr: false` on its own route, and seed it from the same typed demo files [inference].

## Sources

- Repo at `8a1441ef5`:
  - [`apps/web/src/registry/_core/highlight-source.impl.ts`](https://github.com/codefastlabs/codefast/blob/8a1441ef5d33222d79f9284efeee3849cbafd0c6/apps/web/src/registry/_core/highlight-source.impl.ts)
  - `apps/web/src/registry/tabs/*`
  - `apps/web/src/features/home/lib/home-snippets.impl.ts`
  - `apps/web/tsconfig.json`
  - `oxc.shared.ts`
  - [`packages/di/examples/run.mjs`](../../packages/di/examples/run.mjs)
  - `packages/di/examples/README.md`
  - `packages/di/tsconfig.json`
  - `packages/cli/src/core/report.ts`
  - `packages/cli/src/core/style.ts`
  - `packages/cli/src/core/command.ts`
  - The `DECISIONS.md` Charter and Non-goals of `ui`, `di`, `cli`, `tv`, `theme`, `tracking` and `typescript-config`
- Catalog pins in `pnpm-workspace.yaml`: `typescript ^7.0.2`, `@tanstack/react-start ^1.170.0`,
  `@tanstack/react-router ^1.170.46`, `react ^19.3.1`, `shiki ^4.6.0`, `vite ^8.4.0`.
  - `npm view` reported: typescript `latest` 7.0.2, `rc` 7.1.1-rc, `next` 7.2.0-dev.20261207.1; `@tanstack/react-start`
    1.170.1; `@tanstack/react-router` 1.171.0.
  - Installed `apps/web/node_modules/@tanstack/react-start` 1.170.0, matching the lockfile.
    `npm view @tanstack/react-start@1.170.0 exports` lists `./hydration`.
- Installed `node_modules/.pnpm/typescript@7.0.2` (`package.json`, `lib/getExePath.js`, `dist/api/*`) and
  `@typescript+typescript-darwin-arm64@7.0.2`.
- Packed in scratch: `typescript@7.1.1-rc` (`dist/wasm/*`), `@typescript/typescript-wasip1-wasm@7.1.1-rc` (README,
  `package.json`, `lib/tsc.wasm`), `monaco-editor@0.58.0`.
- `npm view` versions and licenses: `@codesandbox/sandpack-react` 2.20.0, `@codesandbox/sandpack-client` 2.19.8,
  `@webcontainer/api` 1.6.4, `@stackblitz/sdk` 1.11.1, `@typescript/vfs` 1.6.6, `twoslash` 0.3.9, `@shikijs/twoslash`
  4.6.1, `@codemirror/view` 6.44.2, `@tailwindcss/browser` 4.3.5.
- <https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-rc/> (read 2026-12-08)
- <https://github.com/microsoft/typescript-go/discussions/458>
- <https://webcontainers.io/enterprise>, <https://webcontainers.io/guides/configuring-headers>,
  <https://webcontainers.io/guides/browser-support>, <https://webcontainers.io/guides/quickstart> (read 2026-12-08)
- <https://sandpack.codesandbox.io/docs/guides/ssr>, <https://sandpack.codesandbox.io/docs/guides/hosting-the-bundler>
  (read 2026-12-08)
- TanStack Start docs from <https://tanstack.com/start/latest/llms.txt> (read 2026-12-08): `selective-ssr.md`,
  `deferred-hydration.md`, `hydration-errors.md`, `static-prerendering.md` under `/docs/framework/react/guide/`.
- <https://codemirror.net/examples/tab/>
- Measurements (scratch directory, not committed):
  - esbuild 0.28.2: `esbuild <entry> --bundle --minify --format=esm --platform=browser`, with React external, then
    `gzip -9c | wc -c`.
  - `node --import tsx/esm examples/<n>/main.ts`, run twice for each of the 22 examples and compared with `cmp`.

## Revisit when

- TypeScript 7.1 ships as stable, and `typescript/wasm` or `@typescript/typescript-wasip1-wasm` drops its experimental
  warning. That would reopen the playground, which is the Wait part of this verdict.
- Deferred hydration (`<Hydrate>`) loses its experimental label in `@tanstack/react-start`, or changes its API.
- Sandpack publishes a new release or ships a TypeScript 7 checker, or StackBlitz changes the WebContainers license
  terms.
- A `twoslash` release peers on `typescript ^7`. Hover types in static code blocks would then need no second compiler.
