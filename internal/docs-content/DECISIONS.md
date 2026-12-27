# Decisions — `@internal/docs-content`

## Charter

**Problem.** Every Codefast site compiles authored MDX from `packages/<pkg>/docs/`, and each page also reaches readers
as Markdown, in search and in the nav. Parsed separately in each place, these outputs disagree about what a page says.
The [docs sites architecture](../../docs/proposals/docs-sites-architecture.md#packages-and-what-each-owns) gives one
package the whole content pipeline.

**Goals.**

- One tag vocabulary, with a Zod schema per tag. The guard fails a site build on anything outside it, and `tsc` fails on
  a tag with no Markdown form.
- One compile: MDX through `@mdx-js/rollup`, code highlighted by Shiki at build time, and heading ids that match
  GitHub's.
- From the same pages: the nav tree from `meta.json`, each page's table of contents, the Markdown twins behind
  `llms.txt`, and the search metadata.
- One module, `manifest`, holding everything a site's browser code reads from the compile.

**Non-goals.**

- Rendering: the shell owns one React component per tag and every layout.
- Knowing which site it runs in. A site passes what differs between sites, such as the pages it serves from outside
  `docs/` or what an install command adds, as plugin options.
- Publishing to npm.

## The manifest is the browser's contract

**Status:** Accepted

**Context.** The pipeline runs on Node: collecting pages, reading headings and serializing Markdown all read files. The
shell's browser code needs only the shapes of the compiled data, such as a nav node, a TOC entry or a search record.
Declared beside the code that builds them, those types made every browser component that read them depend on a Node
module.

**Decision.** `manifest.ts` declares every type that crosses into the browser: the manifest and its pages, the nav tree,
TOC entries and search records. It imports nothing that runs on Node. The modules that build these values import the
types from it, and the shell imports them from `@internal/docs-content/manifest`.

**Consequences.** The shell's components depend on one module that holds data shapes only. A new type the browser reads
belongs in `manifest.ts`.

## A demo file may be a config

**Status:** Accepted

**Context.** The code the typescript-config site shows is `tsconfig` files, which a demo, a `.tsx` or `.ts` file, could
not be. A code fence in a page would show them, but nothing would check it and other files could not reuse it.

**Decision.** `docs/demos/` may hold `<name>.jsonc` files. A page shows one with `ComponentSource`, as it shows any
demo: from the file, whole or by region, highlighted and in the Markdown twin as `jsonc`. A config is shown, never run,
so it cannot be a `Demo`'s `name`.

**Consequences.** Region markers are `//` comments, which JSONC allows. oxfmt writes these files without trailing
commas, so what a reader copies is also JSON once its comments are gone. A component, a module and a config cannot share
a name.

## A demo file may be a stylesheet

**Status:** Accepted

**Context.** Half of using `@codefast/ui` is written in CSS: the imports, their order, the tokens an app overrides. The
guides that teach it could only describe that code in prose, because a demo was a `.tsx`, `.ts` or `.jsonc` file and a
code fence in a page is rejected.

**Decision.** `docs/demos/` may hold `<name>.css` files, shown with `ComponentSource` as
[a config is](#a-demo-file-may-be-a-config): whole or by region, highlighted and in the Markdown twin as `css`. Its
region markers are `/* #region … */` comments, since CSS has no line comment. The package that shows a stylesheet
compiles it in its own tests, which is the check `tsc` gives a `.ts` demo.

**Consequences.** A stylesheet is shown, never loaded by the site, so it cannot change the page around it. A component,
a module, a config and a stylesheet cannot share a name.

## A page's headings skip no level

**Status:** Accepted

**Context.** A step of `Steps` is a level 3 heading. A guide that put its steps right after the opening paragraph went
from the title to level 3, and a screen reader user who moves by level 2 found nothing on it. Nothing failed.

**Decision.** The guard fails a page at the first heading that skips a level, with the title as level 1. A tag that
draws a heading of its own names the level in the vocabulary, as `heading`, and the guard counts it like one the page
wrote.

**Consequences.** Steps, and anything else at level 3, come under a section heading. A new tag that draws a heading
names its level; nothing compares that with its component.

## Home tags sit only on a home

**Status:** Accepted; the folder a home sits right in is set by
[The pages of a language have a folder of their own](../docs-shell/DECISIONS.md#the-pages-of-a-language-have-a-folder-of-their-own)

**Context.** Most tags lay out a home or a page that stands alone, such as the hub's brand page: a hero, a grid of
packages, a table of releases. Only a comment in the vocabulary said so. A guide that used one passed the guard, and
some then failed as they were drawn, with no line to look at.

**Decision.** A home tag is marked `home` in the vocabulary, and its props are in `HomeTagPropsMap`, so `tsc` fails on
one without the other. A page right in `docs/` is a home or a page that stands alone, and a page in a folder is a docs
page. The guard fails a home tag on a docs page, with its line.

**Consequences.** A site can draw its docs pages from the other tags alone and leave the home tags out of their scripts.
A tag that a guide comes to need moves to `DocsTagPropsMap`, and every docs page then loads it.

## The manifest lists a page once

**Status:** Accepted

**Context.** The rows of ⌘K were a second list of the pages: each held its page's title, address and section again, and
a description that nothing read. The section was joined into one line there and split again to be shown. All of it was
in the script of every page.

**Decision.** The manifest holds one list of pages. What belongs to a page but not to that list, such as the headings ⌘K
offers, is kept by the page's slug.

**Consequences.** A part that shows pages reads `manifest.pages`, and looks up the rest by the slug.

## A translation keeps the outline of its English page

**Status:** Accepted

**Context.**
[A site can ship more languages](../docs-shell/DECISIONS.md#a-site-can-ship-more-languages-vietnamese-first) puts a
translation at the same path as its English page, in the folder of its language. The English page goes on changing, and
nothing would say that a translation has stayed behind. A heading's id comes from its words, so a link to a section
would lead nowhere on a page in other words.

**Decision.** A translation has the headings of its English page at the same levels, the same tags with the same props,
and the same code, in the same order. Only words differ: the text, and the props the vocabulary lists in a tag's
`words`. The compile fails a translation at the first place that is not as the English page has it. A heading takes the
id of the English one in its place. The order of pages and the exports a page is about are written in English alone, so
the `meta.json` of a translated folder holds its title and its line.

**Consequences.** A heading, tag or code added to an English page fails the build until each translation has it or is
deleted; the page is then shown in English. A change of the English words alone fails nothing. A new tag with a prop for
words lists it.

## A site gives the words of its languages

**Status:** Accepted

**Context.** docs-content says a few things beside a page's own words: its Markdown heads a table of props, a count is
written as a word, and a table of keys is known by how it is headed. It kept these words itself, in a list for each of
the three, and the shell had most of them a second time, for the page. Two of the lists let a language they did not hold
pass: its counts were written in digits and its keys lost their look, and no build said so.

**Decision.** docs-content holds no word of any language. `DocsWords` names every word it needs, and a site gives them
for each language it ships, English among them. That is how the [Charter](#charter) has whatever differs between sites
come in.

**Consequences.** The shell writes a word once, in the file of its language under `messages/`, and `content-words.ts`
hands it on. A word that only the build says stands apart in that file, so no page loads it. A tag whose Markdown needs
a new word adds it to `MarkdownWords`, and the type check then asks for it in every language.
