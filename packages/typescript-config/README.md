# @codefast/typescript-config

Strict, bundler-first tsconfig presets for libraries, React and Next.js.

[![npm version](https://img.shields.io/npm/v/@codefast/typescript-config)](https://www.npmjs.com/package/@codefast/typescript-config)
[![license](https://img.shields.io/npm/l/@codefast/typescript-config)](./LICENSE)

**Documentation:** [typescript-config.codefastlabs.com](https://typescript-config.codefastlabs.com) —
[get started](https://typescript-config.codefastlabs.com/guides/tutorials/get-started),
[guides](https://typescript-config.codefastlabs.com/guides) and
[every option of every preset](https://typescript-config.codefastlabs.com/presets).

A preset is a `tsconfig` file that you extend. All of them share one strict baseline, and each knows only what is there
where your code runs.

- **Strict where it pays.** Beside `strict`, an entry of a list may be missing until you have looked, and an optional
  property takes `undefined` only when its type says so.
- **What your runtime lacks is a type error.** `lib` and `target` stop at the newest edition of JavaScript that every
  [supported runtime](../../SUPPORT.md) has. `library.json` knows no `document`, and no preset knows `process` until you
  say that the code runs on Node.
- **Made for bundlers.** Modules resolve through `exports` and `imports`, the way Vite and esbuild do it.
- **Type checks, or builds.** A preset only checks. For a library, one more file on top writes JavaScript and
  declarations with plain `tsc`.

They are not for you if you compile with TypeScript 6, publish CommonJS, or have a Next.js app older than 16.3.

## Installation

```bash
pnpm add -D @codefast/typescript-config
# npm install -D @codefast/typescript-config
```

It needs TypeScript 7 or later, which is a peer.

## Quick start

Extend the preset that fits where the code runs. This `tsconfig.json` is for a package that runs anywhere:

```json
{
  "extends": "@codefast/typescript-config/library.json",
  "include": ["src"]
}
```

| Preset                                                                                   | For                                                                 |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| [`library.json`](https://typescript-config.codefastlabs.com/presets/library)             | A package that runs anywhere, or on Node with `types: ["node"]`     |
| [`react.json`](https://typescript-config.codefastlabs.com/presets/react)                 | A React app or component library                                    |
| [`next.json`](https://typescript-config.codefastlabs.com/presets/next)                   | A Next.js app                                                       |
| [`base.json`](https://typescript-config.codefastlabs.com/presets/base)                   | Anything else in a browser; the others extend it                    |
| [`library-build.json`](https://typescript-config.codefastlabs.com/presets/library-build) | The build of a library, on top of the `tsconfig.json` you work with |

What you set yourself always wins over the preset. Keep `.json` in the name: the package has no shorter one.

## Guides

- [Get started](https://typescript-config.codefastlabs.com/guides/tutorials/get-started), and see a preset catch a
  mistake
- [Pick a preset](https://typescript-config.codefastlabs.com/guides/how-to/pick-a-preset) for the kind of project you
  have
- [Build a library](https://typescript-config.codefastlabs.com/guides/how-to/build-a-library) with `tsc`
- [Set up a Next.js app](https://typescript-config.codefastlabs.com/guides/how-to/set-up-a-nextjs-app)
- [How the presets extend each other](https://typescript-config.codefastlabs.com/guides/explanation/how-the-presets-extend-each-other)

A coding agent can start from [`llms.txt`](https://typescript-config.codefastlabs.com/llms.txt), which lists every guide
as Markdown.

## Versions

While the package is on `0.x`, breaking changes ship as minor versions. The default caret range stays inside the minor
you install, so none arrives unasked; read the [changelog](./CHANGELOG.md) before you move to the next.

## Behind the package

- [Decisions](./DECISIONS.md): why each option is what it is
- [Contributing](../../CONTRIBUTING.md): how to set up the repository, test and propose a change

## License

[MIT](./LICENSE)
