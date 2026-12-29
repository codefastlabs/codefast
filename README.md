<p align="center">
  <a href="https://codefastlabs.com"><img src="apps/hub/public/brand/readme-banner.png" alt="Codefast Labs" width="960"></a>
</p>

<p align="center">
  Open-source TypeScript packages for React 19 products, published under <code>@codefast</code>.<br/>
  Components, variant styling, appearance management, consent-gated tracking, dependency injection, and the tooling that ties them together.
</p>

<p align="center">
  <a href="https://codefastlabs.com"><strong>codefastlabs.com</strong></a> — documentation, live previews, and copy-ready source
</p>

<p align="center">
  <a href="https://github.com/codefastlabs/codefast/actions/workflows/release.yml"><img src="https://github.com/codefastlabs/codefast/actions/workflows/release.yml/badge.svg?branch=main" alt="Release"></a>
  <a href="https://codecov.io/gh/codefastlabs/codefast"><img src="https://img.shields.io/codecov/c/github/codefastlabs/codefast" alt="Test Coverage"></a>
  <a href="https://www.npmjs.com/package/@codefast/di"><img src="https://img.shields.io/npm/v/@codefast/di" alt="NPM Version"></a>
  <a href="https://www.npmjs.com/package/@codefast/di"><img src="https://img.shields.io/npm/dm/@codefast/di" alt="NPM Downloads"></a>
  <a href="https://github.com/codefastlabs/codefast/blob/main/LICENSE"><img src="https://img.shields.io/github/license/codefastlabs/codefast" alt="License"></a>
</p>

<p align="center">
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-blue" alt="React"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-strict-blue" alt="TypeScript"></a>
  <a href="https://www.radix-ui.com/primitives"><img src="https://img.shields.io/badge/Radix_UI-primitives-blue" alt="Radix UI"></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?logo=tailwind-css&logoColor=white" alt="Tailwind CSS"></a>
  <a href="https://tanstack.com/start"><img src="https://img.shields.io/badge/TanStack_Start-1-orange" alt="TanStack Start"></a>
</p>

---

This monorepo publishes the `@codefast/*` packages — a family of small, strictly typed libraries for building React 19
products. The flagship is [`@codefast/di`](packages/di): type-safe, zero-dependency dependency injection on standard
decorators — typed tokens, scopes, modules, introspection — with [`@codefast/di-testing`](packages/di-testing) as its
auto-mocking test bed. Around it sit the packages a product reaches for next — accessible components built on Radix UI
primitives and Tailwind CSS 4, a type-safe variant API, appearance management, consent-gated event tracking, and the
shared TypeScript configuration and CLI that keep the repo consistent.

**[codefastlabs.com](https://codefastlabs.com)** leads to the documentation of every package. Each has a site of its own
at `https://<package>.codefastlabs.com`, with guides, examples in copy-ready source and a reference; its specification,
decisions and architecture notes stay here, beside the code.

## Packages

| Package                                                     | Documentation                                                                    | What it is                                                                                                             |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| [`@codefast/di`](packages/di)                               | [di.codefastlabs.com](https://di.codefastlabs.com)                               | Type-safe, zero-dependency dependency injection for TypeScript, on standard decorators — the flagship                  |
| [`@codefast/di-testing`](packages/di-testing)               | [di-testing.codefastlabs.com](https://di-testing.codefastlabs.com)               | Auto-mocking for `@codefast/di`: unit-test a class with every collaborator mocked, or keep the ones you choose real    |
| [`@codefast/ui`](packages/ui)                               | [ui.codefastlabs.com](https://ui.codefastlabs.com)                               | Accessible React components on Radix UI and Tailwind CSS 4, imported one by one and themed in plain CSS                |
| [`@codefast/tv`](packages/tv)                               | [tv.codefastlabs.com](https://tv.codefastlabs.com)                               | Typed variant styling for Tailwind CSS: a faster drop-in replacement for `tailwind-variants`                           |
| [`@codefast/theme`](packages/theme)                         | [theme.codefastlabs.com](https://theme.codefastlabs.com)                         | Dark mode for React 19: light, dark or automatic, with no flash on load and in sync across tabs                        |
| [`@codefast/tracking`](packages/tracking)                   | [tracking.codefastlabs.com](https://tracking.codefastlabs.com)                   | Typed analytics events for TanStack Start that are sent only when the visitor's consent allows                         |
| [`@codefast/cli`](packages/cli)                             | [cli.codefastlabs.com](https://cli.codefastlabs.com)                             | CLI for TypeScript packages: generates `exports`, slims the tarball at publish, stamps `@since` and audits conventions |
| [`@codefast/typescript-config`](packages/typescript-config) | [typescript-config.codefastlabs.com](https://typescript-config.codefastlabs.com) | Strict, bundler-first tsconfig presets for libraries, React and Next.js                                                |

## Quick start

The flagship package is the fastest way in. Install it:

```bash
pnpm add @codefast/di
```

Describe how each service is built once, then ask the container for it by a typed key:

```ts
import { Container, injectable, token } from "@codefast/di";

interface Logger {
  info(message: string): void;
}

const LoggerToken = token<Logger>("app:Logger");

@injectable([LoggerToken])
class CheckoutService {
  constructor(private readonly logger: Logger) {}

  complete(orderId: string): void {
    this.logger.info(`Order ${orderId} completed`);
  }
}

const container = Container.create();

container.bind(LoggerToken).toConstantValue({
  info: (message) => console.log(message),
});
container.bind(CheckoutService).toSelf();

container.resolve(CheckoutService).complete("ORD-1001");
```

`@codefast/di` requires Node.js 26 or later and TypeScript 7 or later with standard decorators — no `reflect-metadata`,
no `experimentalDecorators`. Its guides, examples and API reference are at
[di.codefastlabs.com](https://di.codefastlabs.com).

## Status: 0.x, versioned per package

Every package is on **0.x**, and each one moves on its own version track: releasing one leaves the others where they
are, so a version number describes the package that carries it. A 1.0 is a per-package call, taken when that package's
API is worth committing to — none is scheduled, and none is ruled out.

While a package is on 0.x, **breaking changes ship as minor versions**. The caret range npm installs by default keeps
you inside the current minor, so one never arrives unasked; read the
[release notes](https://github.com/codefastlabs/codefast/releases) before you widen it. Install the default `latest`;
the documentation sites follow `main`, so a page can describe a change before the release that ships it.

Feedback is welcome at any stage: if a name is confusing, a prop feels awkward, or a component is missing,
[open an issue](https://github.com/codefastlabs/codefast/issues/new) or
[start a discussion](https://github.com/codefastlabs/codefast/discussions).

## Repository layout

The workspace is laid out by audience: who consumes a directory decides where it lives.

| Path                        | Role                                                                                                                                                 |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`apps/`](apps)             | The deployed sites (TanStack Start): the hub at codefastlabs.com and one docs site per package                                                       |
| [`packages/`](packages)     | The published `@codefast/*` libraries — nothing else lives here                                                                                      |
| [`internal/`](internal)     | Private workspace packages consumed only inside the repo (the benchmark harness, the docs-site pipeline `docs-*`, its `site-check`); never published |
| [`benchmarks/`](benchmarks) | Benchmark suites comparing `@codefast/*` against upstream libraries (`pnpm bench`)                                                                   |
| [`docs/`](docs)             | Repo-level documents that belong to no package                                                                                                       |

A new package starts in `internal/` and moves to `packages/` when it is published.

## Development

### Prerequisites

- **Node.js** ≥ 26 ([why](SUPPORT.md#nodejs))
- **pnpm** 12 (pinned via `packageManager`)

### Setup

```bash
git clone https://github.com/codefastlabs/codefast.git
cd codefast
pnpm install
pnpm dev              # start every app's dev server, from package source
```

### Scripts

| Command                | Description                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`             | Start every app's dev server from package source; no build needed                                                               |
| `pnpm build:packages`  | Build every library workspace, `packages/*` and `internal/*` (run after editing any package source)                             |
| `pnpm check-types`     | Type-check the whole repo with native `tsc --noEmit`                                                                            |
| `pnpm check`           | Type check + format check + knip + docs capture check, then lint once the builds it reads exist (no fixes)                      |
| `pnpm check:fix`       | Build the packages, then lint with `--fix` + format write                                                                       |
| `pnpm test`            | Run every test category across the monorepo                                                                                     |
| `pnpm test:unit`       | Run only the unit category (`test:integration`, `test:e2e`, `test:type` too)                                                    |
| `pnpm test:coverage`   | Run tests with coverage reports                                                                                                 |
| `pnpm verify`          | Full gate: build, lint, format, type check, tests with coverage, knip, docs capture and benchmark checks, audits, exports check |
| `pnpm bench`           | Run the benchmark suites                                                                                                        |
| `pnpm cli:audit`       | Run every source audit (links, comments, imports, layers, …) in one report — what CI runs                                       |
| `pnpm site-check`      | Build the docs sites and open every page in Chrome (`pnpm --filter @apps/<site> site-check [page…]` for one)                    |
| `pnpm cli:audit:links` | Check every Markdown link and anchor in the repo                                                                                |
| `pnpm release`         | Add a changeset for a package change                                                                                            |

Linting and formatting run on [Oxc](https://oxc.rs) (Oxlint + Oxfmt). Native
[TypeScript 7](https://www.typescriptlang.org) (`tsc`) handles both type checking and library builds, emitting `.js` and
`.d.ts` per file with no bundler; [Vite](https://vite.dev) (Rolldown) bundles only the browser apps. Tests follow a
strict category taxonomy — see [TESTING.md](TESTING.md).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before your first change: the toolchain is deliberately non-standard, and the
test taxonomy ([TESTING.md](TESTING.md)) and comment rules are enforced by CI. In short: fork, `pnpm install`,
`pnpm build:packages`, make the change with tests, run `pnpm verify`, add a changeset (`pnpm release`) when a published
package changes, commit following [Conventional Commits](https://www.conventionalcommits.org/), and open a pull request.
Versioning and releases are managed with [Changesets](https://github.com/changesets/changesets).

Found a problem? Use the [issue templates](https://github.com/codefastlabs/codefast/issues/new/choose). Participation is
governed by the [Code of Conduct](CODE_OF_CONDUCT.md).

## Security

Report vulnerabilities privately — see [SECURITY.md](SECURITY.md). Do not open a public issue.

## License

[MIT](LICENSE)
