---
name: release
description:
  Release flow for the @codefast/* packages — writing a changeset, canary mode, versioning and publishing through CI.
  Use when writing or checking a changeset for a change, releasing, preparing a new version, entering or leaving canary
  mode, or working out why a package has not been published.
---

# Release flow (changesets + CI)

## Policy

- **Each package versions on its own track.** `.changeset/config.json` declares no `fixed` group, so a changeset bumps
  only the packages it names plus their dependents (`updateInternalDependencies: "patch"`), and a version number
  describes the package carrying it. `privatePackages.version: true` versions and changelogs every private workspace
  package too (`@internal/*`, `@benchmark/*`); `@apps/*` is in `ignore` and never needs a changeset.
- **While a package is on 0.x, a breaking change is a `minor`.** A `major` is that one package's own call, taking it to
  1.0 when its API is worth committing to — none is scheduled and none ruled out, and for `di` and `ui`
  [the support policy](../../../SUPPORT.md#before-10) says what has to be true first. **Ask before writing one.**
- **A bump is irreversible once versioned**: editing changesets cannot undo what is baked into `package.json` (and
  `pre.json` in pre mode) — only the reset recipe below can.
- **Merging the release PR publishes to npm, so it is the maintainer's decision.** Report the release state; never merge
  that PR or suggest merging it.

## Pre-release state

Read it, never assume it — it flips whenever someone runs `release:canary:enter` or `release:canary:exit`:

```bash
test -f .changeset/pre.json && echo "pre mode: $(python3 -c 'import json;print(json.load(open(".changeset/pre.json"))["tag"])')" || echo "normal mode"
```

`.changeset/pre.json` present means pre mode: `changeset version` produces `X.Y.Z-<tag>.N` under that dist-tag, and a
versioned changeset's `.md` moves into `.changeset/pre/` (recorded as `pre/<name>`) rather than being deleted, so a
near-empty `.changeset/` root is expected. Absent means normal mode, versions land on `latest`. A leftover `canary`
dist-tag on npm proves nothing about the mode.

## Writing a changeset

Humans run `pnpm release` (the interactive `changeset` prompt). An agent writes `.changeset/<kebab-case>.md` itself:

```md
---
"@codefast/ui": patch
---

One sentence a reader upgrading the package needs.
```

- **Audience: someone upgrading.** One summary sentence, then up to four one-line bullets.
- **At most 60 words**, or 150 for a breaking change, which carries a `**Breaking:**` bullet naming old → new and the
  migration step.
- **Never** benchmark figures, internal files, private names or tests, rejected designs, history, another package's
  change, or a Conventional Commit prefix.
- **Internal-only work gets no changeset** — refactors, tests, docs and tooling a consumer cannot observe.
- Name every package that changed and nothing else, at the right level.

## Publishing through CI

- Publishing is **CI's job** (`.github/workflows/release.yml`, where `changesets/action` runs
  `pnpm run publish-packages` — `codefast publish:prepare`, then `changeset publish`) when a change under
  `.changeset/**` lands on `main`. Never publish by hand from a local machine — the one exception is bootstrapping a
  brand-new package (below).
- CI authenticates to npm with **OIDC trusted publishing**, not an `NPM_TOKEN`. The release job has `id-token: write`,
  and each published package has a trusted publisher on npmjs.com pinned to org `codefastlabs`, repo `codefast`,
  workflow `release.yml`, permission `npm publish`.
- CI publishes in **two steps**: a changeset reaching `main` opens or updates the release PR
  `chore: release new version` (branch `changeset-release/main`) carrying the version bump; **merging that PR** makes
  the next run publish.

## Resetting canary back to 0.x after a wrong version jump

1. Lower the incorrect changesets from `major` to `minor`.
2. Reset the `package.json` of every package the wrong bump reached — `git diff` is the authoritative list, not the
   changeset's, since `updateInternalDependencies` drags dependents along, private ones included (`@internal/*`,
   `@benchmark/*`).
3. Set each one back to the **most recently published** canary of the line you want to continue (e.g. `0.5.0-canary.5`)
   so CI computes the next as `.6` — the counter is that package's max published prerelease + 1, so avoid numbers
   already published.
4. Clear `pre.json.changesets` (`[]`) so the changeset set re-applies from that base. The consumed files stay where they
   sit in `.changeset/pre/`; nothing needs moving back.
5. Commit → push. CI updates the release PR; publishing waits for the maintainer to merge it.
6. A 1.x that was already published cannot be removed; `npm deprecate` those.

To read the computed numbers **without mutating anything** (no `GITHUB_TOKEN`, no cleanup): `changeset status` writes
the whole release plan as JSON, with each package's old and new version.

```bash
pnpm exec changeset status --output=/tmp/plan.json
```

Prefer that over the mutating route. If you do need the real thing: temporarily set `changelog: false` in
`.changeset/config.json`, run `pnpm exec changeset version`, read the numbers, then `git checkout -- .`
(`.changeset/changelog.js` looks up each changeset's pull request on GitHub, so without `GITHUB_TOKEN`
`changeset version` bails out — that is not a version-logic error).

## Stable release

1. Make sure every change worth releasing has a changeset alongside it in the commit.
2. Merge to `main` — CI opens or updates the release PR, running `version-packages`
   (`changeset version && pnpm run codefast since:stamp`, where `codefast since:stamp` adds `@since` to the TSDoc).
   Publishing waits for the maintainer to merge that PR.

`changeset version` **exits 1 when there is no unreleased changeset**, so `version-packages` fails rather than
no-opping, and `codefast since:stamp` does not run. `changesets/action` only invokes it when it has detected changesets,
so this surfaces as a local mistake far more often than a CI failure.

## Canary

```bash
pnpm run release:canary:enter   # changeset pre enter canary — writes .changeset/pre.json; commit it yourself
# ... changesets from here on will version as x.y.z-canary.N
pnpm run release:canary:exit    # changeset pre exit — leave canary mode
```

Checking the state is covered in [Pre-release state](#pre-release-state).

Leaving canary mode does not touch npm: every package keeps its `canary` dist-tag on its last canary, so
`pnpm add @codefast/<pkg>@canary` installs a version older than `latest`. Trusted publishing authenticates `npm publish`
only, so CI cannot move a dist-tag; after `release:canary:exit`, a maintainer logged in to npm clears them, and the next
canary publish sets the tag again:

```bash
for pkg in $(pnpm -r ls --json --depth -1 | jq -r '.[] | select(.private | not) | .name'); do
  if [ -n "$(npm view "$pkg" dist-tags.canary)" ]; then npm dist-tag rm "$pkg" canary; fi
done
```

## Adding a brand-new package (first publish + trusted publishing)

A trusted publisher is configured **per package** on npmjs.com and can only be added **after the package exists** there,
and npm cannot publish a package's first version over OIDC ([`npm/cli#8544`](https://github.com/npm/cli/issues/8544) —
check it before assuming that still holds). So a new `@codefast/*` package needs a one-time manual bootstrap, and it
must happen **before** the package's first changeset reaches `main` — the release run publishes every package a
changeset bumps, so an unconfigured new member fails it.

1. Publish the first version from a machine logged in to npm (needs 2FA — cannot be automated):

   ```bash
   pnpm build:packages
   pnpm --filter @codefast/<name> publish --access public
   ```

2. On npmjs.com: package → **Settings** → **Trusted Publisher** → **GitHub Actions** → org `codefastlabs`, repo
   `codefast`, workflow `release.yml`, tick **Allow npm publish** → **Set up connection** (enter 2FA).

From then on CI releases it via OIDC like the rest. There is no org-level trusted publisher, so this repeats for every
new published package.

Its docs site is a change of its own: [Opening a site](../../../CONTRIBUTING.md#opening-a-site).

## Checklist before merging a release

- `pnpm verify` is green.
- Each changeset follows [Writing a changeset](#writing-a-changeset).
