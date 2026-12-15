# Rollout — Docs Sites

**Status:** In progress

This page tracks how [the docs sites architecture](docs-sites-architecture.md) gets built: where each part stands, what
is left, which gates only the owner can open, and the PRs behind each step. The design lives in the proposal, and every
site-wide choice lives in [`internal/docs-shell/DECISIONS.md`](../../internal/docs-shell/DECISIONS.md). This page links
to them and never restates them. Update it in the PR that changes a row.

## Rules the rollout holds to

- **Canvas parity.** Every visible part matches the approved "Codefast sites" canvas, including its "Shared shell" page.
  A board is approved only after `/design-review design` and the owner's yes. A board's numbers are illustrative: the
  site computes them from package facts and keeps the board's wording. Only the owner accepts a deviation; it is then
  recorded as a decision in `internal/docs-shell/DECISIONS.md`, never left silent.
- **Content sources.** A site renders only `packages/<pkg>/docs/` and data from the generator that owns it. `README`,
  `CHANGELOG`, `DECISIONS`, `ARCHITECTURE` and `spec/` are linked on GitHub. No site shows benchmark figures. Charts
  come from `@codefast/ui`'s `Chart`.
- **Apex gate.** `apps/web` keeps `codefastlabs.com` until every package site is complete. Only then does the hub take
  the apex and `apps/web` get removed.
- **Owner approval.** Attaching a domain, changing DNS, a production deploy or anything else visible to the public waits
  for the owner's explicit yes, with an undo stated first.
- **Root fixes.** A problem is fixed in the package that owns it. A second fix on the same flow stops for a root-cause
  trace.

## Where each step stands

The steps are the proposal's [Order of work](docs-sites-architecture.md#order-of-work).

| Step                                                         | State       | Landed in                                                                                                                                                 |
| ------------------------------------------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Package groundwork (cookie decisions, deterministic `di`) | Done        | #1307 (theme and tracking cookie decisions), #1313 (deterministic `di` examples), #1309 (`_ga` cleared at every level)                                    |
| 2. `docs-content`: vocabulary, guard, nav tree, Markdown out | Done        | #1307                                                                                                                                                     |
| 3. `docs-shell`, hub and ui sites, previews                  | Done        | #1307, #1310 (stable appearance context for hydrated demos), #1312 (shell matches the canvas), #1319 (hub home, `/brand`), #1336 (ui home from its board) |
| 4. `docs-api`, `docs-capture`, then the other package sites  | In progress | #1313, #1314, #1316, #1317 (the di site), #1322 (deploy per release), #1339 (site build inside Vite)                                                      |
| 5. Hub takes the apex; remove `apps/web`                     | Gated       | Waits for every package site (see [Rules](#rules-the-rollout-holds-to))                                                                                   |

## Sites

| Site                | Content and canvas parity                                                                                | Domain                            | Deploy                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------- | -------------------------------------- |
| hub                 | Built; home and `/brand` compared by hand with their boards (#1312, #1319); not reviewed                 | Preview `codefast-hub.vercel.app` | CLI by hand; joins CI at the apex move |
| `ui`                | Home built from its board (#1336); Components tab a placeholder; SectionIndex not compared; not reviewed | `ui.codefastlabs.com`, live       | CI when affected, and per release      |
| `di`                | Built, every example has a page, compared by hand with its boards (#1313–#1319); not reviewed            | `di.codefastlabs.com`, live       | CI when affected, and per release      |
| `tv`                | Not started                                                                                              | —                                 | —                                      |
| `theme`             | Not started                                                                                              | —                                 | —                                      |
| `tracking`          | Not started                                                                                              | —                                 | —                                      |
| `di-testing`        | Not started                                                                                              | —                                 | —                                      |
| `cli`               | Not started; needs `describeCommands()` first                                                            | —                                 | —                                      |
| `typescript-config` | Not started; needs the preset reference in `docs-capture`                                                | —                                 | —                                      |

`internal/docs-shell/src/site-config.ts` holds each site's `live` flag, which the switcher and search read. A site is
listed above as live only when its flag is set and its domain serves it.

## Definition of done for a package site

A package site is complete when each of these holds:

1. **Content.** `packages/<pkg>/docs/` has the home (`index.mdx`), the guides it needs, and its reference tab:
   Components for ui, Examples for di, Commands for cli, Presets for typescript-config. Packages with a runtime API also
   get an API tab from `docs/api.json`.
2. **Canvas parity.** `/design-review site` returns ACCEPT for its pages: the independent `design-reviewer` agent
   compares each one part by part with its board at desktop and phone width, in light and dark. Every deviation is
   fixed, or the owner accepts it and it is recorded as a decision.
3. **Checks.** `pnpm check`, `pnpm cli:audit`, the docs package tests and `pnpm --filter @apps/<pkg> build` pass,
   including the page check that runs inside `vite build`.
4. **Domain.** The Vercel project exists, `<pkg>.codefastlabs.com` is attached with the owner's yes, and the `live` flag
   is set in the same PR.
5. **Deploy.** The site is in the per-release deploy workflow.
6. **Verified on its domain.** Pages, client navigation and the 404 page work. Cross-site ⌘K search reaches it. The
   appearance and consent cookies are shared with the other subdomains. The browser console shows no errors.

## Waiting on the owner

- **Board approval.** No canvas page has passed `/design-review design` with the owner's yes, so every site built
  follows boards that are not approved. "Not reviewed" in [Sites](#sites) marks a site that `/design-review site` has
  not accepted.
- **Repository secret and variable for the deploy workflow:** a `VERCEL_TOKEN` secret and a `VITE_GA4_MEASUREMENT_ID`
  variable. Without them `deploy-sites.yml` fails at its deploy step, after the release has published.
- **Vercel Web Analytics** is off on the `codefast-hub`, `codefast-ui` and `codefast-di` projects. Until it is turned on
  in each project's Analytics settings, only GA4 counts visits there.

## Known gaps

- **Not verified yet:**
  - Cookies shared between the hub and the subdomains; this needs the hub on the apex.
  - Safari's 7-day limit on cookies written by script, against the re-issue route.
  - The deploy workflow itself, which needs the secret above.
- **Checks the proposal lists that do not exist yet:**
  - `audit:docs` and `audit:links` over `.mdx`, which needs a CLI change.
  - The `oxfmt` regression test for tags, which was not found in `internal/docs-content/tests`.
  - The import rule for `apps/*`.

  Each joins `pnpm check` when it lands.

- **Dev reads config-time code from `dist/`.** Starting a site's `vite dev` on a stale `dist/` answers 500 until
  `pnpm build:packages` runs and the server restarts. #1320 tried two loaders and was closed. Its closing comment holds
  the root cause, and the question goes to a research note before any code change.
- **ui inner pages.** The section index and an "All guides" page have not been compared with the SectionIndex board.
- **ui component pages.** The Components tab's cards open the API pages and show the import path as their thumbnail;
  each component's page and demo, per the UiDetail board, are still to come.

## For the apex move

These belong to step 5 and wait for its gate. The details are in #1322's description.

- **Redirects.** The hub needs redirects for every path `apps/web` serves that no site serves (`/docs/<pkg>/…`,
  `/ui/**`). They are generated at build time from the site directory.
- **Hub deploys.** The hub joins the deploy workflow, so each release refreshes its package cards.
- **Domain move.** Move `codefastlabs.com` from the `codefastlabs` project to `codefast-hub`. Undo by reversing the two
  calls. Disconnect Git on `codefastlabs` before deleting it.
- **Remove `apps/web`.** Delete the app and every reference to it, using the proposal's step 5 list.

## History

Each line is one PR, in the order they landed.

- #1303: the architecture proposal and its research notes.
- #1307: `docs-content`, `docs-shell`, and the hub and ui sites as previews. The theme and tracking cookie decisions are
  recorded.
- #1309: `@codefast/tracking` clears `_ga` at every domain level on withdrawal. This is the spec violation the proposal
  names.
- #1310: `@codefast/theme` keeps the provider's context stable, so demos hydrated on scroll keep their HTML.
- #1311: the host-only consent cookie test freezes time.
- #1312: the site shell matches the "Shared shell" canvas.
- #1313: the di site, with captured examples and a generated API reference. `di` examples become deterministic.
- #1314: a docs page for every di example.
- #1315: deployed sites pin Node to the `.node-version` line, which `audit:engines` checks.
- #1316: the di inner pages match their boards. A Pagefind filter bug that grouped di results wrongly is fixed.
- #1317: a multi-file example shows every code file.
- #1318: the di lookup-parity property stops timing out under CI load.
- #1319: the hub and di homes match their boards, and the hub gains `/brand`.
- #1320, closed: loading each Vite config from source. Two loaders were rejected as too broad for a dev-only problem.
- #1321: a package card's install command stays on one scrollable line.
- #1323: this rollout page.
- #1322: package sites deploy from CI per release. `ui.codefastlabs.com` and `di.codefastlabs.com` went live with the
  owner's approval, and the subdomain cookie, `_ga` withdrawal and cross-site search checks passed there.
- #1324: this page marks the per-release deploy as landed.
- #1339: each site's build is `vite build`; the page check and the `.md` twins, `llms.txt`, sitemap and search index are
  written inside it, and `docs-shell-postbuild` is gone.
- #1340: each site's Turborepo config declares the environment its build reads.
- #1338: the `design-reviewer` agent, and the rule that a board is approved only after its review and the owner's yes.
- #1336: the ui home is built from its board with facts computed at build, the Components tab is a placeholder gallery,
  an API page lists only the members a package declares, and the docs frame spans the window.
- #1371: the di site follows its boards after two `/design-review site` runs. Counts on the home are computed, examples
  are quoted away from their own page, the API overview leads with picked exports, and the footer marks the links that
  leave the site.
