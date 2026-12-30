# Contributing to Codefast

Thanks for helping out. This file is the repo-wide workflow; `@codefast/di` adds its own checklist in
[packages/di/CONTRIBUTING.md](packages/di/CONTRIBUTING.md). The house rules — toolchain, imports, comments, naming,
component conventions — are in [CLAUDE.md](CLAUDE.md), written for agents and humans alike.

Participation is governed by the [Code of Conduct](CODE_OF_CONDUCT.md).

Every package is on **0.x** and versions independently; while a package is on 0.x its breaking changes ship as minor
versions, so feedback on a name or a shape is worth raising whenever you hit it.

## Setup

Node ≥ 24.15 ([why](SUPPORT.md#nodejs)) and pnpm 12, pinned via `packageManager`.

```bash
git clone https://github.com/codefastlabs/codefast.git
cd codefast
pnpm install
pnpm build:packages
```

Run `pnpm build:packages` again after editing any package source: the production builds of the sites, the benchmarks and
Oxlint's type-aware rules read the built `dist/`. A dev server does not. It runs from source.

The toolchain is not the usual one: lint and format are [Oxc](https://oxc.rs) (`oxlint`, `oxfmt`), not ESLint/Prettier,
and native [TypeScript 7](https://www.typescriptlang.org) both type-checks and builds every package with no bundler.
[CLAUDE.md](CLAUDE.md#toolchain-non-standard--read-before-assuming) lists the rest.

### Where things are

Who uses a folder decides where it is.

| Path                        | Holds                                                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------- |
| [`apps/`](apps)             | The sites: the hub at codefastlabs.com, and one for each package                            |
| [`packages/`](packages)     | The published `@codefast/*` packages, and nothing else                                      |
| [`internal/`](internal)     | Private packages that only this repository uses, such as the benchmark harness and `docs-*` |
| [`benchmarks/`](benchmarks) | Suites that run a package against the libraries it is compared with                         |
| [`docs/`](docs)             | Documents that belong to no package                                                         |

A new package starts in `internal/` and moves to `packages/` when it is published.

### Commands

| Command               | What it does                                                                                             |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| `pnpm dev`            | Starts every site from package source                                                                    |
| `pnpm build:packages` | Builds `packages/*` and `internal/*`                                                                     |
| `pnpm check`          | Type check, format, Knip and the docs capture, then lint; fixes nothing                                  |
| `pnpm check:fix`      | Builds the packages, then fixes lint and format                                                          |
| `pnpm test`           | Every test; `test:unit`, `test:integration`, `test:e2e` and `test:type` run one category                 |
| `pnpm test:coverage`  | Every test, with coverage                                                                                |
| `pnpm cli:audit`      | Every audit of the source and the docs in one report; `pnpm cli:audit:links` is the one for links        |
| `pnpm site-check`     | Builds the sites and opens every page in Chrome; `pnpm --filter @apps/<site> site-check [page…]` for one |
| `pnpm bench`          | The benchmark suites                                                                                     |
| `pnpm release`        | Adds [a changeset](#changesets)                                                                          |
| `pnpm verify`         | [The gate](#the-gate-before-you-open-a-pr) before a pull request                                         |

## Writing the change

- **No speculative features.** Every new public API needs a real call site.
- **Name public API by the rubric** in [.claude/rules/tsdoc-and-api.md](.claude/rules/tsdoc-and-api.md#api-naming): name
  by role, nouns for properties, verbs for side effects, hooks take `XxxOptions` and return `XxxResult`, and names
  locked by an upstream contract stay verbatim.
- **Comments are TSDoc, three lines at most**, with no numbers and no history; the full rules are in
  [.claude/rules/tsdoc-and-api.md](.claude/rules/tsdoc-and-api.md#comments-tsdoc). Never hand-write an `@since` tag —
  `codefast since:stamp` adds it at release.
- **`package.json#exports` is generated** from `dist/`, never hand-edited. After adding, moving or renaming a module:

  ```bash
  pnpm --filter <package> build          # exports:generate reads dist/
  pnpm cli:exports:generate --dry-run    # review the diff
  pnpm cli:exports:generate              # write it
  ```

  `@codefast/tv` and the docs packages (`internal/docs-*`) list theirs by hand. In a docs package only a module that a
  site or another package imports has an entry; write `"./x": {}`, and the command fills it in.

## Changing a docs site

`docs/` below is the folder of the site's package, `packages/<pkg>/docs/`; the hub's is `apps/hub/docs/`.

| To change                                 | Go to                                                                                                                                                                                                                  |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A page                                    | `docs/en/`, and the same path in the folder of each language that has it                                                                                                                                               |
| The order of pages, or a folder's title   | The `meta.json` beside them: the order in `docs/en/` alone, a title in each language                                                                                                                                   |
| A demo                                    | `docs/demos/`, which every language shares                                                                                                                                                                             |
| The API reference                         | The TSDoc in the package's `src/`; `docs/api.json` groups the exports into pages                                                                                                                                       |
| A word of the header, a button or a label | `internal/docs-shell/src/messages/<language>.ts`                                                                                                                                                                       |
| How a page looks or works                 | `internal/docs-shell/src/`, [a folder for each subject](internal/docs-shell/DECISIONS.md#the-shells-modules-are-sorted-by-subject)                                                                                     |
| A tag that pages are written with         | `internal/docs-content/src/vocabulary.ts` for what it takes, `internal/docs-shell/src/tags/` for how it is drawn; a new one [has to be worth it](internal/docs-shell/DECISIONS.md#what-one-site-needs-is-a-page-first) |
| The picture in the README of `ui`         | `pnpm --filter @apps/ui generate:picture`, which draws it again after a change to how its card looks                                                                                                                   |
| The languages                             | `internal/docs-shell/src/messages/languages.ts`, which says what a language needs; a site ships it from its first page in `docs/<language>/` on                                                                        |
| The sites                                 | [Opening a site](#opening-a-site), for a package that has none                                                                                                                                                         |

A missing word fails `pnpm check-types`, an import against the order of the folders `pnpm cli:audit:layers`, and a page
or a translation in the wrong place the tests of `internal/docs-shell`. Each names the file.

### Opening a site

A package's site is an app that draws the package's `docs/` with `internal/docs-shell`. `<pkg>` below is the package's
folder under `packages/`, and the name of its site everywhere.

1. **Write the pages.** A site needs a home, `packages/<pkg>/docs/en/index.mdx`, and a guide, with a `meta.json` in each
   folder. What else `docs/` holds
   [gives the site its tabs](internal/docs-shell/DECISIONS.md#a-packages-folder-sets-up-its-site).
2. **Copy a site.** Copy `apps/di-testing`, which has guides and an API reference, to `apps/<pkg>`. Write the new name
   wherever the copy has the old one, and give its `dev` script a port no other site has. A Commands, Components or
   Presets tab needs its route files too, from the site that has it.
3. **Make its Vercel project.** Name it `codefast-<pkg>`, connect no Git repository, add the domain
   `<pkg>.codefastlabs.com` and turn on Web Analytics. The DNS already answers for every such name.
4. **List the site.** Add it to `PACKAGE_IDS` and `PACKAGE_SITES` in `internal/docs-shell/src/site/`, to `knip.json` and
   to `.claude/launch.json`, as the other sites are. `.github/sites.json` takes the project's ID and the site's address.
   Then run `pnpm install`.
5. **Link it** from the package's `README.md`, which
   [leads to the site](internal/docs-shell/DECISIONS.md#a-readme-leads-to-its-site), from `homepage` in its
   `package.json`, from a path on [the hub's home](apps/hub/docs/en/index.mdx), and from the table in the
   [README of the repository](README.md#packages).

Once merged, the site goes live at [the next set hour](internal/docs-shell/DECISIONS.md#sites-deploy-at-set-hours). The
type check, Knip and the tests of `internal/docs-shell` name each list the site is missing from, but for
`.claude/launch.json`.

## Tests

Every test file lives under exactly one of `tests/{unit,integration,e2e,types}/`, mirroring its `src/` path; anywhere
else Vitest never runs it. [TESTING.md](TESTING.md) has the categories and helper placement.

```bash
pnpm --filter @codefast/ui test:unit
pnpm --filter @codefast/ui exec vitest run tests/unit/path/to.test.ts -t "name"
```

## Performance changes

A refactor on a hot path is not free until measured. Compare your working tree with the base branch on the scenarios it
touches; the suite runs each library in its own process and alternates the two builds per round:

```bash
pnpm --filter @benchmark/di bench ab [<ids>] --base main
```

How a figure is made, and how `ab` decides a row is faster, slower or only noise, is in the
[harness README](internal/bench/README.md#how-ab-reaches-a-verdict). No doc or source comment quotes a figure: a run of
the suite reports it.

## Changesets

Add one whenever a published package changes in a way a consumer can observe:

```bash
pnpm release
```

While a package is on 0.x, ship a breaking change as a `minor`; a `major` takes that one package to 1.0 and cannot be
undone once versioned, so ask first. What a changeset says, and how CI versions and publishes, is in the
[release skill](.claude/skills/release/SKILL.md). Do not run the release commands locally.

## The gate before you open a PR

```bash
pnpm verify
```

It builds the packages, fixes lint and format, then runs the type check, tests with coverage, knip, the docs capture and
benchmark checks, the audits and the exports check. `pnpm check` is the fix-free static subset. The pre-commit hook runs
`oxlint --fix` and `oxfmt` on the staged files only, so after editing files from a script run `pnpm format` and
`pnpm lint:fix` before `pnpm check`.

Changed a public API surface? Verify the **production** build of a consumer, the package's own site, not just `dev` —
client import-protection and prerendering only surface at build time:

```bash
pnpm build:packages && pnpm --filter @apps/<package> build
```

## Commits and pull requests

- **[Conventional Commits](https://www.conventionalcommits.org/)**, enforced by commitlint. Scope by package:
  `fix(ui): …`, `perf(di): …`.
- Branch first — do not commit to `main`.
- Group unrelated changes into separate commits.
- In the PR description, say what you ran, not just what you changed. A performance claim needs its figures and the
  command that produced them.

## Becoming a maintainer

One person maintains the packages, and a second is welcome. The owner, [@thevuong](https://github.com/thevuong), invites
a contributor who has:

- **Made changes that hold.** About five merged pull requests over two months or more, at least one of them in the
  source of a package, with its tests and its changeset.
- **Worked from the decisions.** The changes keep to the `DECISIONS.md` of the package, or made the case for another
  decision before the code.
- **Helped someone else**, with a review of their pull request or an answer in an issue or a discussion.

Ask in [Discussions](https://github.com/codefastlabs/codefast/discussions) at any time, and the answer says what is
missing.

A maintainer sorts the issues, reviews pull requests and merges them once every check is green. The owner reviews each
change to a charter, a decision or a spec, and alone merges the release pull request, which publishes to npm.

## Reporting problems

- **Bugs and performance regressions:** the
  [issue templates](https://github.com/codefastlabs/codefast/issues/new/choose).
- **Questions and API feedback:** [Discussions](https://github.com/codefastlabs/codefast/discussions).
- **Security vulnerabilities:** privately, per [SECURITY.md](SECURITY.md) — never a public issue.

## License

Contributions are accepted under the repository's [MIT license](LICENSE).
