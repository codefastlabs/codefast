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
