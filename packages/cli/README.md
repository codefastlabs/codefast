# @codefast/cli

CLI for TypeScript packages: generates `exports`, slims the tarball at publish, stamps `@since` and audits conventions.

[![npm version](https://img.shields.io/npm/v/@codefast/cli)](https://www.npmjs.com/package/@codefast/cli)
[![license](https://img.shields.io/npm/l/@codefast/cli)](./LICENSE)

**Documentation:** [cli.codefastlabs.com](https://cli.codefastlabs.com) —
[your first run](https://cli.codefastlabs.com/guides/tutorials/first-run), [guides](https://cli.codefastlabs.com/guides)
and [every command and flag](https://cli.codefastlabs.com/commands).

`codefast` does the chores that come with publishing TypeScript packages, and lets CI hold a rule that a review would
have to remember. It works in a pnpm workspace or a single package, and needs no config.

- **`exports` from the build.** `exports:generate` writes `package.json#exports` from `dist/`. With `--check`, CI fails
  when the two have come apart.
- **A slim tarball.** `publish:prepare` takes sources, scripts and dev dependencies out, right before you publish.
- **`@since` that is always right.** `since:stamp` writes the version of the release into the doc comments that lack
  one.
- **Audits for what a linter does not see:** links between documents that lead nowhere, a promise about Node that a
  dependency breaks, an export that the tarball does not hold, imports against your layers. A few hold a house style,
  and each can be turned off.
- **One report for all.** Every command prints its findings at `file:line`, or one JSON document with `--json`, and its
  exit code tells a fault in the code from a fault in the call.

It is no general linter, so keep yours. A workspace is what `pnpm-workspace.yaml` says it is; those of npm and Yarn are
not read. A config in JavaScript or TypeScript runs when it is loaded, so use the CLI only in repositories you trust.

## Installation

```bash
pnpm add -D @codefast/cli
# npm install -D @codefast/cli
```

It needs Node.js 26 or later. `typescript` is an optional peer: `audit:props` asks it about types, and it checks a
config that you write in TypeScript. To try the CLI without installing it, run `pnpm dlx @codefast/cli audit`.

## Quick start

```bash
pnpm exec codefast audit                      # every audit, in one report
pnpm exec codefast exports:generate --check   # fails when `exports` does not match the build
```

Every command works without a config. To change a default, add one at the root of the project:

```ts
// Optional — every command works with no config.
import type { CodefastConfig } from "@codefast/cli";

export default {
  exports: {
    "@acme/ui": { strip: "./components/" },
    "@apps/*": false,
  },
  since: { "@apps/*": false },
  audit: {
    imports: {
      rules: [{ module: "react", ban: ["namespace", "default"], message: "Import React by name" }],
    },
    props: false,
  },
  // Runs after any command wrote files, with their absolute paths.
  afterWrite: ({ command, files }) => {
    console.log(`${command} wrote ${String(files.length)} files`);
  },
} satisfies CodefastConfig;
```

## Guides

- [Run your first audit](https://cli.codefastlabs.com/guides/tutorials/first-run), and gate CI on it
- [Keep `exports` in step with the build](https://cli.codefastlabs.com/guides/how-to/generate-exports)
- [Prepare a package for publishing](https://cli.codefastlabs.com/guides/how-to/prepare-a-release)
- [What each audit looks for](https://cli.codefastlabs.com/guides/explanation/what-each-audit-looks-for), and how to
  keep a line as it is
- [Configure the CLI](https://cli.codefastlabs.com/guides/how-to/configure-the-cli)
- [Read JSON output and exit codes](https://cli.codefastlabs.com/guides/how-to/read-json-output-and-exit-codes) from a
  script, or [run the CLI in your own process](https://cli.codefastlabs.com/api)

A coding agent can start from [`llms.txt`](https://cli.codefastlabs.com/llms.txt), which lists every guide as Markdown.

## Versions

While the package is on `0.x`, breaking changes ship as minor versions. The default caret range stays inside the minor
you install, so none arrives unasked; read the [changelog](./CHANGELOG.md) before you move to the next.

## Behind the package

- [Decisions](./DECISIONS.md): why the package exists, and the choices that shape it
- [Architecture](./ARCHITECTURE.md): the model that every command shares, and where each part is
- [This repository's config](../../codefast.config.js), a longer example that is in daily use
- [Contributing](../../CONTRIBUTING.md): how to set up the repository, test and propose a change

## License

[MIT](./LICENSE)
