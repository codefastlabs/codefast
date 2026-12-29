# @codefast/typescript-config

Strict, bundler-first tsconfig presets for libraries, React and Next.js.

[![npm version](https://img.shields.io/npm/v/@codefast/typescript-config)](https://www.npmjs.com/package/@codefast/typescript-config)
[![license](https://img.shields.io/npm/l/@codefast/typescript-config)](./LICENSE)

**Documentation:** [typescript-config.codefastlabs.com](https://typescript-config.codefastlabs.com) —
[get started](https://typescript-config.codefastlabs.com/guides/tutorials/get-started),
[guides](https://typescript-config.codefastlabs.com/guides) and
[every option of every preset](https://typescript-config.codefastlabs.com/presets).

Extend the preset that fits your project, then override anything you need locally. The presets are plain JSON `tsconfig`
files that hold one strict baseline to the runtimes the code ships to ([why](./DECISIONS.md#charter)).

- **Strict by default.** Every preset inherits its strictness from `base.json` —
  [the options](#notable-compiler-options) are below.
- **Bundler-first.** An ESNext `module` with `moduleResolution: "bundler"`, so `exports` and `imports` maps resolve the
  way Vite, esbuild, and friends resolve them.
- **`lib` and `target` match the runtime floors**: both are `ES2025`, the newest edition that Node 26 and the browser
  floor both ship ([support policy](../../SUPPORT.md)). A builtin newer than that, such as `Map.prototype.getOrInsert`,
  is a type error here rather than a runtime crash on the floor.
- **Ambient types follow the runtime.** No preset loads `@types/node` or lists `ESNext.Disposable`; a program that runs
  on Node adds `types: ["node"]` ([why](./DECISIONS.md#a-build-loads-only-its-runtimes-ambient-types)).
- **Type-check only.** The presets set `noEmit`; a separate build overlay turns on emit and `.d.ts` generation.

## Installation

```bash
pnpm add -D @codefast/typescript-config
# npm install -D @codefast/typescript-config
# yarn add -D @codefast/typescript-config
```

The `typescript` peer and the Node.js floor are declared in [`package.json`](./package.json) (`peerDependencies`,
`engines.node`); the TypeScript floor is the compiler the presets are checked against
([why](./DECISIONS.md#typescript-7-is-every-packages-consumer-floor)). While the package is on `0.x`, breaking changes
ship as minor versions. The default caret range stays inside the minor you install, so none arrives unasked; read the
[changelog](./CHANGELOG.md) before you move to the next.

## Quick start

Extend the preset that matches your project in `tsconfig.json`. Keep the `.json` extension — the package exports the
full file names only.

```json
{
  "extends": "@codefast/typescript-config/base.json",
  "include": ["src"]
}
```

Options you set locally always win, so adjusting a preset takes one line — here, a package that runs on Node:

```json
{
  "extends": "@codefast/typescript-config/library.json",
  "compilerOptions": {
    "types": ["node"]
  }
}
```

## Presets

| Preset               | Extends     | Purpose                                                                                                                                                                                           |
| -------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `base.json`          | —           | Strict, bundler-first baseline: ES2025 target, ESNext module, DOM + ES2025 libs, type-check only.                                                                                                 |
| `library.json`       | `base.json` | Headless packages: `lib` is `ES2025` only, so relying on a browser global is a type error. A package that runs on Node adds `types: ["node"]`.                                                    |
| `react.json`         | `base.json` | React with the automatic JSX runtime (`jsx: "react-jsx"`) — components need no `React` import.                                                                                                    |
| `next.json`          | `base.json` | Next.js apps: `jsx: "preserve"`, `incremental` builds, and the `next` TypeScript plugin.                                                                                                          |
| `library-build.json` | (overlay)   | Build-emit overrides for a build config: `noEmit: false`, `declaration` + `isolatedDeclarations`, declaration and source maps, and `types: []`, so test-only ambient types stay out of the build. |

### Choosing a preset

A publishable package with no browser coupling, which runs wherever JavaScript runs:

```json
{
  "extends": "@codefast/typescript-config/library.json",
  "include": ["src"]
}
```

A package or CLI that runs on Node:

```json
{
  "extends": "@codefast/typescript-config/library.json",
  "compilerOptions": {
    "types": ["node"]
  },
  "include": ["src"]
}
```

A React app or component library:

```json
{
  "extends": "@codefast/typescript-config/react.json",
  "include": ["src"]
}
```

A Next.js app:

```json
{
  "extends": "@codefast/typescript-config/next.json",
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx"]
}
```

Next.js 16.3 and later type-check with TypeScript 7 through its `tsc` CLI (`experimental.useTypeScriptCli`, on by
default).

### Building with `tsc`

`library-build.json` is an overlay, not a standalone preset. It carries only the emit options, so layer it over your
development config in a separate `tsconfig.build.json`. List both in `extends` to keep the strictness from
`library.json` and add `.d.ts` emit on top:

```json
{
  "extends": ["./tsconfig.json", "@codefast/typescript-config/library-build.json"],
  "compilerOptions": {
    "rootDir": "./src",
    "outDir": "./dist"
  },
  "include": ["src/**/*.ts"],
  "exclude": ["src/**/*.test.ts"]
}
```

Then `tsc -p tsconfig.build.json` emits `.js`, `.d.ts`, and their maps into `dist/`. `isolatedDeclarations` requires an
explicit type annotation on every export, which is what lets declarations be produced file by file.

The overlay sets `types: []`, so the test types your development config loads (`vitest/globals`, for example) stay out
of the build. A package that runs on Node sets `types: ["node"]` again in its `tsconfig.build.json`. A browser or
universal package leaves it empty, so a Node global in its source fails the build.

## Notable compiler options

Every preset inherits its strictness from `base.json`:

- `strict` — the full strict family (`strictNullChecks`, `noImplicitAny`, and friends).
- `noUncheckedIndexedAccess` — indexed access is typed `T | undefined`, forcing explicit handling.
- `noImplicitOverride` — a method that overrides a base-class member must say `override`.
- `exactOptionalPropertyTypes` — an optional property cannot be assigned `undefined` unless its type says so: a prop
  that may receive an explicit `undefined` is typed `?: T | undefined`.
- `verbatimModuleSyntax` — type-only imports must be written `import type`, so a transpiler can drop them without type
  information.
- `isolatedModules` + `moduleDetection: "force"` — every file is a module and must transpile in isolation, as bundlers
  require.
- `module: "ESNext"` + `moduleResolution: "bundler"` — modern ESM with bundler-style `exports`/`imports` resolution.
- `noEmit` — presets type-check only; emitting is your bundler's job, or `library-build.json`'s when `tsc` builds for
  you.
- `forceConsistentCasingInFileNames` — catches import-path casing mismatches before they break case-sensitive CI.
- `skipLibCheck`, `esModuleInterop`, `resolveJsonModule` — pragmatic defaults for consuming third-party packages and
  JSON.

## Documentation

- [typescript-config.codefastlabs.com](https://typescript-config.codefastlabs.com) — guides, a preset picker and every
  option of every preset.
- [`DECISIONS.md`](./DECISIONS.md) — why the presets are shaped this way, including the repo-wide subpath-import rules.
- [`CHANGELOG.md`](./CHANGELOG.md) — release history.

## Contributing

The package is developed in the [codefast monorepo](https://github.com/codefastlabs/codefast); the repo-wide
[contributing guide](../../CONTRIBUTING.md) covers setup, the test taxonomy, and the release flow.

## License

Released under the [MIT License](./LICENSE).
