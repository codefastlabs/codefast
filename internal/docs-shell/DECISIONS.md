# Decisions — `@internal/docs-shell`

## Charter

**Problem.** Every Codefast site (the hub and one per published package) needs the same header, footer, search,
appearance, consent and page frame. Copied into each app, they drift apart; the
[docs sites architecture](../../docs/proposals/docs-sites-architecture.md) asks for one shell that every site renders
its authored pages in.

**Goals.**

- One component for each tag in the `@internal/docs-content` vocabulary, typed so a tag without a component fails `tsc`.
- The whole document a site renders: chrome, the docs frame, the 404, ⌘K search, the consent banner and analytics.
- The site build: a Vite config factory that prerenders every authored page, confirms they all landed and writes what
  Start cannot beside them.
- One set of visitor preferences across every codefastlabs.com site.

**Non-goals.**

- Content: pages live in `packages/<pkg>/docs/` (or the hub's own folder) and nothing here renders a `README.md`,
  `CHANGELOG.md`, `DECISIONS.md`, `ARCHITECTURE.md` or `spec/`.
- Routes and server code: each app keeps its own route files, its consent server function and its re-issue route; the
  shell provides what they call.
- Publishing to npm.

## Preferences are two cookies on the shared domain

**Status:** Accepted

**Context.** A visitor who picks dark on one site, or answers the consent banner once, expects every Codefast site to
know. `localStorage` stops at the origin, and each site is its own subdomain.

**Decision.** Appearance is the `codefast-appearance` cookie (light or dark only, 400 days, removed for Automatic);
consent is the `codefast-consent` cookie (180 days from the decision, a grant and a refusal alike). Both carry
`Domain=codefastlabs.com` when the host is under it and stay host-only elsewhere, such as on a Vercel preview. Each is
read before the key the previous site used (`ui-appearance`, `codefast-ui-consent`).

**Consequences.** `@codefast/theme` and `@codefast/tracking` gained a cookie storage option for this. A preview deploy
keeps its own preferences. The hub's privacy page lists both cookies and the storage keys beside them.

## Each site re-issues the cookies from its own server

**Status:** Accepted; when the shell calls the route is superseded by
[The cookies are set again when the page is hidden](#the-cookies-are-set-again-when-the-page-is-hidden)

**Context.** Safari caps cookies written by script at seven days without interaction, which would cut both lifetimes
short.

**Decision.** Each site serves `POST /api/preferences`, which validates the two cookies the request carries and sets
them again unchanged, with what is left of their lifetime; it never creates, repairs or acts on one. The shell calls it
once a session and after the visitor changes either preference, not when the response itself re-sets a cookie.

**Consequences.** One small request a session. The route is a cookie echo, not a server-side consent record.

## GA4 runs in basic Consent Mode

**Status:** Accepted

**Context.** Advanced Consent Mode loads gtag.js before consent and sends cookieless pings; the shared HTML is
prerendered, so a bootstrap would also have to read the consent cookie before paint.

**Decision.** Nothing from Google loads until the effective consent allows analytics. The consent update is queued
first, so the tag boots already granted. A withdrawal tells the tag `denied`, sets `ga-disable-<id>` and clears `_ga`
cookies. Vercel Web Analytics mounts at the first grant, and its `beforeSend` drops every event the consent read at send
time does not allow, because its script cannot be unloaded.

**Consequences.** No modelled conversions for visitors who decline; nothing to disclose about pings sent before a
choice.

## The banner asks every visitor who has not decided

**Status:** Accepted

**Context.** In opt-out regions counting may start without a choice, so the banner is optional there; but one answer
covers every site.

**Decision.** The banner shows, once the visitor's region resolves, to anyone without a stored decision, with Decline
and Accept given equal weight. Its copy says whether counting waits depends on the region. Privacy choices in the footer
and the menu sheet reopen it.

**Consequences.** Visitors in opt-out regions see one banner across all sites, then never again for 180 days.

## Every authored page is listed for prerendering, then checked

**Status:** Superseded by [The site build finishes inside Vite](#the-site-build-finishes-inside-vite)

**Context.** Start can skip a page without failing the build, and its crawler would follow links into other sites.

**Decision.** The Vite factory lists every page from the docs folder, turns crawling off, retries nothing and fails on
any error. After the build, `docs-shell-postbuild` fails unless every page's HTML holds a docs article, then writes the
`.md` twins, `llms.txt`, `sitemap.xml` and the Pagefind index into the static output.

**Consequences.** A page that does not render fails the deploy. Files written after the build are served by Vercel's
static routing; Nitro's node-server preset does not serve them.

## Search merges only live sites, probed first

**Status:** Accepted; that ⌘K merges the indexes and probes each first is superseded by
[⌘K searches each site on its own](#k-searches-each-site-on-its-own)

**Context.** Pagefind loads a merged index at the first search, and one that fails rejects every search after.

**Decision.** Each site serves `/pagefind/` to any origin. ⌘K merges the index of every other site marked live in the
directory, after a fetch of its entry file succeeds. A site not yet live is linked at its package folder on GitHub.

**Consequences.** Marking a site live is one line in the directory, in the change that deploys it.

## Package sites deploy from CI, per release

**Status:** Superseded by
[Sites deploy from CI when a push to main affects them](#sites-deploy-from-ci-when-a-push-to-main-affects-them)

**Context.** A package site documents one release: its pages, API reference and version badge come from that release.
The sites were deployed by hand with the Vercel CLI, and Vercel's Git integration would deploy every push to `main`,
ahead of any release.

**Decision.** `.github/workflows/deploy-sites.yml` builds a package site and deploys it prebuilt to its Vercel project's
production domain. The release workflow calls it after publishing, from `main`, for each stable package it published
that has a site; a prerelease deploys nothing. A run by hand redeploys the sites it names, for a shell-only change: each
takes its package's folder from the package's newest stable tag and everything else from the commit it runs on.
Production builds set no `VITE_SITE_URL_*`, so links and search indexes use the production origins in the site
directory. The projects keep no Git connection. The hub joins the workflow when it serves `codefastlabs.com`; until then
it is a preview deployed by hand with its own origin overridden.

**Consequences.** Nothing reaches a production domain between releases unless someone runs the workflow. The workflow
needs a `VERCEL_TOKEN` secret and a `VITE_GA4_MEASUREMENT_ID` variable in the repository. Pull requests get no Vercel
preview; a preview is a CLI deploy with the `VITE_SITE_URL_*` overrides.

## Demos hydrate with the page

**Status:** Superseded by [Demos hydrate when they scroll into view](#demos-hydrate-when-they-scroll-into-view)

**Context.** The [docs sites architecture](../../docs/proposals/docs-sites-architecture.md) lets a below-the-fold demo
defer its hydration with `<Hydrate when={visible()}>`, which is experimental, once it passes a test under the appearance
provider. The provider settles the visitor's color scheme just after hydration; when it differs from the server default,
its context value changes, and React client-renders every boundary still dehydrated beneath it, dropping the demo's
server HTML until the boundary opens.

**Decision.** `ComponentPreview` renders its demo directly, hydrating with the page. The shell does not use `<Hydrate>`.
A tripwire test in `tests/unit/tags/component-preview.test.tsx` asserts the dropped HTML, so the day it fails, deferred
demos can be reconsidered.

**Consequences.** Every demo's JavaScript runs at page load. Pages with many heavy demos would need either a fix
upstream or an appearance provider whose context value never changes, with consumers subscribing to a store instead.

## Demos hydrate when they scroll into view

**Status:** Accepted

**Context.** `@codefast/theme`'s provider now carries a store that never changes
([decision](../../packages/theme/DECISIONS.md#the-context-carries-a-store-that-never-changes)), so nothing above a demo
re-renders after hydration, whatever the visitor's color scheme.

**Decision.** `ComponentPreview` wraps its demo in `<Hydrate split={false} when={visible()}>`. The route loader still
loads the demo's chunk, so the prerendered HTML holds no pending boundary and there is nothing to split off; what waits
is the demo's hydration. `tests/unit/tags/component-preview.test.tsx` checks that the server HTML stays, inert, until
the demo scrolls into view, for a visitor who prefers either color scheme.

**Consequences.** A page hydrates only the demos on screen; one below the fold stays static HTML until reached. The
demos' JavaScript still loads with the page. `<Hydrate>` is experimental in `@tanstack/react-start`, so an upgrade
re-runs that test.

## A package site adds an API tab and examples by convention

**Status:** Accepted; how API pages are checked is superseded by
[The site build finishes inside Vite](#the-site-build-finishes-inside-vite); which files `<Example>` shows is superseded
by [An example shows every code file in its folder](#an-example-shows-every-code-file-in-its-folder)

**Context.** The di site needs an API reference generated from the package and runnable examples with their output,
while a site renders only its package's `docs/` and data from the generator that owns it.

**Decision.** `docsSiteConfig` looks beside `docs/`: a `docs/api.json` outline turns on the `docs-api` plugin, which
reads the package's built `dist/*.d.ts` during the site build, and an `examples/` folder lets pages show
`<Example name>`, which reads `main.ts` and the `output.txt` that `docs-capture` keeps checked. API pages are
prerendered from the outline's slugs and checked by `postbuild` like authored pages. The reference JSON is never
committed.

**Consequences.** A site needs no option to opt in; adding `api.json` is enough. API pages have no Markdown twin and no
page actions — their source is the declarations, not a file under `docs/` — and they are left out of `llms.txt`.

## Deviations from the shared shell canvas for the di boards

**Status:** Superseded by [The canvas designs what the sites lack](#the-canvas-designs-what-the-sites-lack)

**Context.** The "Shared shell" canvas draws the di home, API, example and index boards with content the site cannot
render under its rules: an interactive container, and output run at build.

**Decision.** The site departs from the boards as follows.

- **Home hero.** It shows a captured example region, not a dedicated `demos/checkout.ts`; the interactive "Ask the
  container why" section is not built, since it would need a live container in the page.
- **Captured output.** The caption reads "Captured from …", because output is captured and checked for drift in the
  repository, not run during the site build.
- **Examples index.** It lists the example pages from their front matter in `meta.json` order, not every example from
  its opening comment: only examples with a page are listed.
- **API pages.** They carry no page actions (above); a symbol's static members get their own section rather than a
  second table under the interface. Index pages (`/guides`, `/examples`) keep their page actions.

**Consequences.** Each item above is a known difference when the boards are compared with the site; a change to the
boards that removes one should remove it here.

## Further deviations from the di boards

**Status:** Superseded by [The canvas designs what the sites lack](#the-canvas-designs-what-the-sites-lack)

**Context.** Comparing the deployed di site with the "Shared shell" boards part by part found more differences where
matching the board would be wrong or would cost more than it shows.

**Decision.** The site departs from the boards as follows.

- **Plain-text descriptions.** A page's lead and its index summary are its front matter `description`, which also feeds
  the meta description, search and `llms.txt`, so they carry no inline code where the boards draw some.
- **API overview source.** Its "Edit on GitHub" opens `docs/api.json`, the outline its rows and categories come from,
  not the package's `src/index.ts`.
- **Member order.** A members table lists the interface's own members in declaration order, then the inherited ones,
  each marked with its base; the board interleaves them.

**Consequences.** These join the [di board deviations](#deviations-from-the-shared-shell-canvas-for-the-di-boards) as
known differences; a change to the boards that removes one should remove it here.

## An example shows every code file in its folder

**Status:** Accepted; that the caption names the file is superseded by
[A caption tells a reader something](#a-caption-tells-a-reader-something)

**Context.** Some examples keep their code in folders and leave `main.ts` a one-line call, so a page that shows only the
entry shows almost none of the example. The "Example" board draws one file: a `main.ts` tab beside "Output" in one code
block.

**Decision.** `docs-capture` reads an example as its `.ts` files: `main.ts` first, then each folder's own files before
its subfolders, by name. A region narrows only the entry. An example of one file keeps the board's `main.ts` tab; one of
several names the tab "Code" and shows a file tree and the selected file's code in the same code block, opening on the
entry. The tree takes a column of its own only when the block is at least 48rem wide; in a docs page's article column it
sits above the code, so the code keeps the column's width. The caption, and what the copy button copies, follow the
selected file.

**Consequences.** Adding a file to an example adds it to its page with no change to the page. The tree is a departure
from the board, which has no multi-file state; a board that draws one should replace this layout.

## A home page is authored from layout tags over package facts

**Status:** Accepted; that its data tags have no Markdown form is superseded by
[The tags that draw facts say them in the text too](#the-tags-that-draw-facts-say-them-in-the-text-too), that a new
package needs no edit to the hub's pages by
[The hub starts from what a reader builds](#the-hub-starts-from-what-a-reader-builds), and its `Downloads` tag by
[The logo hands over its files](#the-logo-hands-over-its-files)

**Context.** The "HubHome", "HubBrand" and "DiHome" boards draw full-width home pages: a split hero, bordered sections,
package cards, a dependency map, releases and a shared baseline. A page may take its copy only from its own `docs/`
folder and its facts only from `package.json`, the changelog and release tags, so the shell cannot hard-code either.

**Decision.** A home page is an MDX page made of layout tags: `Hero` (with `Action`, `LatestRelease` and one code
child), `Section` (its first paragraph is the intro; a child tag may put an `intro` or a `headerEnd` in its header),
`Paths`, `Reference`, `Requirements` and `Promo`. The package directory tags (`PackageGrid`, `PackageMap`,
`ReleaseList`, `Baseline`) and the brand tags (`MarkSpecimen`, `MarkColors`, `ThemeTokens`, `TypeSpecimen`, `Downloads`)
take no copy: they draw `virtual:docs-shell/packages`, which reads each package's `package.json`, the `**Breaking:**`
marks of its current changelog entry and the date of its release tag. A package's group and whether it installs as a dev
dependency live in `PACKAGE_SITES`. `HomePage` gives these tags the full-width home layout; `StandalonePage` (the hub's
`/brand`) gives them a narrower page layout.

**Consequences.** A release, a new package or a raised floor changes the hub with no edit to its pages. The data tags
have no Markdown form, so `llms.txt` and "Copy page" carry the sections' headings and copy but not the drawn data.

## Deviations from the hub and di home boards

**Status:** Superseded by [The canvas designs what the sites lack](#the-canvas-designs-what-the-sites-lack); its
"Requirements" and "ui home" items were first superseded by
[The ui home follows its board from package facts](#the-ui-home-follows-its-board-from-package-facts)

**Context.** Comparing the hub, brand and di home pages with their boards found differences where the board carries
hand-kept text or facts no source in the repository holds.

**Decision.** The sites depart from the boards as follows.

- **No counts or ranges in headings.** The hub's title does not count the packages, and its baseline section is "One
  baseline", not "One 0.x baseline"; the version line is a baseline cell read from the packages' majors.
- **Package map.** A box shows the package's version, not a hand-written role; the tooling strip names the tooling
  packages without describing what each does.
- **Package cards.** A package without a live site links to its folder on GitHub ("Package on GitHub").
- **Releases.** The intro is computed from the newest release tag; the "Breaking" badge comes from the changelog.
- **Requirements.** The di hero names the Node.js and TypeScript floors only; no `package.json` field holds browser
  floors.
- **di home.** It links no di-testing site, which is not live; "What it asks of you" states no figures; the hero example
  is a region of `01-basic-tokens`, as the
  [di board deviations](#deviations-from-the-shared-shell-canvas-for-the-di-boards) already record. Feature descriptions
  may write inline code with backticks.
- **Brand page.** Mark notes are a list with the title above its text; theme tokens show the `oklch()` values of
  `@codefast/ui`'s sky theme, not palette names; a download's format is read from its file extension, so no size or
  scale is named; the copy states no ratios, opacities or pixel sizes. Its assets are copies of `apps/web`'s until that
  app is removed.
- **ui home.** Its install command and preview are wrapped in `Hero`, so every package home opens the same way.

**Consequences.** Each item above is a known difference when the boards are compared with the sites; a change to the
boards that removes one should remove it here.

## The site build finishes inside Vite

**Status:** Accepted

**Context.** Start prerenders inside Vite's `buildApp`, into the client environment's `build.outDir`, which Nitro's
preset chooses. A separate command run after `vite build` needed its own built binary, named the output folder and the
origin a second time, and re-read every page's HTML to learn what Start already knew. Start's queue does not propagate a
failed page: the error reaches the build only as an unhandled rejection, and a retry drops the page silently.

**Decision.** `docsSiteConfig` takes the site's id and adds a plugin that runs in `buildApp` after Start's post-build
hook. Start reports each written page through `prerender.onSuccess`; the plugin fails unless every listed page reported,
then writes the `.md` twins, `llms.txt`, `sitemap.xml`, `robots.txt` and the Pagefind index into that `outDir`. Their
origin comes from the same rule and the same Vite env as the links between sites. A site's `build` script is
`vite build`.

**Consequences.** Changing Nitro's preset moves these files with the pages. A preview origin is set once, with
`VITE_SITE_URL_<ID>`. Files written after Nitro's build are served by Vercel's static routing; Nitro's node-server
preset does not serve them.

## The ui home follows its board from package facts

**Status:** Accepted; its Components tab placeholder is superseded by
[Each component has a page and a demo](#each-component-has-a-page-and-a-demo), how **On GitHub** links a record by
[A package's folder sets up its site](#a-packages-folder-sets-up-its-site), what its data tags have in Markdown by
[The tags that draw facts say them in the text too](#the-tags-that-draw-facts-say-them-in-the-text-too), and where a
page may name a fact is extended by [The privacy page is one Markdown file](#the-privacy-page-is-one-markdown-file)

**Context.** The "UiHome" board draws a component specimen with every palette and a reading-direction switch, the setup
after the install, what the components are built from and the component categories; the "UiComponentsIndex" board draws
the Components tab those categories open. The ui home was a hero with one button demo, which supersedes the "ui home"
item of the [hub and di home board deviations](#deviations-from-the-hub-and-di-home-boards).

**Decision.** The ui home draws the board's numbers from package facts, never from its own text.

- **Facts in the page.** A page names a build-time fact as `{{name}}` in its frontmatter or a tag's string attribute;
  the site computes `components` from `docs/api.json` and `palettes` from `src/css/themes/*.css`, and a name it does not
  compute fails the build. The Markdown twin and `llms.txt` carry the filled-in text.
- **Specimen.** It renders a demo with the palettes read from the themes (each theme's `--primary`,
  `--primary-foreground` and `--ring` in light and dark) and a direction switch. A palette re-colors the whole page
  through those tokens on `<body>`, and `Setup` imports the picked theme; leaving the page restores the site's theme.
  The heading counts the components the demo module lists in `shows` against `{{components}}` ("Six of 68").
- **Building blocks.** `BuildingBlocks` counts and names the hooks, variants and primitives from `package.json#exports`;
  the page picks the hooks it names (the rest counted, "and four more") and orders the primitives, and a name the
  package does not export fails the build. The package's note is the tag's children.
- **Categories.** `ApiCategories` draws a card per component category of `docs/api.json`, leaving out the building
  blocks, with the examples the page picks; a category or page the outline lacks fails the build. The board's Navigation
  example "Sidebar" is "Pagination", because the outline puts Sidebar in Layout.
- **Requirements** add the browser floor from [SUPPORT.md](../../SUPPORT.md#browsers) on every package home, the di
  hero's included; a test keeps the two equal.
- **On GitHub** links a record the release tag lacks, such as a `DECISIONS.md` added after it, at `main`: the release
  metadata lists the package folder's entries at its tag with `git ls-tree`.

The Components tab is a placeholder the owner accepted on 2026-12-14. `/components` and `/components/<category>` have
the board's category rail, filter, first six cards with "Show all" and empty state, from `docs/api.json`; a card's
thumbnail names the import path and the card opens the component's API page, because no component has a demo or a page
of its own yet. `BUILDING_BLOCKS_CATEGORY`, the gallery path and the category ids live in `component-catalog`.

**Consequences.** A new component, hook, variant or theme changes the home and the gallery with no edit to a page, and a
renamed export fails the build instead of leaving a stale pick. Component pages and demo thumbnails, per the
"UiComponentPage" board, replace the placeholder's cards in a later change, which removes the placeholder paragraph
above. The data tags have no Markdown form beyond their children and a link to the gallery, as for the other data tags.

## Each page frame renders its own main landmark

**Status:** Accepted

**Context.** The document wrapped every page in one `<main id="main">`, so the docs sidebar and the gallery's category
rail sat inside it, while the boards place that navigation beside `<main>`. "Skip to content" then landed before the
navigation it should skip.

**Decision.** The document renders no landmark around the page. Each frame renders `PageMain`, the page's
`<main id="main">`, around its content alone: `HomePage`, `StandalonePage` and `NotFoundPage` around the whole page,
`DocsLayout` and the component gallery beside their sidebar or rail. "Skip to content" and "Back to top" link to
`MAIN_ID`.

**Consequences.** A new page frame must render `PageMain` once, around its content and not its navigation; a route that
renders neither a frame nor `PageMain` has no main landmark.

## Sites deploy from CI when a push to main affects them

**Status:** Superseded by [Package sites build from main](#package-sites-build-from-main)

**Context.** Deploying a package site only per release left every shell change off its production domain until the next
release of that package or a run by hand; the ui home board stayed unshipped this way. `codefastlabs.com` deployed from
Vercel's Git integration, which built every pull request commit and every push to `main`.

**Decision.** `.github/workflows/deploy-affected.yml` runs on every push to `main` and deploys, through
`.github/workflows/deploy-sites.yml`, each site that Turbo reports affected by the changes since its last successful
run: `@apps/web`, `@apps/ui` and `@apps/di`. A package site still builds its package's folder from the package's newest
stable tag, so a change only inside `packages/<site>/` or `.changeset/` deploys nothing to it; the release workflow
deploys that site after publishing, as before. A newer push cancels a run still going, and the next run's range covers
the cancelled one. A run by hand deploys every site. No Vercel project keeps a Git connection, and Production builds set
no `VITE_SITE_URL_*`. The hub joins the list when it serves `codefastlabs.com`; until then it is a preview deployed by
hand with its own origin overridden.

**Consequences.** A merged shell or site change reaches production without a release, and a change that reaches no site
builds none. A change to a package the shell imports from the commit, such as `@codefast/theme`, redeploys every site
that imports it. The workflows need a `VERCEL_TOKEN` secret and a `VITE_GA4_MEASUREMENT_ID` variable in the repository.
Pull requests get no Vercel preview; a preview is a CLI deploy with the `VITE_SITE_URL_*` overrides.

## Package sites build from main

**Status:** Accepted; which sites a run deploys is set by
[A site is measured from its live commit](#a-site-is-measured-from-its-live-commit), and when it deploys them by
[Sites deploy at set hours](#sites-deploy-at-set-hours)

**Context.** A package site built its package's folder from the newest stable tag so that its pages matched the version
badge. The newest stable tags of `@codefast/ui` and `@codefast/di` predate `packages/<pkg>/docs/`, so neither site could
build from its tag, and a package with no pending changeset would keep its site off production indefinitely.

**Decision.** `.github/workflows/deploy-sites.yml` builds every site wholly from the commit it runs on, with its GitHub
links pointing at that commit. `.github/workflows/deploy-affected.yml` deploys each site that Turbo reports affected by
the changes on `main` since its last successful run, as decided in
[Sites deploy from CI when a push to main affects them](#sites-deploy-from-ci-when-a-push-to-main-affects-them), a
change inside `packages/<pkg>/` included. After publishing, the release workflow redeploys the site of each stable
package it published, because a release date is read from its tag, which exists only then. A run by hand deploys every
site. No Vercel project keeps a Git connection. The hub joins the list when it serves `codefastlabs.com`; until then it
is a preview deployed by hand with its own origin overridden.

**Consequences.** A merged change to a package's docs or code reaches its site before the release that ships it: until
then the pages can describe behaviour newer than the version badge, which reads the last released `package.json`. A
change that reaches no site builds none. The workflows need a `VERCEL_TOKEN` secret and a `VITE_GA4_MEASUREMENT_ID`
variable in the repository. Pull requests get no Vercel preview; a preview is a CLI deploy with the `VITE_SITE_URL_*`
overrides.

## The canvas designs what the sites lack

**Status:** Accepted; its "When the site leads" item is superseded by
[The canvas leads what it draws](#the-canvas-leads-what-it-draws), and its one board per page type and the phone and
dark versions it asks for by [The canvas is laid out from one list](#the-canvas-is-laid-out-from-one-list)

**Context.** The "Codefast sites" canvas draws each page type once, with real content, and each site's home. The sites
were compared with it board by board, so every place where a page's own content, a computed fact or a decision differed
from the drawing became a recorded deviation, and the design review blocked until one was written. Three entries
collected some twenty such items, and the canvas had to grow a board for every state a site met before the site could
show it. The docs grow page by page; the canvas cannot follow every page, and need not.

**Decision.** The canvas designs the parts of a site and the pages that exist once; it does not picture every page.

- **What it designs.** Parts: the shell's chrome and overlays and each tag of the `TagPropsMap` vocabulary. Page types:
  one board per frame, such as a how-to page, an example, an API page or an index. States: empty, loading, error and the
  phone and dark versions. One-off pages: each site's home, the brand and privacy pages and the 404.
- **What a board fixes.** Structure, behaviour, states, the shell's own labels and where links lead. The copy, code,
  members and numbers drawn in it are sample content: a page takes its own from `docs/`, the declarations in `dist/`,
  captured output or package facts. A number a fact holds is computed; content no source holds is left out, and the pull
  request says so.
- **When the canvas comes first.** A page that needs a frame, a tag or a home section the vocabulary lacks is drawn and
  accepted before it is built. A new guide, example, component or command needs no board: it is an instance of its page
  type.
- **When the site leads.** Once a part, page type or home ships, the site is its reference. A state or layout its board
  lacks, such as an example of several files, is built from the existing parts and tokens with no board and no entry
  here. The canvas changes for a redesign, which starts there.
- **Decisions win.** A board that a decision rules out, such as code run live in the page or a rendered `spec/`, is not
  followed; the decision is the record.

**Consequences.** No entry here records a difference from a board. The three deviation entries are superseded: what they
list is how the sites behave, and a board drawing otherwise is sample content. The design review accepts a new part,
page type or home against its board, and any other site change against the shipped site and the shared parts.

## A home runs its interactive demos in place

**Status:** Accepted

**Context.** The "TvHome" board calls the quick-start function live under the hero and draws a card component's slots
beside its configuration. `ComponentPreview` frames a demo in Preview and Code tabs, which those sections do not have,
and a demo's code could only be a component file, while the configuration the hero shows is a plain module.

**Decision.** `Demo` runs a demo from `docs/demos/` in place, with no frame of its own, and hydrates when it scrolls
into view as `ComponentPreview` does. Its `source` names a demo file whose highlighted code the build hands the demo to
place, so code beside a live demo is still the checked file. A demo file is a component (`.tsx`) or a module (`.ts`)
that `ComponentSource` and `source` show; a route loads only the demos a page renders. The demos type-check with their
package, so a package with demos takes React as a dev dependency, and the site's styles name the folder as a Tailwind
source.

On a home, a `Section` whose only content is a code tag is drawn as the board's card: the title, intro and "more" link
on one side and the code on the other, as `Hero` places its code tag. The board's migration card draws the import as a
two-line diff; the removed line imports a package the repository does not install, so no checked file can hold it, and
the card shows the checked file with the new import alone while its intro names the change.

**Consequences.** A demo that runs the package's own code, such as tv's, stays in step with each release with no edit.
The Markdown twin and `llms.txt` carry a `Demo`'s source file, not the demo.

## A demo file shows excerpts by region

**Status:** Accepted; its caption is superseded by
[A caption tells a reader something](#a-caption-tells-a-reader-something)

**Context.** The "DiTestingHome" board quotes a hero excerpt, two tests that share their setup behind a toggle, and two
runner setups side by side, each captioned with the file and region it comes from. A demo file could only be shown
whole, and the di-testing demos are tests, which run nowhere in a page. Its requirements line also listed the browser
floor, which does not apply to a package that runs only under a test runner.

**Decision.** A demo file marks excerpts as examples do, with `// #region <name>` and `// #endregion`; one marker may
name several regions, so lines two excerpts share are written once, and a region marked in several spans shows them
joined by a blank line. `ComponentSource` takes a `region` and shows it under the file name with a "From … · region …"
caption, and a `Demo` hands its component every region of its `source` file, highlighted, beside the whole file. On a
home, a `Section` holding several code tags sets them side by side, and a `FeatureGrid` of `pairs` sets its cards two to
a row, each opening with the `problem` it removes. `Requirements` names the browser floor only for a package marked as
running in a browser, the packages `SUPPORT.md` lists under that floor.

**Consequences.** A demo file that is test code is still type-checked with its package; it is linted as a test, and no
runner executes it.

## A home section sets one figure beside its text

**Status:** Accepted; extends [A home runs its interactive demos in place](#a-home-runs-its-interactive-demos-in-place),
whose card held a section only when code was all it had

**Context.** The "ThemeHome" board sets three paragraphs beside the root document, and "TrackingHome" sets a paragraph
and a list beside a picture of the consent banner, with a closing line under the card. "TrackingHome" also names when
each step happens above its title, where a card shows the kind of page it links to. "ThemeHome" draws its split without
a card, which would make one section kind look two ways.

**Decision.** On a home, a `Section` that holds paragraphs, lists and exactly one `ComponentSource`, `Example` or
`ConsentFigure` is drawn as the card: what comes before the piece beside it, what follows under the card.
`ConsentFigure` pictures the banner in the banner's own words, as a figure with no landmark, link or button, and has no
Markdown. A `Feature` takes an `eyebrow`, which replaces the kind of its link. Both homes take "TrackingHome"'s card.

**Consequences.** A change to the banner's question changes its picture.

## Code shown on a page is read, not bundled

**Status:** Accepted

**Context.** The tracking guides show server functions and a Vite config, which no browser bundle can load, from the
same `docs/demos/` that holds the demos a page runs.

**Decision.** The build bundles only the demos a page runs. A file a page only shows as code is read, never imported.

**Consequences.** A demo that must run needs `Demo`, `ComponentPreview` or `Specimen` on the page that shows it.

## An API page names the subpath to import from

**Status:** Accepted

**Context.** A package may export from many subpaths, and a server-only one must never be imported through the root.

**Decision.** An API page names each path its exports are imported from, and each export names its own when there are
several. An export that two entries share is named by the first one `docs/api.json` lists.

**Consequences.** The order of `entries` in `docs/api.json` decides which path a reader is told to use.

## A site can ship more languages, Vietnamese first

**Status:** Accepted; ⌘K in each language is decided in
[Each language has a search index of its own](#each-language-has-a-search-index-of-its-own), the labels inside an
English page in [English content is English to its last label](#english-content-is-english-to-its-last-label), and the
folder of the English pages in
[The pages of a language have a folder of their own](#the-pages-of-a-language-have-a-folder-of-their-own)

**Context.** Every site is English only, and the owner wants more languages, Vietnamese first. The canvas's Language
boards draw the switcher and a page that has no translation yet. A translation needs an address, a place in the
repository and a rule for the pages it does not cover before any site is built for it.

**Decision.** A site shows the Language control only once it ships a second language; an English-only site is unchanged.
Vietnamese is the first.

- **Address.** English keeps its paths; every other language adds its prefix (`/vi/guides/…`), and each page is
  prerendered in each language. The address alone decides the language: there is no cookie, so
  [Preferences are two cookies on the shared domain](#preferences-are-two-cookies-on-the-shared-domain) stands, and no
  redirect.
- **Files.** A translated page is the file at the same path under `packages/<pkg>/docs/<lang>/`, inside the folder the
  [Charter](#charter) names. The shell's own labels, screen-reader text included, come from one message table per
  language, typed against English so a missing key fails `tsc`.
- **Control.** On desktop the Language menu's items are menu radio items: picking one selects it and opens the same page
  in that language. The phone menu sheet is a dialog, so there the same choices are links, the current one marked with
  `aria-current`.
- **Untranslated page.** Its prefixed address still exists. The shell speaks the chosen language; the page's own text is
  the English one, marked `lang="en"`, under a note that links the English page, and its canonical is the English
  address. The hreflang alternates, with `x-default` on English, list only the languages a page is translated into. API
  pages, code and captured output stay English in every language.
- **Consent.** A translated consent banner is a wording change, so `policyVersion` stays and no one is asked again.

**Consequences.** docs-content reads each `docs/<lang>/` tree beside the English one, and the site build writes the
canonical, the alternates, `sitemap.xml`, `llms.txt` and the `.md` twins for each language. ⌘K search per language is
not decided here; the rollout step that builds Vietnamese decides it first. A right-to-left language needs only `dir` on
`<html>`, since the shell uses logical properties.

## The canvas leads what it draws

**Status:** Accepted; the boards it names are set by
[The canvas is laid out from one list](#the-canvas-is-laid-out-from-one-list): each part, Markdown element and docs tag
has its own board on the `shared` page

**Context.** [The canvas designs what the sites lack](#the-canvas-designs-what-the-sites-lack) made the site the
reference once a part, page type or home shipped, so a board could change a shipped part only as a redesign. The Content
vocabulary board draws the Markdown and the tags a page is written in; under that rule it could only record what the
shell renders, not set what it lacks, such as a table that stays readable on a phone. The design is meant to come before
the site.

**Decision.** A board leads the site for everything a board fixes: structure, behaviour, states, styles, the shell's own
labels and where links lead. Its copy, code, members and numbers stay sample content.

- **A board ahead of the site.** Where a shipped part, page type or home differs from its board, the site changes to
  match, tracked in a GitHub issue. No entry here records the difference.
- **The pieces of a page.** The Content vocabulary board designs the Markdown elements the shell styles and every docs
  tag. A tag, or a Markdown element with no style yet, is drawn there before a page uses it.
- **One drawing per part.** Where a page board shows a part differently from the part's own board (Shell parts, Content
  vocabulary), the part's own board wins.
- **No board yet.** A state or layout no board draws is still built from the existing parts and tokens; the canvas draws
  it the next time it changes that part.
- **Decisions win.** A board that a decision rules out is not followed, as before.

**Consequences.** Gate 1 accepts a board that changes a shipped part as a design, and opens an issue for the site. Gate
2 compares every change to a part, page type or home with its board, not only the first build.

## Phone controls keep their desktop size

**Status:** Accepted

**Context.** Below 768px the shell stretched every control and row to 44px, so a phone page drew taller buttons, tabs
and toggles than the desktop one, and lists of links grew to twice their height. A note on the canvas draws phone
controls at their desktop size instead, and WCAG 2.2 AA (2.5.8) asks only for a 24px target.

**Decision.** A control is drawn the same on a phone as on a desktop; what grows below 768px is the area that takes a
tap.

- **Controls.** A button, tab, toggle item or standalone link takes the `hit-area` utility from `styles.css`: below
  768px an invisible layer 44px tall, or as tall as the control if it is taller, centred on it and as wide as it. In a
  row that wraps, such as a toggle group or the 404's package chips, the layer stops halfway into the gap between rows.
- **Stacked rows.** Phone menu links, footer links, menu items, search results, the on-this-page list, a file tree and
  the rows of a list keep their desktop height and take no layer, since a layer would reach the next row.
- **Fields.** A text field keeps its desktop height; it takes no layer.
- **The floor.** Every target is at least 24px tall, or stands 24px clear of the next one.

**Consequences.** A new phone target in the shell takes `hit-area` rather than a phone size. A layer inside a scrolling
container is clipped by it, so a control in a sideways strip keeps the part of its layer the strip shows.

## Each component has a page and a demo

**Status:** Accepted; where Usage takes its code is superseded by
[Usage shows the least code that renders](#usage-shows-the-least-code-that-renders), the rail a page keeps by
[A component page lists its category's components](#a-component-page-lists-its-categorys-components), where it gives its
props by [A component page shows the props most pages set](#a-component-page-shows-the-props-most-pages-set), and the
folder that holds the pages by
[The pages of a language have a folder of their own](#the-pages-of-a-language-have-a-folder-of-their-own)

**Context.** The Components tab shipped as a placeholder: its cards named an import path and opened the API page,
because no component had a page or a demo of its own. The "UiComponentPage" board draws a component's page beside the
gallery's category rail, and the "UiComponentsIndex" board draws each card with a thumbnail of the component. Gate 1
asked that every preview and example be the shipped `ComponentPreview` over a named demo file, that Usage go through
`ComponentSource`, that the part count be computed, and that no example claim what a component does not do.

**Decision.** A component package's gallery covers every component of its API outline with an authored page.

- **Files.** A component's page is `docs/components/<category id>/<slug>.mdx`, and its first demo
  `docs/demos/<slug>-demo.tsx`; the folders' `meta.json` lists them in outline order. The site build fails when a
  component lacks either file or a page sits in a folder its outline category does not name.
- **Address.** A page is `/components/<category id>/<slug>`, under its category's gallery page, so a component and a
  category that share a name, such as Form, never share an address.
- **Page.** The page keeps the gallery's category rail and shows the docs frame: its title and description, the page
  actions, how many parts the module exports and its import path, then the MDX and the previous and next components.
  Parts are the module's runtime exports named as components, read from the API reference, so the count follows the
  package. Usage is a `ComponentSource` region of the first demo; each example is a `ComponentPreview` over a demo file
  of its own. The page links its API page for props instead of repeating them.
- **Card.** A gallery card draws the component's first demo as its thumbnail, inert and hidden from assistive
  technology, beside the link that names the card and opens the page. The demos of the cards a gallery page shows first
  load with the page; the rest load when "Show all" or a filter reveals them.

**Consequences.** A new component in the outline fails the build until it has a page and a demo, and a component dropped
from it fails the build until its page goes. A demo is a thumbnail too, so it stays compact and starts with any overlay
closed, and it takes its ids from `useId`, since a page may show it more than once.

## A package site adds a Commands tab by convention

**Status:** Accepted

**Context.** The cli site documents each command from `describeCommands()` and shows a captured run of it, as the
"CommandReference" board draws. That data is generated, like the API reference, and a site renders it only through the
generator that owns it.

**Decision.** `docsSiteConfig` looks beside `docs/` again: a `docs/commands.json`, which `docs-capture` writes with the
runs under `docs/captures/`, serves `virtual:docs-shell/commands` and adds `/commands` and one `/commands/<name>` page
per command, a name's `:` written as `-`. The index groups the commands Write then Audit, from each one's `group`. A
command page shows the usage, the captured report and `--json` document behind `Tabs`, a table of the target and
options, and the exit code and config key sentence, which it drops for a command that reads no config. docs-content
skips `docs/captures/`, as it skips `docs/demos/`.

**Consequences.** Command pages are prerendered and searched like API pages and, like them, have no Markdown twin, no
page actions and no `llms.txt` entry. A `--json` capture is shown indented, the same document as the one line the CLI
prints; a report is shown as printed, its marks kept and named for a screen reader.

## A board may draw what does not exist yet

**Status:** Accepted; its "What still blocks a board" item is superseded by
[The design review blocks only on serious faults](#the-design-review-blocks-only-on-serious-faults)

**Context.** [The canvas leads what it draws](#the-canvas-leads-what-it-draws) put the design before the site, but the
design review still rejected a board for a feature, page or content no package, `docs/` page or decision held, and for a
note the code contradicted. Boards were redrawn to match unfinished code: the "UiComponentsIndex" board was cut to the
cards a placeholder gallery showed. A site that is not finished cannot judge its own design.

**Decision.** A board is never at fault for drawing what the site, a package or `docs/` does not have.

- **In review.** Gate 1 lists such a difference as a note that the board is ahead of the code. It does not block, it
  does not wait for the owner, and the board is not redrawn or removed for it.
- **On the site.** What a board draws ahead becomes a GitHub issue when it is to be built. Until its source exists, a
  page leaves it out, as before; the board keeps it.
- **What still blocks a board.** Its own faults: accessibility, rendered defects, missing states, parts drawn
  inconsistently, and an active decision or Non-goal that rules it out.

**Consequences.** A board changes for a design reason or a decision, never to match what has shipped. The canvas alone
does not say what exists; the packages and the sites do.

## The canvas is laid out from one list

**Status:** Accepted

**Context.** Most boards of the shell sat on one canvas page, in rows that mixed parts, overlays and page types, under
names that did not say which design they showed: "MobileDocs" was the phone version of "Main". Dark and phone boards
were files written by hand, and frames were placed by hand. Every guide, index and reference page was drawn whole, so a
piece that repeats, such as the outline rail or a page's title block, was drawn again on each board and drifted.

**Decision.** The canvas follows atomic design: it draws the pieces a page is made of, each once, and a whole page only
where the page is one of a kind. `project/boards.json` on the canvas names every board once, by page and row, and the
canvas-check skill's `boards.py` writes the rest from it.

- **Pages.** One for the hub, one per package and `shared`. A package's page holds its home and what only that package
  has, such as cli's command reference. What two sites share is drawn on `shared`.
- **Levels.** `shared` runs from atoms (ui's controls, color, type) to molecules, organisms and templates. A piece is
  built from its own level and the ones before it, never from a later one.
- **Page types.** A tutorial, an API page or a Commands index has no board of its own. It is a template and the parts in
  its body, and the "PageRecipes" board lists both for each type, with the board that draws each docs tag.
- **Drawn or derived.** A design is drawn once. Its dark, phone and state boards import it with other props or another
  width; `boards.py` writes them, every position and `canvas.json`, so none of these is edited by hand.
- **Dark and phone.** An atom, or a molecule drawn as a specimen, shows light and dark side by side. An organism has a
  dark board only when no template or home shows it in dark. No board pairs a phone width with dark: dark changes tokens
  and phone changes layout, so a phone board is checked in dark by turning on its `dark` prop.
- **Rows and columns.** A row holds one design and its versions, or a grid of designs that have none, such as the atoms.
  The versions of a design stand in fixed columns: the design, dark, phone, then its other states. The columns are
  shared by all rows under one title, so a phone board is found in one place, an empty column shows a version nobody
  drew, and a new state goes at the end of its row. `boards.py` refuses a list that breaks this order, the names below
  or the levels.
- **Names.** A board is named for its design, then its state, then `Dark` or `Phone`: `CommandPaletteHubPhone`. A part
  takes the name of its docs-shell component where one exists. `Main`, the docs page template, keeps the name the
  artifact opens on.

**Consequences.** A new board is a line in the list, and a drawn one its file as well. A change to a part shows on every
board that imports it, so review covers those boards too. A new page type is a row in "PageRecipes", and a board only
for a part it lacks. The canvas holds the design only; what is built is tracked in GitHub issues.

## The design review blocks only on serious faults

**Status:** Accepted

**Context.** Any fault a design review found rejected the work, a caption as much as a control no keyboard could reach,
and each re-review judged its boards from the start. A board with small faults went round after round, and each round
could find new ones.

**Decision.** A review rejects only for a fault that breaks the page for a visitor or the design it follows, and it runs
at most twice.

- **Blocking.** A control or state that does not work, an accessibility failure, a broken layout, a missing state, a
  part whose structure or behaviour differs from its board or between boards, a page built before the board it needs, or
  an active decision or Non-goal that rules the work out.
- **Should-fix.** Every other fault: a label, a caption, a link target that still leads somewhere sensible, a stale
  note, a small visual difference. It is fixed before the work is built or merged, and the fix needs no review.
- **One re-review.** It checks the blocking items of the first review and what their fixes changed. A fault the first
  review missed elsewhere is should-fix. What still blocks after it is fixed and proven by whoever fixes it, with no
  third review.
- **A new design is a new review.** A board redrawn to another design, not repaired, starts again.

**Consequences.** An accepted board can still have faults to fix; the issue or pull request lists them until they are
done. A serious fault found late no longer rejects the work, so its fix rests on the proof, not on a reviewer.

## Usage shows the least code that renders

**Status:** Accepted; supersedes where Usage takes its code in
[Each component has a page and a demo](#each-component-has-a-page-and-a-demo)

**Context.** A component page's Usage was a region of its first demo. That demo is also the gallery thumbnail, so it
shows several variants with realistic content, and Usage repeated the code its Code tab already held. Where the demo
kept its data in a constant outside the region, the code a reader copied named something it never declared. The
"UiComponentPage" board draws Usage as the few parts a component needs.

**Decision.** Usage is the `usage` region of `docs/demos/<slug>-usage.tsx`: the imports and the least code that renders
the component with an accessible name where it needs one. No page runs the file; type-checking and lint cover it like
any demo. A component whose first demo is already that short keeps the region in the demo. A region declares everything
it names, apart from a `children` prop.

**Consequences.** A component with a rich first demo has two files to change when its parts change. A reader copies code
that stands alone, and the rest of what a component does is left to Features and Examples.

## An example about an open overlay runs in a frame

**Status:** Accepted

**Context.** The "UiComponentPage" board draws a list open wherever an example is about the open list, while the site
showed a closed trigger, so nothing on the page showed what the text described. An overlay cannot simply open with the
page: a modal one locks the page's scroll, hides the rest of the page from a screen reader, takes the focus and covers
the page instead of the preview. `Select` has no non-modal mode.

**Decision.** `<ComponentPreview frame="sm | md | lg">` runs its demo in a frame of that height, and the demo opens its
overlay with `defaultOpen` or its counterpart. Every frame shows one page of the same site, `/demo-frame`, which reads
the demo's name from its query and has the site's styles and appearance but no chrome. The page is prerendered once and
empty, so a demo renders only in the browser and never shows a state it has only before hydration.

- **Opening.** The frame is inert, and `scrollIntoView` does nothing, until the overlays have settled, so the page keeps
  its focus and its place.
- **Keyboard.** A visitor who tabs into the frame lands where the overlay would have put the focus, or on its first
  control when it asks for none, and every overlay the example shows stays open. Tab leaves an open menu or listbox,
  which on its own would cancel the key, and moves on to the page. A dialog keeps Tab until Escape closes it, as it does
  anywhere.
- **Blur and resize.** The frame's window does not pass these on, since a list closes on them and takes the focus back.
  At a new width the demo starts again, open.

`ContextMenu` cannot be opened by a prop, so its example keeps its trigger, which says how to open it.

**Consequences.** A framed demo is not in the page's HTML: without JavaScript its box is empty. Each frame loads the
site's scripts again from cache, as it nears the screen. Only an example whose subject is the open overlay uses one. A
demo's media queries read the frame's width, not the window's.

## A package site adds a Presets tab by convention

**Status:** Accepted

**Context.** The typescript-config site documents JSON files, which have no exported symbols, so an API tab would be
empty. The "PresetReference" board draws what a reader needs from each file instead, all of it read from the preset
JSON.

**Decision.** `docsSiteConfig` looks beside `docs/` once more: a `docs/presets.json`, which `docs-capture` writes,
serves `virtual:docs-shell/presets` and adds `/presets` and one `/presets/<name>` page per preset. A preset page shows
how a project extends it, the options it sets, every option it resolves to with the file that sets each, and what the
build overlay changes. A preset that extends nothing drops the resolved options, which would repeat its own; an overlay
shows how to layer it and its own options. The index lists the presets first, under no heading, then the overlays.

**Consequences.** Preset pages are prerendered and searched like command pages and, like them, have no Markdown twin, no
page actions and no `llms.txt` entry. A typescript-config site has no API tab.

## A page's content renders once per page

**Status:** Superseded by [A page outlives its scripts](#a-page-outlives-its-scripts)

**Context.** A click on a `#fragment` link runs the route loader again, which hands the same page over as a new object.
A home then rendered its sections again, and React answers an update to a `<Hydrate>` that is still waiting by dropping
its server HTML. Every demo of the home still off screen collapsed to nothing, so the page lost their height as it
scrolled and stopped far from its target.

**Decision.** `PageContent` renders a page's compiled MDX and its layout context, and renders again only for another
page or layout. Every page type renders its MDX through it. `tests/unit/components/page-content.test.tsx` checks that a
waiting demo keeps its server HTML when the route hands the page over again.

**Consequences.** This keeps [Demos hydrate when they scroll into view](#demos-hydrate-when-they-scroll-into-view) true
after a navigation within the page. A tag may not rely on a new render to read something that changes while the page is
open; it subscribes to it.

## A site is measured from its live commit

**Status:** Accepted; what follows a refused deploy is set by
[A refused deploy is left for a later run](#a-refused-deploy-is-left-for-a-later-run), and when a site deploys by
[Sites deploy at set hours](#sites-deploy-at-set-hours)

**Context.** `.github/workflows/deploy-affected.yml` measured every site from one commit, that of its last run in which
all of them deployed. The Vercel plan limits how many deployments the account creates in a day, across its projects.
Once it refused a few, no run succeeded as a whole, so every push deployed the sites that were already up to date again
and spent the deployments the others waited for. Nothing retried a site until the next push.

**Decision.** `.github/scripts/stale-sites.mjs` asks Vercel which commit each site's live deployment was built from, and
the workflow deploys the sites whose build the changes since their own reach, by the task inputs in `turbo.jsonc`: a
test or one of the shell's own notes reaches none. A live commit newer than the run's is left alone, so running the
whole workflow again from an older commit takes no site back. The sites longest behind deploy first, one at a time, and
one that Vercel refuses for the daily limit waits for room before the next is tried. The workflow also runs on a
schedule, which catches up what a push left behind, and a run by hand does the same;
`.github/workflows/deploy-sites.yml` redeploys the sites it is given even when they are up to date. Each deploy ends
with a request to the live site. `.github/sites.json` lists the sites, their Vercel projects and their addresses.

**Consequences.** A refused, failed or cancelled deploy costs only its own site, and needs no one to notice it. The
state is Vercel's, so a deploy by hand counts, provided it is made from a commit on `main`. Finding the sites needs the
`VERCEL_TOKEN` secret, and fails the run when Vercel does not answer. The site of a released package still deploys
twice: when its version merges, and again once the tag that dates it exists.

## Dev builds the packages a site imports first

**Status:** Superseded by [A dev server runs from source](#a-dev-server-runs-from-source)

**Context.** Vite loads a site's config in Node, so the plugins this package and `internal/docs-content` give it come
from their built `dist/`, and Node keeps them for the life of the process. The pages render from `src/`. On a `dist/`
older than `src/`, every page answered 500 until the packages were rebuilt and the server restarted.
[The research note](../../docs/research/docs-site-dev-stale-dist.md) compares the ways out.

**Decision.** The `dev` task in `turbo.jsonc` depends on `^build`, so `pnpm dev` rebuilds a stale `dist/` before Vite
starts. Config-time code keeps loading from `dist/`; no config loader or Node condition points it at `src/`.

**Consequences.** `pnpm dev` waits for the builds the cache does not have. `vite dev` run by hand or through
`pnpm --filter` builds nothing, and an edit to config-time code needs a build and a restart.

## The hub answers the URLs it takes over

**Status:** Accepted

**Context.** The hub replaces the site that served `codefastlabs.com`, which rendered every package's records under
`/docs/<pkg>` and the component pages under `/ui`. Published READMEs, search engines and other people's pages link to
those URLs, and no site serves them.

**Decision.** `src/node/legacy-redirects.ts` gives the hub's build a permanent redirect for each of them, read from the
repository: a package's overview opens its site, a record such as `DECISIONS.md` or a page of `spec/` opens on GitHub,
and a component opens its page on the ui site. A pattern under each package and under the components catches the paths
no page is known for. Each `.md` twin follows its page. They are Nitro route rules, which the Vercel preset compiles
into routes the CDN answers before any page.

**Consequences.** A redirect follows its page: a component that changes category, or a record that moves into a folder,
needs no edit here. A path outside these stays the hub's own, so a page of the hub may not live under `/docs`, `/ui`,
`/components` or `/about`.

## The hub deploys with the other sites

**Status:** Accepted

**Context.** [Package sites build from main](#package-sites-build-from-main) kept the hub a preview deployed by hand,
with its own origin overridden, until it served `codefastlabs.com`. Moving the domain to that preview would publish
pages that name another origin.

**Decision.** The hub is listed in `.github/sites.json` with the address `codefastlabs.com`, and deploys like any other
site: when a change on `main` reaches its build, with no origin override. A release that publishes a stable package
redeploys it after the package sites, because its cards show every package's version while its build depends on only a
few of the packages. For the same reason `.github/scripts/stale-sites.mjs` calls the hub behind when any package has a
stable tag newer than its live deployment, so [a refused deploy](#a-refused-deploy-is-left-for-a-later-run) after a
release is made good.

**Consequences.** The domain moves to a deployment already built for it, and no one deploys the hub by hand.

## A dev server runs from source

**Status:** Accepted; the key a config-time module needs is superseded by
[A package has one `#` key per top-level folder](../../packages/typescript-config/DECISIONS.md#a-package-has-one--key-per-top-level-folder)

**Context.** A dev server that needs a build shows an edit to a docs plugin only after that build and a restart, and
fails on a `dist/` older than the checkout. Pages already render from `src/`; the site's config, the plugins it loads
and the API tab read `dist/`. Vite's default loader resolves a config's imports with conditions no option changes.

**Decision.** Every app's `dev` script runs Vite as `node --watch --conditions=source … --configLoader native`. Node
imports the config itself, so the `source` condition reaches every workspace package it loads, and restarts the server
when one of those files changes. `docsSiteConfig` has `docs-api` read the API from `src/` in dev. `.claude/launch.json`
runs the same scripts; a `PORT` in the environment wins over the port a script names. Builds keep Vite's default loader
and read `dist/`.

**Consequences.** A dev server starts on a fresh clone with no package built, and Turbo's `dev` task builds nothing. An
edit to a component is a hot update; an edit to config-time code restarts the server, and the open page reloads. A
config-time module outside `src/node/` needs a key of its own in `package.json#imports`
([why](../../packages/typescript-config/DECISIONS.md#code-a-dev-server-loads-in-node-resolves--to-one-ts-target));
`tests/e2e/node/vite-config.test.ts` fails without it.

## A component page lists its category's components

**Status:** Accepted

**Context.** [Each component has a page and a demo](#each-component-has-a-page-and-a-demo) kept the gallery's rail
beside a component's page. That rail names categories, so a visitor had to leave the page to see the components next to
it, while the menu lists every component. Between 768px and 1024px both showed, and disagreed. The "Category rail" board
draws the category open.

**Decision.** A component's page sits in the frame of every docs page, `DocsLayout`, with a navigation of its own.

- **What it lists.** `ComponentNav` names every category with its count and opens the page's own into its components, in
  outline order, as the pager walks them. The page is `aria-current="page"` and takes the fill; its category is
  `aria-current="true"` and stands out by weight alone.
- **Where it shows.** From 1024px, where the menu stops. The gallery and its category pages keep their own rail,
  categories only, from 768px.
- **The current entry shows.** The sidebar and the menu scroll on their own, and an entry that would be out of sight is
  brought to the middle, without moving the page. `useCurrentInView` does it when the box first shows and after another
  page renders, because the router first puts back where the box was scrolled. On the same page, the box stays as the
  reader has it.

**Consequences.** Every site's sidebar and menu open at the current page. The prerendered HTML cannot hold a scroll
position, so on a first load the box moves once the page hydrates.

## A component page shows the props most pages set

**Status:** Accepted

**Context.** [Each component has a page and a demo](#each-component-has-a-page-and-a-demo) had a page link its API page
for props instead of repeating them. Props are what most visitors look for first, and the link sent them to another tab,
where every part lists every prop. A table written by hand would drift from the package. The "Props table" board draws
one that is picked.

**Decision.** The API section of a component page opens with a `Props` tag and keeps its link to the whole reference.

- **Picked, not written.** The page names the parts and their props, as `Accordion: type, value; AccordionItem: value`.
  `pickProps` reads the rest from the API page the route has already loaded, for the table and for the Markdown twin.
- **What fails the build.** A part or a prop the reference lacks, which
  [an HTML attribute always is](../docs-api/DECISIONS.md#the-member-table-lists-a-wrapped-librarys-props-never-an-elements),
  and a prop with no description. Where a library writes none, `@codefast/ui` documents the prop on its own props type,
  with its default, so an editor shows the same line.
- **What a row says.** The first paragraph of the description; the API page has the rest. Most props are optional, so
  only a required one says so. The default column goes when no row has one.
- **The API page's table** shows defaults by the same rule, and marks a required property beside optional ones. The
  reference writes a string default in double quotes, however the comment does.

**Consequences.** A prop that is renamed or removed fails the site build until the page's pick follows. Features keeps
what a table cannot say, and repeats no row.

## A refused deploy is left for a later run

**Status:** Accepted; its case against a runner that sleeps is superseded by
[Sites deploy at set hours](#sites-deploy-at-set-hours)

**Context.** [A site is measured from its live commit](#a-site-is-measured-from-its-live-commit) had a deploy that
Vercel refuses for the daily limit wait for room before the next site is tried. The wait held a GitHub runner that did
nothing but sleep, and a push that reaches every site could hold one for hours. Each site also had a job of its own,
which checked out and installed the repository again for a short build.

**Decision.** `.github/workflows/deploy-sites.yml` deploys its sites in one job. `.github/scripts/deploy-sites.mjs`
builds, deploys and checks them one at a time, in the order given.

- **The first refusal ends the run.** The sites after it would be refused too, and the room Vercel makes next must go to
  the site longest behind, which the next run puts first.
- **A later push or the schedule picks up the sites left**, since their live commit is still behind. The schedule asks
  for a run every hour, because GitHub starts scheduled runs late and skips some.
- **A release counts as a change.** A site dates a release from its tag, which no build input holds, so
  `.github/scripts/stale-sites.mjs` also calls a site behind when its package has a stable tag newer than the live
  deployment. Without it, nothing would redo a refused deploy that follows a release.
- **A run that leaves sites behind passes with a warning**, except a run by hand, which fails: it can name a site that
  is up to date, and no later run would find that one.
- **The sites build one after another**, not side by side: a prerender answers its own requests in the build's process,
  and on a busy machine those time out.

**Consequences.** No runner waits for Vercel. On a day with many merges, a site can stay behind `main` until a scheduled
run finds room. A build that fails, a deploy that fails for another reason or a site that does not answer still fails
the run and costs only its own site.

## A page has one address

**Status:** Accepted

**Context.** Vercel serves a prerendered page with and without a slash at the end of its address. The page is drawn for
the address without it, while the router in the browser reads the one the visitor came by. The navigation of the guides
looks the page up by that path, so a guide opened with the slash showed the links of the whole site, and React drew the
page again from nothing. Start's own server redirects such an address, but Vercel answers a prerendered page before it
asks that server.

**Decision.** `src/node/slash-redirect.ts` holds one Vercel route, and `docsSiteConfig` puts it before every other: a
path that ends in a slash answers with a permanent redirect to the path without it, and keeps its query.

**Consequences.** The shell may compare `pathname` as it is. An address
[the hub takes over](#the-hub-answers-the-urls-it-takes-over) takes two redirects when it ends in a slash. The route is
Vercel's alone: a build served by a server that adds the slash to a folder, as Python's does, still shows the fault.

## An edit to a page deploys its own site

**Status:** Accepted; which sites an edit to a translation deploys is set by
[An edit to a translation deploys every site](#an-edit-to-a-translation-deploys-every-site)

**Context.** [A site is measured from its live commit](#a-site-is-measured-from-its-live-commit) by the task inputs in
`turbo.jsonc`. Every file of a package but its tests was an input of the package's build, which compiles `src/` alone,
so an edit to one page of `@codefast/ui` reached every site that draws with the shell. A page of `@codefast/cli` reached
them for a second reason: the root `package.json` listed the package, and Turbo takes a change to a package the root
depends on, or to one below it, as a change to everything.

**Decision.** The `build` inputs in the root `turbo.jsonc` leave out `docs/`. A site's own `turbo.jsonc` names what its
build reads outside the packages it depends on: its package's `docs/`, for the hub the API outline its redirects come
from, and for `@apps/web` the documents of every package. The root depends on no workspace package: its scripts run the
cli by path, and `codefast.config.js` takes its type from there too.

**Consequences.** An edit to a page deploys one site, and the plan's daily limit goes to the changes that need it. A
site whose build starts to read another file has to name it, or an edit to that file waits for the next change that does
reach the site.

## Every page is checked before the merge

**Status:** Accepted; what a site's build does with a demo that throws is set by
[A page is written whole or the build fails](#a-page-is-written-whole-or-the-build-fails), and that CI builds the sites
as well by [Every page is opened before the merge](../site-check/DECISIONS.md#every-page-is-opened-before-the-merge)

**Context.** A site is built for the first time in its deploy, after the merge. The guard that stops an unknown tag, a
dead link or a missing demo runs in that build, so a wrong page of eight sites could reach `main` and stop a deploy.
Only the pages of `@codefast/ui` met the guard in a test, which repeated the site's facts, addresses and list of guides
by hand. Nothing in CI checked the types of the sites.

**Decision.** `src/node/site-content.ts` finds what a site's pages are compiled with, and the site's Vite config and a
test of the shell both take it from there. For each site the test hands it to `checkDocs` of `@internal/docs-content`,
which runs every page through the plugins of its compile and then writes it as Markdown, with the props it picks from
the API reference. The reference is read from `src/`, so the test needs no build. CI type-checks every workspace.

**Consequences.** A wrong tag, link, demo, region or pick, or an export that `docs/api.json` leaves out, fails the pull
request that brings it, and the test names every wrong page. A new page edits no test. The check takes seconds, because
it draws nothing: a demo that throws while its page renders is met in the site's build, before the merge only when the
author runs it. Building the sites in CI would catch that as well, at the price of nine site builds for each change to
the shell.

## A page's Markdown is read at its address

**Status:** Accepted

**Context.** "Copy page" took its text from a module that held the Markdown of every page, so one press downloaded the
text of the whole site. The build wrote that text a second time for the `.md` files, and each option of it was handed to
both by hand; all of them were optional, so a forgotten one passed the type check. The dev server answered no `.md`
address. A browser also refuses a copy that starts too long after the press, which a copy that waits for its download
meets on a slow connection.

**Decision.** `docsContent` hands out its pages and writes each as Markdown, as `docsApi` hands out the reference, and
`docsPrerender` and `docsSiteOutput` take them from there. A build writes the text of each page to its `.md` address,
and a dev server answers that address with the same text. "Copy page" downloads the address of its own page. It starts
the copy at the press and hands the browser the download as a promise.

**Consequences.** One press downloads one page. What the Markdown needs is declared in `PageToMarkdownOptions` and given
in `src/node/site-content.ts`; the files, the dev server and
[the check before the merge](#every-page-is-checked-before-the-merge) all follow. A dev server writes the text when it
is asked for, so an edit shows on the next request. `llms.txt`, the sitemap and the search index exist only in a build.

## One set of components draws every code panel

**Status:** Accepted; the folder that holds the parts is set by
[The shell's modules are sorted by subject](#the-shells-modules-are-sorted-by-subject), when the code box has a name by
[A box says that it scrolls only while it is a Tab stop](#a-box-says-that-it-scrolls-only-while-it-is-a-tab-stop), and
the box of a command by [A command stands on one line](#a-command-stands-on-one-line)

**Context.** A code panel was a set of class names, put together by hand in each tag and page that shows code, and the
copies had drifted apart. Most panels cut their focus ring off at the frame, the signatures had no name for a screen
reader, some tabs were too low for a finger, and no panel announced a second copy.

**Decision.** `src/components/code/` holds the parts.

- **`CodePre`** is the one box that code scrolls in. Its name is a required prop, and its focus ring lies inside its own
  edge, round where the frame is. It is the one Tab stop for its code: the tab panel around it is none.
- **`CopyButton`** owns the live region that says how a copy went and empties it afterwards, so that every copy is a
  change to announce.
- **`CodeBlock`, `CodeTabs` and `CodeSnippet`** are the panels: one view under a header, a tab for each of several
  views, and code that something beside it already names, with no header.
- **Generated HTML** holds highlighted lines alone. A `<pre>` in it would be a box of its own, with no name.

**Consequences.** A tag or a page that shows code picks one of the three panels, names the code and writes no class for
it. A change to how a panel looks or behaves edits one file. A box that scrolls something else, such as a table, takes
its ring from `ScrollRegion`, inside its edge as well. A demo cannot import the shell, so one that draws a code box of
its own keeps these rules by hand.

## A box that scrolls is a Tab stop only while it scrolls

**Status:** Accepted; its name and its role follow the stop by
[A box says that it scrolls only while it is a Tab stop](#a-box-says-that-it-scrolls-only-while-it-is-a-tab-stop)

**Context.** Every box of the shell that can scroll, a code panel or a table, was a Tab stop at every width. On a
desktop most of them hold their content whole, so whoever goes through a page by keyboard stopped at box after box where
the arrow keys do nothing. `@codefast/ui` settled the same question for
[its own parts](../../packages/ui/DECISIONS.md#a-part-that-scrolls-is-a-tab-stop-while-it-holds-no-other).

**Decision.** `ScrollRegion` takes its Tab stop from ui's `useScrollTabStop`: it is one while its content overflows and
holds nothing else that Tab stops at, such as a link in a table, from which the arrow keys scroll too. A box that has
the focus keeps its stop, since taking it away would drop the focus. The boards draw `tabindex="0"` on every such box,
since a board measures nothing; the site does not follow that attribute.

**Consequences.** What stops Tab on a page depends on the width of the window. The prerendered HTML holds no stop:
Chrome, Edge and Firefox stop at a box that scrolls by themselves, and Safari does once the page has hydrated. A demo
cannot import the shell or ui, so the few boxes that demos draw are still stops at every width.

## The privacy page is one Markdown file

**Status:** Accepted; the folder that holds the file is set by
[The pages of a language have a folder of their own](#the-pages-of-a-language-have-a-folder-of-their-own)

**Context.** The hub's privacy page was written twice: as React in its route, and by hand in a file that only its
Markdown came from. The two had drifted. That the sites measure no ads, and what a Global Privacy Control signal does,
stood on the page alone.

**Decision.** `apps/hub/docs/privacy.mdx` is the whole page, and its Markdown comes from it, as on every other page.

- **The visitor's choice.** `PrivacyChoices` is the switch over analytics. A file cannot hold a switch, so its Markdown
  says where to find it.
- **What the sites store.** `StoredItems` lists every entry of `privacy-facts.ts`, as a table on the page and in the
  Markdown, then the note the page adds to it.
- **Facts in the text.** A page may name a fact in a sentence too, as in "`{{Cookies}}` cookies". `privacy-facts.ts`
  gives every site the counts that the privacy page states.
- **An aside beside the text.** `StandalonePage` takes `aside` for a page whose file opens with a tag drawn as an
  `<aside>`. The tag comes first, so the Tab key meets it before the text at every width. The frame gives it its place:
  beside the text where both fit, above it elsewhere.
- **Two looks for `FeatureGrid`.** `rows` sets its features in one card and `panels` sets each on a quiet fill, as the
  "HubPrivacy" board draws them.

**Consequences.** A new cookie is one entry in `privacy-facts.ts`: the table, the counts in the text and the Markdown
follow it. A site's Vite config reads that file and `preferences.ts` from source, so neither may import code from a
published package. Every site downloads the two tags with the others, though only the hub draws them.

## The cookies are set again when the page is hidden

**Status:** Accepted; supersedes when the shell calls the route in
[Each site re-issues the cookies from its own server](#each-site-re-issues-the-cookies-from-its-own-server)

**Context.** The shell asked the server right after every change. An answer carries the preferences as they were when
its request left, and the browser stores them whenever it arrives. After two choices within one round trip, the first
answer put the first choice back, the page took that for a change and asked again, and the two chased each other: the
page flashed between light and dark, and a visitor who had just refused analytics could end up measured.

**Decision.** The shell asks only while nobody can choose: once a session, and when a preference has changed since the
last answer.

- **A hidden page** may be shown again, so its request is dropped when the visitor comes back, and the next time the
  page is hidden asks again.
- **A page that ends** sends a `keepalive` request, which outlives it. A hidden page does not use one, because Chrome
  runs it to its end even after the page has dropped it.

Letting the newest choice win was the other way. The consent record holds the time of its choice, but the appearance
does not, so that would settle only one of the two.

**Consequences.** Until the page is hidden, a choice stands in the cookie that the script wrote, well within what Safari
allows. A choice made on a second Codefast page while a request of the first still runs can be undone, but only once: no
page asks while it is shown, so nothing chases it.

## Sites deploy at set hours

**Status:** Accepted; supersedes when a site deploys in [Package sites build from main](#package-sites-build-from-main)
and in [A site is measured from its live commit](#a-site-is-measured-from-its-live-commit), and the case against a
runner that sleeps in [A refused deploy is left for a later run](#a-refused-deploy-is-left-for-a-later-run)

**Context.** Vercel limits how many deployments the account creates in a day, for all its projects together. Every merge
deployed the sites it reached at once, so a few changes to the shell used up the day. The merges after them waited for
room that opened by chance, and nobody could tell when a change would be live.

**Decision.** A merged change goes live at the next of the hours that `.github/scripts/next-deploy-hour.mjs` lists, from
morning to night in Vietnam. A site deploys at most once at each hour, and the hours are few enough that every site at
every hour stays under the limit, with room for runs by hand and for the account's other projects.

- **Only a site that is behind makes a run wait.** `.github/workflows/deploy-affected.yml` first compares the live sites
  with `main`, and ends there when none is behind. On a day without merges no runner waits and nothing deploys.
- **The run that waits covers every merge until its hour.** Then `.github/workflows/deploy-sites.yml` checks out the
  newest `main` and compares again. Runs go one at a time and none is cut short. GitHub keeps the newest of the runs
  behind it, which compares again when its turn comes.
- **The wait holds a runner.** GitHub starts scheduled runs late or never, and a start from outside needs a token that
  can act on the repository. At most one runner sleeps, and a public repository does not pay for it. GitHub ends a job
  before the night is over, so two jobs share it.
- **A release starts a run** once its tags exist, and that run waits like any other.
- **A run by hand of `deploy-sites.yml` does not wait.** It deploys each site that is behind, or redeploys the sites it
  is given.

**Consequences.** A merge after the last hour is live the next morning. A new site or a new hour takes from the room
left under the limit, so adding one can mean giving up another. A run that waits keeps the workflow files of the commit
that started it but takes the scripts from the newest `main`, so a change that needs both can fail that run; the next
one has both.

## A docs package exports only what someone uses

**Status:** Accepted

**Context.** `exports:generate` wrote an entry for every built file of the four docs packages. So their manifests did
not say what a site may import, nearly every new file changed them, and Knip saw no unused code: it takes a file that a
package exports for one that is used.

**Decision.** `docs-shell`, `docs-content`, `docs-api` and `docs-capture` list by hand what a site or another package
imports, and nothing else. `codefast.config.js` keeps the lists with `preserve`, and Knip reads them with
`includeSubpathExports`.

**Consequences.** A new tag or component edits no manifest. A site that imports a module the shell does not offer fails
its type check, and the entry comes with the route that needs it. An entry, an export or a file that nobody uses fails
`pnpm knip`, so a name that only its own file reads is not exported. A file that is started by its path, such as the
runner of `docs-capture`, is an `entry` in `knip.json`. A published package keeps a generated list, since the people who
use it are outside the repository.

## One frame draws every docs page

**Status:** Accepted; what `SourceCaption` says is superseded by
[A caption tells a reader something](#a-caption-tells-a-reader-something)

**Context.** A docs page was put together in two places. Its route wrapped it in the sidebar and the main landmark, and
the page wrote its own title and lead, worked out the pages before and after it, and some wrote their own source
caption. A route without the wrapper had neither sidebar nor landmark, and nothing failed. The eight kinds of page had
started to write the same parts in different ways.

**Decision.** `DocsFrame` draws everything around the body of a docs page: the sidebar, the main landmark, the
breadcrumb, the title block and the outline. A page gives it the texts, the folders above it and a body, and a page with
a navigation of its own gives that too. The parts a body repeats are shared: `SourceFileRow` under the title,
`SourceCaption` for what a block is generated from, and `Pager`, which finds its neighbours in the list it is given. A
route loads the data and renders the page, with nothing around it.

**Consequences.** A new kind of page is its body. What every title needs, such as the language it is written in, goes in
one place. The first folder above a page also names its section in the search, so an index has none. The homes, the
gallery, the 404 and the pages that stand alone keep frames of their own.

## A package's folder sets up its site

**Status:** Accepted; the folder that holds the pages of a section is set by
[The pages of a language have a folder of their own](#the-pages-of-a-language-have-a-folder-of-their-own)

**Context.** Each package site stated its version, its tabs, its records and the folder of its pages by hand, and the
package's folder shows all four. A package that gained a section had no tab for it until someone edited the site, and
nothing failed. For the version alone, a site put its package's whole `package.json` in the script of every page. A link
to a record went to `main` when the last release lacked the record, a rule from when a site was built from that release.

**Decision.** `packageSite(id)` returns all the settings of a package's site from the package's folder, which is read at
build time with the other package facts. A record is linked when the folder has it. A tab stands for what `docs/` holds:
an index page in `guides/` or `examples/`, a `components/` folder, or `commands.json`, `presets.json` or `api.json`.
Both have one order on every site. Every link to a record points at the commit the site is built from. The hub has no
package and states its own settings.

**Consequences.** A package that gains a section has its tab with no edit to its site, which needs only the section's
routes. A renamed folder would take a tab away without a word, so a test names the tabs and records of every site. A
site lists its package as a dependency although it imports nothing from it: the package is then built first, and a
change to it deploys the site.

## A page loads only what it shows

**Status:** Accepted

**Context.** Every page loaded code that only some pages show. The gallery's page was in the main script, because its
routes took their loader from the page's own module and other pages read its data there. One map held a component for
every tag, so a guide loaded all that draws a home. A demo that names its package's version imported the whole
`package.json` for it.

**Decision.** How a module is cut decides what a page loads.

- **Pages.** A page's module exports components alone. The data its route loads, or that another page reads, is in a
  loader module, such as `gallery-loader`.
- **Tags.** `docsComponents` draws the tags any page may hold, and `homeComponents` adds
  [the home tags](../docs-content/DECISIONS.md#home-tags-sit-only-on-a-home). Only the frames of a home and of a page
  that stands alone import the second.
- **Demos.** `Demo` and `Specimen` hand their component the version of the site's package.

**Consequences.** A test fails a page's module that exports anything but components. A new tag goes in the map of its
kind, and `tsc` fails while it is in neither. The bundler cuts the scripts along these modules, which only a build
shows, so a change of the cut is measured on a home, a guide and a component page.

## Each language has a search index of its own

**Status:** Accepted; that the indexes of a language are merged is superseded by
[⌘K searches each site on its own](#k-searches-each-site-on-its-own)

**Context.** [A site can ship more languages, Vietnamese first](#a-site-can-ship-more-languages-vietnamese-first) left
⌘K to this step. Pagefind searches every index it has loaded by the rules of one language, the page's. It has none for
Vietnamese, so an English word typed on a translated page would miss most of the pages that use it, and most pages are
in English. It drops the marks of a letter, but a `đ` is a letter of its own, which readers type as `d`.

**Decision.** English has one index and every other language its own.

- **Index.** English keeps `/pagefind/`. Another language is at `/pagefind/<lang>/` and holds only the pages translated
  into it; the pages left in English and the API reference are in the English index alone.
- **Search.** On a translated site ⌘K asks two indexes, each through its own copy of Pagefind's client: the language's,
  merged from the sites that ship it, and the English one, merged from every live site. Of what they add to the titles
  and headings ⌘K lists itself, the language's results come first. A page with a translation is listed once, by its
  translated title, whichever index found it.
- **Address.** A result opens in the reader's language on every site that ships it, an untranslated page under its note,
  and in English on the others.
- **Letters.** Marks never count. A word with a `đ` is indexed with a `d` too, and ⌘K folds both on the titles and
  headings it lists itself.

**Consequences.** The languages of a site are the folders of its package's `docs/`, which every site's build reads, so
⌘K asks only for an index that should exist. A probe still comes first, as
[Search merges only live sites, probed first](#search-merges-only-live-sites-probed-first) asks.

## The router takes the language off the address

**Status:** Accepted

**Context.** [A site can ship more languages, Vietnamese first](#a-site-can-ship-more-languages-vietnamese-first) gives
each page an address in every language. TanStack Start has two ways to serve them: a `{-$lang}` segment in the path of
every route, or the router's `rewrite`, which stands between the browser's address and the routes. The first puts a
language in every route file, link and manifest entry of every site, the ones that ship English alone included.

**Decision.** `docsRouterOptions` reads the language off the address the page was asked for, on the server and in the
browser alike, and makes the router for it. On an English page the router has no `rewrite`. In another language it takes
the prefix off each address it reads and puts it on each one it writes.

- **Paths.** A route, a `Link`, the manifest and a page's own links name the English path alone. A plain `<a>` to a file
  of the site, such as `llms.txt`, asks `languagePath` for its address.
- **Loading.** The pages and the message table of a language are modules of their own, which only its own addresses
  load.
- **Changing it.** A link to the page in another language is a plain `<a>`, since a router speaks one language.

**Consequences.** A site ships a language by having its folder under `docs/`; no route changes. The routes read the
manifest from the router's context and the parts from `useDocs`, never from the module that holds the English one.

## English content is English to its last label

**Status:** Accepted

**Context.** [A site can ship more languages, Vietnamese first](#a-site-can-ship-more-languages-vietnamese-first) keeps
the shell in the reader's language around a page that has no translation yet, and marks the page's text as English. The
two meet inside the page: the Copy button of a code panel, the headings of a props table and the words around a demo
come from the shell. Each would need a mark of its own, and a screen reader would read one that is forgotten in the
wrong voice.

**Decision.** What is English on a page in another language stands in `EnglishContent`: one `lang="en"` marks it, and
the parts inside speak English too, down to the labels only a screen reader says. It holds the body of a page with no
translation yet, a demo on a translated page, and the whole of a page built from the package's data, such as the API
reference, its sidebar and outline included.

- **Around it.** The header, the footer and, beside an authored page, the sidebar, the breadcrumb, the note, the page's
  actions and the pager keep the reader's language. An English title they show is marked where it stands.
- **The note.** Only a page that can be translated has it, so the API reference has none.

**Consequences.** A new tag or part speaks the right language with no thought for this. The body of a page with no
translation is the one its English address shows, so the note may say that the text below is in English.

## A link between the sites keeps the reader's language

**Status:** Accepted; whether a site's `turbo.jsonc` names the folders it reads is set by
[An edit to a translation deploys every site](#an-edit-to-a-translation-deploys-every-site)

**Context.** The header, the Packages menu, the footer, the 404 page and the package cards link the other sites, and
each site ships its languages at its own pace. No cookie carries a language
([A site can ship more languages, Vietnamese first](#a-site-can-ship-more-languages-vietnamese-first)), so the link
alone can keep a reader of Vietnamese from landing in English and choosing again.

**Decision.** `siteHref` and `sitePageUrl` take the language of the words around the link. The address gets its prefix
where the site it names ships that language, and is the English one where it does not. `virtual:docs-shell/languages`
says what each site ships, read from the folders in every package's `docs/`. A link written in a page's own text leads
where its author says.

**Consequences.** A new language needs no edit to a link. A site's build reads the folders of the others, and its
`turbo.jsonc` does not name them: an input is a file, so every edit to a translation would deploy all the sites, against
[An edit to a page deploys its own site](#an-edit-to-a-page-deploys-its-own-site). The other sites link a new language
from their next deploy on, and its English pages until then.

## A search result holds the words typed

**Status:** Accepted; how far ⌘K reads is decided in
[⌘K lists a site's own pages first](#k-lists-a-sites-own-pages-first), and which words the English index is asked for in
[A word without marks may be Vietnamese](#a-word-without-marks-may-be-vietnamese); that half of an English word is
enough is superseded by
[A page has the word typed, or its index has a form of it](#a-page-has-the-word-typed-or-its-index-has-a-form-of-it)

**Context.** Pagefind answers any query. Where no page has a word, it takes the longest word of some page that the typed
one starts with, be that a single letter, so a word nobody wrote lists a dozen pages. On a translated site a query also
runs on the English index ([Each language has a search index of its own](#each-language-has-a-search-index-of-its-own)),
which has no Vietnamese word, and would list unrelated English pages under every search.

**Decision.** ⌘K lists a full-text result only when its page holds each word of the query.

- **Holding a word.** A word that Pagefind matched on the page has the typed one in it, letters and digits alone,
  without marks or case. Half of an English word is enough, three letters at least, because its ending may be another on
  the page: `disposing` finds `disposed`. Vietnamese words have no endings, so a Vietnamese page is asked for the whole
  word.
- **Marks.** A word typed with marks is not an English one. The English index is asked for the other words of the query,
  and not at all when there are none.
- **Reading on.** What a result matched is known only once its record has loaded. ⌘K reads the best results first, and
  goes further down the list only where some of them fall out.

**Consequences.** A word no page has gives "No results". A language added to the shell has to say whether its words
change their endings, or the type check fails.

## ⌘K lists a site's own pages first

**Status:** Accepted; where the pages of a site that answers late go is decided in
[⌘K searches each site on its own](#k-searches-each-site-on-its-own)

**Context.** Pagefind scores a page within the index of its own site, where a word weighs the more, the fewer pages have
it. In one list of all sites that puts the site which is about a word last: for `container`, `di` would list pages of
`ui` and `tracking` before its own, and the hub none of `di` at all. Without that weight the order is right, but a site
that lacks the word moves up as well: it answers with pages that have only the first letters, which the weight kept
down.

**Decision.** ⌘K asks every site on its own and puts the answers together itself.

- **Order.** A package site lists its own pages, then the best of the other sites, each part with its own limit. On a
  translated site both languages of the first part come before the second. The hub has few pages of its own and ranks
  them among the others.
- **One scale.** Before pages of several sites are compared, the weight the words have on each site is taken out of
  their scores. What is left says how much of a page is about the words.
- **The best of each.** ⌘K reads only as many pages of a site as it may list, and drops those that do not
  [hold the words typed](#a-search-result-holds-the-words-typed). So a site without the word takes no place from one
  that has it, and no other site fills the list alone.

**Consequences.** The weight comes from the formula Pagefind ranks by, BM25, which its client does not tell. An upgrade
of Pagefind that changes its ranking is checked by a search on the hub for a word of each package.

## A site draws its own icons and link preview

**Status:** Accepted; which files of the logo the hub keeps is superseded by
[The logo hands over its files](#the-logo-hands-over-its-files)

**Context.** A link in a chat or a social network shows the picture its page names, and older browsers and phones ask
for an icon that is no SVG. A picture drawn by hand and kept in the repository goes stale without a sign: nothing fails
when a package changes what it says of itself.

**Decision.** The build draws them beside the pages, from the mark's own geometry and colors.

- **Link preview.** `og.png` shows the package's name, the title of the site's home and the address; the hub's shows its
  title alone. There is one per language, as there is one `llms.txt` per language, and every page of the site names it.
  It holds no version, which would change at every release. A title that needs more than three lines there fails the
  build, as a fourth would lie over the address.
- **Icons.** `favicon.ico` for browsers that take no SVG icon, and `apple-touch-icon.png` for a phone's home screen.
- **Files to take away.** The lockups and the app icon the brand page offers, and the README's banner, are kept in the
  hub's `public/`, since a person downloads them or GitHub shows them. `pnpm --filter @apps/hub generate:brand` draws
  them with the same code.

**Consequences.** A new package site has its icons and its preview without a file of its own. A dev server has none of
them, as it writes no file.

## The shell's modules are sorted by subject

**Status:** Accepted; supersedes where the parts of a code panel are in
[One set of components draws every code panel](#one-set-of-components-draws-every-code-panel)

**Context.** Most modules of the shell lay loose in two folders. The root of `src/` held whatever draws nothing, and
`components/` held whole pages, the frame around them and small parts side by side. The code of a subject could be found
by name alone, and `components/` and `tags/` imported each other.

**Decision.** A folder under `src/` is one subject, and it takes code only from the folders before it in this table.

| Folder      | Holds                                                                               |
| ----------- | ----------------------------------------------------------------------------------- |
| `lib/`      | Helpers that know nothing of a site                                                 |
| `messages/` | The languages the shell speaks, and its words in each                               |
| `site/`     | Which site this is, what the packages are, and the links to them                    |
| `search/`   | What ⌘K searches                                                                    |
| `data/`     | What the route of a page loads, and where the pages of each section are             |
| `privacy/`  | The visitor's preferences and consent                                               |
| `parts/`    | Small pieces that tags, the frame and pages share, with those of a code panel       |
| `tags/`     | One component for each tag of the MDX vocabulary                                    |
| `frame/`    | What stands around every page: header, sidebar, outline, footer, ⌘K, consent banner |
| `pages/`    | One component for each kind of page                                                 |
| `routes/`   | What the route files of a site call                                                 |
| `node/`     | The site build                                                                      |

- **The order is checked.** `pnpm cli:audit:layers` reads it from the `audit.layers` entry in
  [`codefast.config.js`](../../codefast.config.js), and refuses a folder the entry does not name.
- **A type may come from any folder**, since a build leaves nothing of it behind.
- **An entry of `exports` is the path of its module**, so the import line of a route says where the code is.

**Consequences.** A new module goes to the folder of its subject. Where the check refuses what it imports, the piece
both sides need belongs in a folder before them. A new folder is a row here and a line in the config.

## The pages of a language have a folder of their own

**Status:** Accepted; supersedes where the files of the English pages are in
[A site can ship more languages, Vietnamese first](#a-site-can-ship-more-languages-vietnamese-first),
[Each component has a page and a demo](#each-component-has-a-page-and-a-demo) and every other entry that names one

**Context.** The English pages lay right in a site's `docs/`, among the demos, the captured runs, the data that the
reference pages are built from and the folder of each other language. Whether a folder there held pages was known by a
list in the code, and English was the one language with no folder to look in.

**Decision.** `docs/<language>/` holds the pages of one language, and English is in `docs/en/` as Vietnamese is in
`docs/vi/`. What lies right in `docs/` serves every language: `demos/`, `captures/`, `api.json`, `commands.json` and
`presets.json`.

- **Path.** A page is at the same path in the folder of each language that has it. The order of the pages is in the
  `meta.json` of `docs/en/` alone.
- **Address.** It counts from the folder of the language, so an English page keeps an address with no language in it.
- **A page outside.** The build fails on a page in no folder of a language the site ships, and names it. It would
  otherwise be missing from the site with nothing said.

**Consequences.** The folders of `docs/` list the languages of a site. To add, move or remove a page is to do the same
at one path in each of them, and the build names a translation left without its English page.

## The shell keeps its own tables of words

**Status:** Accepted

**Context.** TanStack has no library for languages. The
[guide of its Router](https://tanstack.com/router/latest/docs/framework/react/guide/internationalization-i18n) leaves
the choice open and shows a pattern with Paraglide. The guide's routing is what
[The router takes the language off the address](#the-router-takes-the-language-off-the-address) does. A page is an MDX
file in each language, which no such library holds, so one could replace only the shell's own words.

**Decision.** The shell takes no library for languages. Its words stay in `messages/`, one typed table for each.

- **A missing word fails `tsc`.** Paraglide needs a command of its own in CI, `inlang check`, to find one.
- **A page loads the words of its language alone.** Paraglide puts every language in each message.
  [Its build for one language at a time](https://paraglidejs.com/compiling-messages) does not support an app on TanStack
  Start.

**Consequences.** Someone who translates the shell edits TypeScript. Look at a library again when a translator needs
another format, or when Paraglide can build TanStack Start for one language at a time.

## A word without marks may be Vietnamese

**Status:** Accepted; supersedes the bullet on marks in
[A search result holds the words typed](#a-search-result-holds-the-words-typed); how a word without the form of a
Vietnamese one is found is superseded by
[A page has the word typed, or its index has a form of it](#a-page-has-the-word-typed-or-its-index-has-a-form-of-it)

**Context.** Vietnamese writes many of its words without marks, such as `vi`, `so` and `theo`, and many readers leave
out the marks of the others. Taken for an English word, each lists the English pages that have a word starting like it:
`phạm vi` lists those with `via` and `Vite`.

**Decision.** Search tells a Vietnamese word by its form. It is always one syllable, and only so many sounds make one.
`BARE_WORDS` in `messages/languages.ts` holds the two forms a word without marks can have.

- **A query with marks** is in Vietnamese, whatever the language of the page it is typed on. A word in it that has the
  form of one Vietnamese writes without marks is taken for that. The English index is asked for the others alone:
  `container` in `container đầu tiên`, and nothing in `phạm vi`.
- **A query without marks** may be in either language on a translated site, so the English index is asked for all of it.
  A word that Vietnamese could have, its marks left out, has to stand whole on an English page. Any other is found by
  its first half, as on an English page.
- **A sign that stands alone** is no word, and no index is asked for it.

**Consequences.** An English word with the form of a Vietnamese one, such as `run`, finds no English page beside words
with marks. While most pages are in English alone, many a Vietnamese search finds nothing, so the empty list says which
pages only an English word finds. A language added to the shell has to say how its words look without marks, or the type
check fails; one whose words have no form of their own says that any word may be one.

## What one site needs is a page first

**Status:** Accepted

**Context.** Most tags are on the pages of one site, and the Commands and Presets sections serve one site each. A page
is one file. A tag is a schema, a form in Markdown and a component. A section is a reader for its data, two kinds of
page and their routes. Each has tests, and words in every language. The docs packages grew by such parts, and nothing
said when one is worth that.

**Decision.** What one site needs is written as a page, with the tags there are. A new tag or section is made when one
of these holds:

- **It shows data.** The repository holds what it shows, such as an option, a version or what a program prints, and a
  copy written by hand would go stale.
- **A reader works it.** The reader picks, filters or runs something, which Markdown cannot do.
- **A second site needs it.**

**Consequences.** The question comes before a board is drawn for the part, and the pull request that adds the part says
which of the three it is. The tags and sections there are stay.

## An edit to a translation deploys every site

**Status:** Accepted; supersedes what a site's `turbo.jsonc` leaves out in
[A link between the sites keeps the reader's language](#a-link-between-the-sites-keeps-the-readers-language), and which
sites an edit to a translated page deploys in
[An edit to a page deploys its own site](#an-edit-to-a-page-deploys-its-own-site)

**Context.** The build of every site reads the languages of the others from the folders in their `docs/`: it links them
in those languages, and ⌘K searches their pages in them. No `turbo.jsonc` named those folders, to keep an edit to a
translation from deploying all the sites. So when one site gained a language, the others counted as up to date. Until
another change deployed them, they led to its English pages and their ⌘K passed over the new ones. The deploys this
saved are not scarce: [Sites deploy at set hours](#sites-deploy-at-set-hours), with room for every site at each of them.

**Decision.** The `turbo.jsonc` of every site names the `docs/<language>/` of all the sites, for each language beyond
English. What a build reads is named, however many sites an edit to it then deploys.

**Consequences.** Every site links and searches a new language from the next deploy hour on. An edit to an English page
still deploys its own site alone. A language added to the shell has to be named by every site, and a test fails for each
one that does not.

## A page outlives its scripts

**Status:** Accepted; supersedes [A page's content renders once per page](#a-pages-content-renders-once-per-page)

**Context.** Every page is prerendered, so it can be read before any script has run. A script may not come: the
connection drops for a moment, or something blocks it. React takes away what the server drew as soon as a part of it
throws, and the router takes a page over without knowing whether each of its scripts has come. The router also draws the
open page again at a press on a `#fragment` link, and React answers an update to a part that still waits, for its script
or to scroll into view, by dropping its HTML.

**Decision.** What the server drew stays on the screen until the scripts that bring it to life have come, and what does
not need them works meanwhile.

- **The router starts once each script the server named has come.** Until then the page is a document: its text is
  there, and its links open documents. The words and the page list of a translated page count as such a script.
- **A render waits where a loader fails.** `moduleCache` gives each module both ways in. A render reads `arrival()`,
  which never rejects in the browser. A loader awaits `load()`, which rejects, and the next call asks for the script
  again.
- **A script is asked for a few times,** each after a longer pause, and then left.
- **A page whose content has a script of its own draws inside `PageBoundary`,** which draws again only for another page.
- **A followed link whose script does not come opens the document of its page,** which needs no script. Offline that
  document would not come either, so a page whose content is missing gets a message in the site's frame, as any other
  error does. The script of a route is the router's own to load, and it opens the document even then.
- **The router keeps no page it has left,** so Back leaves the open page on the screen until the other one can be drawn.
- **A build asks once.** A script that breaks as it loads fails the build, whose log names it.

`tests/integration/late-scripts.test.tsx` draws each such page on the server and in the browser without its scripts, and
`tests/unit/routes/router-options.test.tsx` holds the router back.

**Consequences.** This keeps [Demos hydrate when they scroll into view](#demos-hydrate-when-they-scroll-into-view) true
after a navigation within the page. While a script that every page of its kind needs is missing, a page has no menu and
no ⌘K. A tag may not rely on a new render to read something that changes while the page is open; it subscribes to it. A
new page type that splits off its content does so through `moduleCache` and goes inside `PageBoundary`.

## A page is written whole or the build fails

**Status:** Accepted; supersedes what a site's build does with a demo that throws in
[Every page is checked before the merge](#every-page-is-checked-before-the-merge)

**Context.** React does not stop at a part that throws while the server draws a page. It logs the error, marks the place
in the HTML and writes the rest. A site's build then ended well with a demo missing, or with a page that had nothing
between its header and its footer, and the log was the only sign of it.

**Decision.** `docsPrerender` reads the HTML of every page Start writes. The build fails on a page that holds a mark of
React's for such a part, and names each one; the errors are in the log above. React has two: one for a part that throws
before the page is sent, one for a part that throws after. Start waits for the whole page today, but only because it
takes the requests of a build for a bot's. `tests/unit/node/prerender.test.ts` has React draw both, so an upgrade that
changes a mark fails the test.

**Consequences.** A demo that needs the browser waits for it, with an effect for example. It cannot leave its drawing to
the browser by throwing on the server, which React allows elsewhere.

## An API page shows all that the declarations say

**Status:** Accepted

**Context.** The table of a type with methods had a column for what a method returns and none for what it takes. It
showed the first of a method's overloads, and of the tags in a comment only the remarks. A visitor had to open the
source to learn what to pass or which error to expect, and no check told what a page left out.

**Decision.** Each export and each of its members is on the page with all that its declaration and its comment say, as
the "ApiSymbol" board draws it.

- **A type with methods lists its members,** each under its signature as declared, because what a method takes fits no
  column. The overloads of a method share an item, each with its own comment. What another type declares comes last,
  under that type's name.
- **A type of properties alone has a table.** What a comment says beyond the description comes below it, under the name
  of the property.
- **A comment has the same parts everywhere,** on an export, a method or a property: why not to use it, the description,
  the type parameters, then what is passed, returned and thrown, the remarks, the examples and what to see also.

`tests/integration/api-reference.test.tsx` reads the source of every package with a parser the reference does not use.
It fails when the words of a comment, or of a method's signature, are missing from the section of their export.
[What is not for a caller](../docs-api/DECISIONS.md#what-no-row-says-stays-in-the-block) is on no page.

**Consequences.** A comment that says something in a place or with a tag that no part shows fails the test, so the part
is added or the comment changed. A list is longer than the table it stands for.

## ⌘K searches each site on its own

**Status:** Accepted; supersedes how ⌘K reads the indexes in
[Search merges only live sites, probed first](#search-merges-only-live-sites-probed-first) and
[Each language has a search index of its own](#each-language-has-a-search-index-of-its-own)

**Context.** Pagefind answers from merged indexes once all of them have. The slowest site then holds back the pages of
the one a reader is on, and a site that never answers holds them back for good. Pagefind also keeps a start that failed,
so another try asks for nothing.

**Decision.** ⌘K has one index for each site and language, and lists what each finds as it answers.

- **This site first.** Its index loads when ⌘K opens, and those of the others with the first letter typed. Its pages are
  listed as soon as it answers.
- **The list only grows.** Sites that answer at about the same time are ranked together. The pages of a later one go to
  the end, however well they match, so no row moves away from a reader who is about to pick it.
- **A site that fails is asked once more,** its index loaded anew. One that fails again, or is silent for as long as
  `ANSWER_LIMIT_MS` in `search/site-search.ts`, is left out until the next search. Where a reader looks for the pages of
  that site, which is every site on the hub, ⌘K says that the index did not load and offers another try.
- **Nothing found is checked.** To Pagefind, a file of words that did not load holds words that no page has. So a site
  whose pages a reader looks for is asked again before ⌘K says "No results", with its index loaded anew where a deploy
  has replaced it.
- **A client for each language.** A client of Pagefind runs all its indexes in one worker, on one engine, a WebAssembly
  module. The engine knows the endings of one language, and of two that start together one breaks the other. So the
  index of this site loads alone in the client of its language, and then the others join.
- **One copy of the engine.** The index of every site comes with the same file, and Pagefind loads each of them to run
  the first. The build puts a few lines before Pagefind's worker that have it ask for the file once.

**Consequences.** Where the index of a site does not load, its ⌘K lists no page of another either, since those run in
its client. `tests/integration/node/search-indexes.test.ts` runs the worker as the build writes it, so an upgrade of
Pagefind that loads its engine another way fails there. The tests of ⌘K stand in for Pagefind: an upgrade is also
checked in a browser, on a translated page, with an English word in another form than the pages have.

## A page has the word typed, or its index has a form of it

**Status:** Accepted; supersedes how a page holds an English word in
[A search result holds the words typed](#a-search-result-holds-the-words-typed) and
[A word without marks may be Vietnamese](#a-word-without-marks-may-be-vietnamese)

**Context.** An English word may have another ending on a page, so half of it was enough. Half of a word says little:
`them` has half of `theme`, and `but` half of `button`. A word that a site never uses lists the pages with its first
letters.

**Decision.** A page holds an English word in one of two ways.

- **It has the word as typed,** at least inside a longer one: `contai` in `container`.
- **The index has the word in some form,** and Pagefind took the page for it: `disposing` where the page has `disposed`.
  Only the index knows which words are forms of one. For a word in quotes, Pagefind finds the pages with a form of it
  and no others, so ⌘K asks for each word that way too.

A title is found by the same words. ⌘K looks for every word of a query in the titles and headings it lists itself, in
any order and whatever sign stands between two, and so do the filters of the index pages: `alert-dialog`, as a path has
it, finds "Alert Dialog".

**Consequences.** A word with a slip in it finds no page, even where its first letters are right.

## Back closes what is open over a page

**Status:** Accepted

**Context.** A phone has no Escape. Its visitors close things with Back, and the menu, the search and the list of
contents cover most of a page there. The browser knows nothing of these parts, so Back opens the page before, or leaves
the site. The parts know nothing of each other or of the page either: one stays open when another opens over it, or when
the page under it changes.

**Decision.** One part of the shell is open at a time, `lib/overlay.ts` knows which, and it closes when the page
changes.

- **On a touch screen an open part has an entry in the history, over that of its page.** Back closes the part, and the
  next Back opens the page before. The router and what counts the page views do not see this entry.
- **With a mouse it has none.** Escape closes a part there, and an entry for each menu that opens would take away the
  pages that Forward leads to.
- **What a part leads to takes the place of its entry,** within the tap: a page, a heading or another site. Back passes
  over an entry that a script adds without a tap, so it could skip a page that opened any later.
- **A part that closes in another way takes its entry along.**
- **The page keeps still under the list of contents,** which is as tall as the window allows and would scroll away with
  its button.
- **The privacy banner is no such part,** since it stays from page to page. Opened from the menu, it waits for the menu
  to close. The focus then moves to it, and from there back to the button of the menu.

`CloseWatcher` is made for this, but the browsers the sites support do not all have it, and the HTML Standard names Back
as a way to close things on Android, not on an iPhone. The router can hold Back only where the page before is one of its
own, so not on the first page of a visit.

**Consequences.** A new part that opens over a page takes a name in `Overlay` and spreads `useOverlay` on its root, and
what it opens past the router goes through `openAddress`. Chrome and Safari load a page anew when Back leads there from
a site that was opened from one of its parts. Where a link led to a heading and the page is loaded again with a part
open, one Back shows nothing. jsdom has no Back button, and `page.goBack()` of Playwright passes over no entry, so a
change to `lib/overlay.ts` is also checked with the Back of each browser itself.

## The outline marks every section in its turn

**Status:** Accepted

**Context.** "On this page" marks the section the reader is at, and a screen reader is told the same. The plain rule is
that a section is reached once its heading stands where its own link puts it, under the header. A page ends before its
last headings can come up that far, so by that rule they are never marked, not even after a press on one of them.

**Decision.**

- **The section that a link leads to is the marked one,** until the reader scrolls on. The link may be an entry of the
  outline, stand in the text, or be the address of the page.
- **Otherwise the mark follows the scrolling and passes no section over.** Over the last stretch of a page it moves
  ahead of the headings, by as much as it takes to be on the last one at the end of the page.

Room under the last section would let its heading come up, and leave an empty screen at the end of every page. A mark on
every section in view would tell a screen reader that the page is at several places.

**Consequences.** Near the end of a page the mark moves on while the heading before still has text in view. A page that
does not scroll keeps its first section marked until a link is followed. Only a browser knows where a heading stands, so
`site-check` presses every entry of an outline.

## The hub lists the packages in text and draws their map where it fits

**Status:** Accepted; what the hub's home says in Markdown is superseded by
[The tags that draw facts say them in the text too](#the-tags-that-draw-facts-say-them-in-the-text-too), and its map by
[The hub starts from what a reader builds](#the-hub-starts-from-what-a-reader-builds)

**Context.** A reader who starts at the hub's `llms.txt` needs a way to each package's own index. A reader on a tablet
has room for the package names but may have too little room for the labels of a scaled drawing.

**Decision.** The hub's `llms.txt` links each package's index with its name and description. The Markdown of the home
page lists the packages with their sites and descriptions, then the versions under Releases. Both take the package facts
that the cards use. A package site's index lists only its own pages.

The map and its key appear together when the card fits the drawing at full size. Its smallest labels are then at least
12px. A narrower card gives the relationships in sentences.

**Consequences.** Adding a package to the directory puts it in both texts. A change to the width of the drawing also
needs the card's container query to match it. The package map test checks them together.

## The tags that draw facts say them in the text too

**Status:** Accepted; supersedes that the data tags have no Markdown form in
[A home page is authored from layout tags over package facts](#a-home-page-is-authored-from-layout-tags-over-package-facts)
and in [The ui home follows its board from package facts](#the-ui-home-follows-its-board-from-package-facts), and what
the hub's home says in Markdown in
[The hub lists the packages in text and draws their map where it fits](#the-hub-lists-the-packages-in-text-and-draws-their-map-where-it-fits)

**Context.** A page's Markdown is what an assistant reads and what "Copy page" copies. The tags that draw what a site
knows of the packages left little or nothing in it. The home of `ui` announced two steps and gave neither, no home page
named what its package needs, and the list of releases had no day and no mark on what breaks.

**Decision.** A tag that draws what a site knows of the packages, the theme or the mark writes it in Markdown too, in
the language of the page and from the functions that the page draws it with. docs-content does not know the site it runs
in, so it asks the site for the text of these tags and refuses a page that has one without it. A tag that shows a
picture writes nothing, one that runs a demo writes the source that it names, if any, and one that leads to an index of
the site writes the link.

A package is linked in a text as its card links it: its site in the reader's language where that site has it, in English
where it does not, and the package's folder on GitHub until the site is live. The hub's `llms.txt` leads to the
`llms.txt` of each package by the same rule.

**Consequences.** A new tag of this kind fails `tsc` until it has its text. A preview of a site links the live sites of
the packages in its text, where its pages link the preview's own. The setup steps name the package's default theme,
which the page shows before a pick, and the specimen names the others.

## A page that opens in place is told as one that loads

**Status:** Accepted

**Context.** A link inside a site puts the next page into the document of the last one. The browser says nothing of it:
a screen reader does not hear that the page is another, and nobody sees that a slow page is on its way.

**Decision.** `NavigationStatus` stands in the document of every page and does what the browser does for a new document.

- **It says the title of the page** once the page is there: its heading, not the longer title of the browser's tab, and
  in the language the page is written in. It waits until the menu or the search that led there has closed and given the
  focus back, because a screen reader breaks off what it says when the focus moves.
- **A page that takes longer than a moment** has a line along the top edge of the window, and is said to load. The page
  before it stays in use meanwhile. The line leaves when the next page is there, not when the router is done: an empty
  page is one whose document [the shell opens anew](#a-page-outlives-its-scripts).
- **A page is another one by its title or its address.** One that failed to open has the address of the page that opens
  there at last.
- **The words go after some seconds.** They stand after the footer, where a reader would come upon them.

**Consequences.** The region says that it is live, for a dialog that is still open hides the rest of the page from a
screen reader. A link to a heading of the same page says nothing, and so does the first page of a visit, whose title the
browser gives.

## A box says that it scrolls only while it is a Tab stop

**Status:** Accepted; supersedes that every code box has a name in
[One set of components draws every code panel](#one-set-of-components-draws-every-code-panel), and adds the name to
[A box that scrolls is a Tab stop only while it scrolls](#a-box-that-scrolls-is-a-tab-stop-only-while-it-scrolls)

**Context.** Every box that can scroll was named for it, "Signature, scrollable code" or "Parts, scrolls sideways", and
had a role to carry the name. Most of them hold their content whole. A screen reader announced a scroll that was not
there, and listed a landmark for each table of a page.

**Decision.** `ScrollRegion` puts its name and its role on with its Tab stop, and takes them off with it. They are for
whoever stops there, to say what the arrow keys scroll.

**Consequences.** What the box holds has to say what it is by itself: a table by its caption, code by the header of its
panel. A box that scrolls and holds a link is no stop, so it has no name either; the link is where Tab stops. A demo
cannot tell whether its box scrolls, so it names the box for what is in it alone.

## A list without bullets has the role of one

**Status:** Accepted

**Context.** Safari takes the role from a list that shows no bullets or numbers, unless it stands in navigation. A
screen reader there says neither that a list begins nor how many entries it has. The shell's stylesheet takes the
bullets from every list.

**Decision.** A list that the shell draws without bullets outside navigation has `role="list"`, which lint allows for
`ul` and `ol` alone. `site-check` fails a page for a list that lacks it; it reads the list's style in Chrome and needs
no Safari. The lists in the tree of `Anatomy` come from a page's Markdown, which has no place for the attribute, so they
have an empty marker, which keeps the role as well.

**Consequences.** The lists inside a demo are the demo's own, and the rule passes over them.

## A README leads to its site

**Status:** Accepted

**Context.** Each package had two manuals. Its README held the whole API, written by hand, and went on growing after the
site had opened. All that named the site was a link in the last section, many screens down on npm. Nothing read the code
in a README, so a wrong example stayed wrong.

**Decision.** A README is what someone reads on npm or GitHub before they open the site. It says what the package is, in
the words of its `description`, and names the site right after. Then come what the package gives and when to do without
it, how to install it, one example, the guides by what a reader wants to do, and the package's versions and records.
What a guide or the reference says is said there alone, and the README links to it. The example is the code of a demo,
which the type check compiles.

**Consequences.** A test fails a README that opens in other words, names the site only after its first section, installs
something else than the site does, links to a page that no site has, or shows code that is in no demo. A fact that only
the README has moves to the site before it is cut. `homepage` in `package.json` is the site, so npm links to it beside
the README.

## The picture in a README shows what its example draws

**Status:** Accepted

**Context.** Nobody could see a component of `@codefast/ui` on npm or GitHub. A picture that someone puts together goes
stale without a sign, as [the link preview](#a-site-draws-its-own-icons-and-link-preview) would. The specimen of the
site's home names the version and counts the components and the palettes, and all three change.

**Decision.** The README of `ui` shows the card that its example builds, in light and in dark, with the palette that the
example imports. `pnpm --filter @apps/ui generate:picture` takes it from the first tutorial, in the site's build. The
file is in the package's `docs/`, which npm does not get: it shows the picture from GitHub.

**Consequences.** Whoever copies the example gets what the picture shows, and so does whoever follows the tutorial.
Nothing fails when the card comes to look different from its picture, since no two computers draw letters alike. A
change to how the card looks draws it again.

## The hub starts from what a reader builds

**Status:** Accepted; supersedes the map in
[The hub lists the packages in text and draws their map where it fits](#the-hub-lists-the-packages-in-text-and-draws-their-map-where-it-fits)
and that a new package needs no edit to the hub's pages in
[A home page is authored from layout tags over package facts](#a-home-page-is-authored-from-layout-tags-over-package-facts)

**Context.** Someone who does not know the packages picks one on the hub's home. The map there had two arrows to draw,
since only `ui` installs another package and only `di-testing` takes one as a peer. It repeated the names and versions
of the cards above it, and led nowhere. The page also called the packages one set, while each has versions of its own
and is of use without the others.

**Decision.** The home names jobs: a React interface, services that can be tested, analytics with consent, a package of
one's own. Each is a `Path`, which says what each package does for the job and leads to the pages to read first, on the
sites of those packages. A sentence above them says which package needs another. A `PathPage` takes the path of a page
on its own site, or the address of one on another of our sites. The row of that one ends with the name of the site, and
opens the page in the reader's language, as
[a link between the sites](#a-link-between-the-sites-keeps-the-readers-language) does.

What a package is for is copy, so the jobs are in the page. Drawn from package facts, they would need a list of jobs in
the shell.

**Consequences.** A new package needs an edit to the home, and a test fails while no path leads to a page of it. Another
test fails where a README or a page of one site links to a page that the other site does not have.

## A caption tells a reader something

**Status:** Accepted; supersedes the "From … · region …" caption in
[A demo file shows excerpts by region](#a-demo-file-shows-excerpts-by-region), that a caption follows the selected file
in [An example shows every code file in its folder](#an-example-shows-every-code-file-in-its-folder), and that
`SourceCaption` says what a block is generated from in
[One frame draws every docs page](#one-frame-draws-every-docs-page)

**Context.** A line under a block of code named its file in this repository and the region it was cut from. An index
said that its rows come from front matter, a card that its version comes from `package.json`, and a reference table that
a tool of ours had captured it. All of that is about how we make the site. A reader who took such a path for a file of
their own looked for it in vain.

**Decision.** A block of code is headed by its `title`, or by the name of its file, and nothing stands under it. A
screen reader hears that same name, without the region. A caption stays where it changes how a reader takes what they
see: the run that an example's output is from and how it ended, that its code is a part of a file, with a link to the
whole of it, the version that gave a demo's answers, that a demo sends nothing. The words of our tools, "region" and
"docs-capture" among them, are on no page. The row under the title of a reference page still links to the file on
GitHub, for whoever wants to change it.

**Consequences.** `SourceCaption` stands under an example and under the captured run of a command, and nowhere else. To
see where a block of code comes from, a maintainer reads the page's source.

## The logo hands over its files

**Status:** Accepted; supersedes the `Downloads` tag in
[A home page is authored from layout tags over package facts](#a-home-page-is-authored-from-layout-tags-over-package-facts)
and "Files to take away" in [A site draws its own icons and link preview](#a-site-draws-its-own-icons-and-link-preview)

**Context.** Someone comes to the brand page to take the logo and use it right. A list at the end of the page named
eight files, far from the pictures they match. The lockups were pixels alone, one picture had no file, and the page drew
another wordmark than its files. The page stood in the hub's header beside its home, though few readers of the sites
ever need it, and whoever wants a logo tends to right-click the one they see.

**Decision.** The logo is drawn in one place, and each picture of it carries its files.

- **One drawing.** `site/mark.ts` has the tiles, `site/wordmark.ts` the letters as outlines and `site/brand-files.ts`
  the files made of them. The header, the pictures of a build, the files in the hub's `public/` and the copies all come
  from there. `pnpm --filter @apps/hub generate:brand` writes the files, and a test fails while one differs.
- **The wordmark is "codefastlabs",** with "labs" in the color of the lead tile. A logo has no minimum of contrast, so
  `data-logotype` marks it, and the checks let only that pass.
- **A picture shows its file.** `MarkSpecimen` draws the file that its button saves, on the background it is for.
- **A small mark is a file of its own.** At 32px and below its faint tiles are stronger, on the sites as in the file.
- **The logo has a menu.** A right-click or a long press on it, on every site, copies the mark or the lockup for the
  appearance of the page, and leads to the brand page. The outlines load when something is copied.
- **The brand page is no tab.** The footer of every site and the logo's menu lead to it. The hub has no tabs at all: its
  logo leads home.

**Consequences.** The menu takes the place of the browser's on the logo, so "Open in a new tab" is reached with a
modifier key or from the footer. In a window with no room for the whole header the wordmark is left out. A new use of
the logo takes its drawing from these modules, and an upgrade of Inter that changes its letters fails the test of the
outlines.

## A command stands on one line

**Status:** Accepted; supersedes that `CodePre` is the one box that code scrolls in, for a command, in
[One set of components draws every code panel](#one-set-of-components-draws-every-code-panel)

**Context.** A command that is too long for its box was drawn in two ways. A package card on the hub broke it over two
or three lines, in the middle of a name, so the cards of a row no longer lined up. An install panel cut it at the frame
and showed a scrollbar under it. Every other box that scrolls keeps a thin scrollbar, so that nobody misses what lies
past its edge.

**Decision.** `CommandLine` draws a command to run in a panel and `CommandRow` one on a card, both on one line.

- **It fades instead of showing a scrollbar.** The bar would be as tall as the room under a single line. The fade says
  that there is more, and the copy button takes the whole command. The `line-fade` utility draws it, for the package's
  name in the header too.
- **The `$` stays** while the command scrolls beside it, and is no part of what is copied or selected.
- **The line draws the focus ring,** around the `$` as well. The ring of the scrolling box would fade out with its end.
- **A command reads from left to right** in every language, so its start is what shows first.

**Consequences.** A row of cards keeps its height whatever a package is called. On a narrow card the end of a package's
name is out of sight, and the card's title above has it whole. Code of several lines, a command's usage, a table and a
captured run keep their scrollbar, and a command inside a sentence still wraps.

## A hero may show one program in several ways

**Status:** Accepted; supersedes that a `Hero` takes one code tag, in
[A home page is authored from layout tags over package facts](#a-home-page-is-authored-from-layout-tags-over-package-facts)

**Context.** The "DiHome" board writes the same program twice in the hero of `di`, with decorators and without, since a
visitor who cannot or will not compile decorators should see at once that the package serves them too. The hero took one
piece of code.

**Decision.** Several `ComponentSource`s in a `Hero` share its code panel, a tab each, named by their `title`.

- **The panel keeps its height.** All the programs stand in one cell, as tall as the longest, so a change of tab moves
  nothing below it. `CodeTabs` does so for a caller that asks with `steady`.
- **The one that is out of sight is out of reach.** It is invisible, so no key and no screen reader gets to it, and the
  copy button copies the program that shows.

**Consequences.** Every program is in the prerendered page, and the Markdown twin prints them one after the other. A
home with one piece of code is drawn as before.
