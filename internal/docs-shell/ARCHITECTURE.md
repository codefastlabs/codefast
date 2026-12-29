# Docs shell architecture

How the docs sites work: what runs at build, on a server and in the browser, and how a page gets from a package's
`docs/` to the screen. Each part links the decision in [`DECISIONS.md`](DECISIONS.md) that says why it is so. To change
something on a site, start from [`CONTRIBUTING.md`](../../CONTRIBUTING.md#changing-a-docs-site).

## The packages

A site is a thin app in `apps/<site>`: its routes, its settings in `src/site.ts`, its styles, and a `vite.config.ts`
that calls [`docsSiteConfig`](src/node/vite-config.ts). What the sites have in common is in private packages:

| Package                                        | Does                                                                                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| [`docs-content`](../docs-content/DECISIONS.md) | Compiles the pages: their tags, the check of what they name, highlighting, the page list, Markdown     |
| [`docs-api`](../docs-api/DECISIONS.md)         | Reads the API reference of a package from its declarations                                             |
| [`docs-capture`](../docs-capture/DECISIONS.md) | Runs the examples and the commands of a package, and keeps what they print in a file for pages to show |
| `docs-shell`                                   | Draws every page and what stands around it, and sets up the build of a site                            |
| [`site-check`](../site-check/DECISIONS.md)     | Opens the pages of a built site in Chrome and names the faults that a script can tell                  |

`docs-content` does not know which site it runs in. The shell hands it what a page may name, such as the facts and the
languages of the site.

## What runs where

| Where          | What                                                                                                                                      |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| At build       | All that a page shows: its HTML in every language, the Markdown of an authored page in the languages it is written in, the search indexes |
| On a server    | The page for an address that has none, the consent default of a visitor's region, and their cookies, set again                            |
| In the browser | The router with the loader of each page that a link opens, the demos, ⌘K, and the visitor's appearance, consent and what is counted       |

Vercel answers a page from its files, and every visitor gets the same one. A loader runs at build, and in the browser
when a link opens its page, so it can read neither the visitor nor the disk. What differs from visitor to visitor, the
browser reads from its cookies and its storage. Only the consent default of their region it asks a server function for.

## From a file to the screen

1. **The file.** A page is an `.mdx` file in `docs/<language>/` of its package, or of `apps/hub` for the hub, and
   [its path in that folder is its address](DECISIONS.md#the-pages-of-a-language-have-a-folder-of-their-own).
2. **What the site has.** [`siteContent`](src/node/site-content.ts) finds the pages and all they may name by where they
   lie. [`packageSite`](src/site/site-config.ts) takes the tabs, the version and the records of the site
   [from the package's folder](DECISIONS.md#a-packages-folder-sets-up-its-site).
3. **The compile.** `docs-content` refuses an unknown tag, a missing demo or a link to a page that the site lacks. It
   fills in the `{{facts}}` that [`siteFacts`](src/node/site-sources.ts) gives, and highlights the code. Each page is a
   script of its own, and [a page loads only what it shows](DECISIONS.md#a-page-loads-only-what-it-shows).
4. **The prerender.** [`docsPrerender`](src/node/prerender.ts) lists every page in every language, and TanStack Start
   runs the loader of each and draws it.
   [A page is written whole or the build fails](DECISIONS.md#a-page-is-written-whole-or-the-build-fails).
5. **The files beside the pages.** [`docsSiteOutput`](src/node/site-output.ts) writes the Markdown of each authored
   page, `llms.txt`, the sitemap, icons, the link previews and the search indexes,
   [in the same build](DECISIONS.md#the-site-build-finishes-inside-vite).
6. **The screen.** [`SiteDocument`](src/frame/site-document.tsx) is the whole document, from the header to the consent
   banner. [`DocsFrame`](src/frame/docs-frame.tsx) draws
   [what stands around the body of a docs page](DECISIONS.md#one-frame-draws-every-docs-page), and `src/tags/` has a
   component for each tag in it.

**Reference pages** have no `.mdx` file and no Markdown. `docs/api.json` says which import paths the API section covers
and on which page each export goes, and `docs-api` reads the exports themselves from the declarations. What the Commands
and the Presets section show, `docs-capture` has written: `docs/commands.json` with the runs in `docs/captures/`, and
`docs/presets.json`.

**Facts of the packages**, such as a release or a peer, are in the files and the release tags of each package.
[`package-metadata.ts`](src/node/package-metadata.ts) reads them at build.
[`package-facts.ts`](src/site/package-facts.ts) holds the few that no package states, such as the browsers, and puts all
of them into words. A tag draws them, and the Markdown of its page
[says them too](DECISIONS.md#the-tags-that-draw-facts-say-them-in-the-text-too).

## A page in the browser

- **It starts as a document.** What the build drew stays on the screen until the scripts have come:
  [a page outlives its scripts](DECISIONS.md#a-page-outlives-its-scripts). The script of a page or a demo loads through
  [`moduleCache`](src/lib/module-cache.ts), which asks again for one that does not come.
- **A demo waits until it is seen.** The build draws it, its script comes with the page, and it
  [hydrates when it scrolls into view](DECISIONS.md#demos-hydrate-when-they-scroll-into-view). One about an open menu or
  dialog [runs in a frame](DECISIONS.md#an-example-about-an-open-overlay-runs-in-a-frame), which is empty until then.
- **A link within the site opens in place,** and
  [the shell tells of the new page as a browser would](DECISIONS.md#a-page-that-opens-in-place-is-told-as-one-that-loads).
  A link to another site, or to the page in another language, opens a document.
- **One part is open over a page at a time,** such as ⌘K or the menu. On a touch screen
  [Back closes it](DECISIONS.md#back-closes-what-is-open-over-a-page).

## Languages

The address alone says the language: an English one has no prefix, and any other has its own. The router
[takes the prefix off](DECISIONS.md#the-router-takes-the-language-off-the-address) before a route sees the address, so
routes, links and page lists know the English paths alone. The words of the shell are in `src/messages/`, in
[one typed table for each language](DECISIONS.md#the-shell-keeps-its-own-tables-of-words). Reference pages are English
alone, and what only they say stands in the code that draws them.

A page without a translation has a prefixed address too. The shell around it speaks the reader's language, and
[what is English says so](DECISIONS.md#english-content-is-english-to-its-last-label). A link that the shell draws to
another Codefast site leads to the reader's language
[where that site has it](DECISIONS.md#a-link-between-the-sites-keeps-the-readers-language), and one in the text of a
page leads where its author says.

## Search

The build makes a Pagefind index for [each language of a site](DECISIONS.md#each-language-has-a-search-index-of-its-own)
from the HTML of its pages. ⌘K finds the pages and the headings of the open site by their titles at once. The text of
the pages it searches in the browser, [each site in its own index](DECISIONS.md#k-searches-each-site-on-its-own): those
of the open site come first, then [the best of the others](DECISIONS.md#k-lists-a-sites-own-pages-first). The hub lists
the packages first, and ranks its own pages among those of the others. A page is found only when it
[has the words typed, or its index has a form of them](DECISIONS.md#a-page-has-the-word-typed-or-its-index-has-a-form-of-it).

## Preferences and privacy

The appearance and the consent of a visitor are
[two cookies that all the sites share](DECISIONS.md#preferences-are-two-cookies-on-the-shared-domain). A script in the
head applies the first before anything is painted. Safari soon drops a cookie that a script wrote, so each site has a
route that [sets both again, unchanged](DECISIONS.md#each-site-re-issues-the-cookies-from-its-own-server). The shell
calls it [while nobody can choose](DECISIONS.md#the-cookies-are-set-again-when-the-page-is-hidden).

Nothing from Google loads [until the consent allows it](DECISIONS.md#ga4-runs-in-basic-consent-mode). A visitor who has
not decided gets the default of their region, and
[the banner asks them](DECISIONS.md#the-banner-asks-every-visitor-who-has-not-decided). What the sites store, and the
privacy page lists, is in [`privacy-facts.ts`](src/privacy/privacy-facts.ts).

## From a merge to the live sites

No Vercel project watches the repository. A merge starts
[`deploy-affected.yml`](../../.github/workflows/deploy-affected.yml):

1. **Which sites.** It [measures each site from its live commit](DECISIONS.md#a-site-is-measured-from-its-live-commit).
   Turbo says which builds the changes since then reach, by the `build` inputs in the `turbo.jsonc` files:
   - The shell, or a package that the shell or its build uses, reaches every site. The shell's own tests and documents
     reach none.
   - An English page reaches [its own site](DECISIONS.md#an-edit-to-a-page-deploys-its-own-site), and a translation
     [every site](DECISIONS.md#an-edit-to-a-translation-deploys-every-site), since each links the others in the
     languages they have.
   - A release reaches what a change to the code of its package does. Its tag, by which the site of the package and the
     hub date it, counts for these two.
2. **When.** It waits for [the next set hour](DECISIONS.md#sites-deploy-at-set-hours), and takes along what is merged
   until then.
3. **How.** It builds these sites from the newest `main`, one after another, and hands Vercel the finished files.

A site that [Vercel refuses](DECISIONS.md#a-refused-deploy-is-left-for-a-later-run) stays behind `main`, so a later run
finds it. The pages describe `main`, and until the next release they can be ahead of the version in the header.

A build that starts to read another file has to name it in the `turbo.jsonc` of its site. An edit to a file that nobody
named waits for another change that reaches the site.

## Checks before a merge

| Check                                                                            | Finds                                                                                                                       |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| The tests of `docs-shell`                                                        | A wrong tag, demo or fact on any page, a link to a page that a site lacks, an export of a covered path that no API page has |
| `pnpm docs:capture:check`                                                        | An example or a command that prints something else than its page shows                                                      |
| The build of each site that the change reaches                                   | A page that is missing, or a part of one that throws                                                                        |
| [`site-check`](../site-check/DECISIONS.md#every-page-is-opened-before-the-merge) | What only a browser tells of these sites: overflow, contrast, focus, a demo that does not start                             |

[The first compiles every page](DECISIONS.md#every-page-is-checked-before-the-merge) and needs no build. Whether a page
looks and works as its board says is for the design review, since
[the canvas leads what it draws](DECISIONS.md#the-canvas-leads-what-it-draws).

## Where code goes

[A folder under `src/` is one subject](DECISIONS.md#the-shells-modules-are-sorted-by-subject), and takes code only from
the folders before it in that table. `pnpm cli:audit:layers` fails on any other import, unless it is of types alone. A
site imports [what the `exports` of a docs package list](DECISIONS.md#a-docs-package-exports-only-what-someone-uses).
What one site needs is [a page first](DECISIONS.md#what-one-site-needs-is-a-page-first), before a tag or a section.

A dev server [runs from source](DECISIONS.md#a-dev-server-runs-from-source), with nothing built, and draws a page when
it is asked for. A fault of the prerender does not show there, ⌘K finds titles and headings but no text, and of the
files beside the pages it has the Markdown alone.
