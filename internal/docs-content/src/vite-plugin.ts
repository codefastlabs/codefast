import path from "node:path";

import type { ApiPage } from "@internal/docs-api/model";
import mdx from "@mdx-js/rollup";
import rehypeShiki from "@shikijs/rehype";
import { codeToHtml } from "shiki";
import type { Plugin, ViteDevServer } from "vite";

import { SHIKI_THEMES } from "#code-theme";
import { collectDocs, DEMOS_FOLDER } from "#collect";
import type { DocPage, DocsCollection } from "#collect";
import { DEMO_SOURCE_LANGS, demoFile } from "#demo-sources";
import { EXAMPLE_SOURCE_LANG } from "#example-sources";
import { pageToMarkdown } from "#markdown";
import type { PageToMarkdownOptions } from "#markdown";
import { pagePlugins } from "#page-plugins";
import { PAGE_SYNTAX } from "#parse-page";
import { buildSearchRecords } from "#search";

/**
 * The module that lists a site's pages, demos and nav tree.
 *
 * @since 0.0.1
 */
export const PAGES_MODULE_ID = "virtual:docs-content/pages";

/**
 * Highlights a snippet with the themes and colors MDX code blocks use, for generated content such as API signatures.
 * The HTML holds the lines alone, for the `<code>` of a panel that draws its own `<pre>`.
 *
 * @since 0.0.1
 */
export function highlightCode(code: string, lang: string): Promise<string> {
  return codeToHtml(code, {
    defaultColor: "light",
    lang,
    themes: SHIKI_THEMES,
    transformers: [
      {
        name: "docs-content:lines-alone",
        root() {
          return { children: this.code.children, type: "root" };
        },
      },
    ],
  });
}

/**
 * Options for {@link docsContent}. All that a site gives its pages to name comes from {@link PageToMarkdownOptions}, so
 * an option added there reaches a page's Markdown wherever the site serves it.
 *
 * @since 0.0.1
 */
export interface DocsContentOptions extends Omit<PageToMarkdownOptions, "apiPages" | "demosDir" | "pages"> {
  /** Reads the package's API reference, for the Markdown of a component page that shows `<Props>`. */
  readonly apiPages?: (() => Promise<ReadonlyArray<ApiPage>>) | undefined;
  /** Absolute path of the package's `docs/` folder. */
  readonly docsDir: string;
  /** Paths the site serves from outside `docs/`, such as `/api`, which a page may link like its own pages. */
  readonly generatedPages?: ReadonlyArray<string> | undefined;
  /** Absolute path that shown file names are relative to, usually the repository root. */
  readonly repoRoot: string;
}

/**
 * The plugin {@link docsContent} creates; its `api` hands the pages to the other plugins of the site.
 *
 * @since 0.0.1
 */
export interface DocsContentPlugin extends Plugin {
  readonly api: {
    /** Writes a page as Markdown, from its file as it is now. */
    readonly markdown: (page: DocPage) => Promise<string>;
    /** Every page of the site; after an edit, a dev server has collected them again. */
    readonly pages: () => ReadonlyArray<DocPage>;
  };
}

/**
 * Writes one of a site's `pages` as Markdown, with what the site gives its pages to name.
 *
 * @since 0.0.1
 */
export async function docsMarkdown(
  page: DocPage,
  pages: ReadonlyArray<DocPage>,
  options: DocsContentOptions,
): Promise<string> {
  const { apiPages, docsDir, ...given } = options;

  return pageToMarkdown(page, {
    ...given,
    apiPages: await apiPages?.(),
    demosDir: path.join(docsDir, DEMOS_FOLDER),
    pages,
  });
}

/**
 * Creates the Vite plugin that compiles a package's `docs/` for one site.
 *
 * @remarks
 * Each page is its own chunk behind a dynamic import, the guard runs on every compile, and highlighting happens here so
 * no highlighter reaches the browser.
 *
 * @since 0.0.1
 */
export function docsContent(options: DocsContentOptions): DocsContentPlugin {
  const docsDir = path.resolve(options.docsDir);
  const facts = options.facts ?? {};
  const demosDir = path.join(docsDir, DEMOS_FOLDER);
  const examplesDir = options.examplesDir === undefined ? undefined : path.resolve(options.examplesDir);
  // The guard reads these sets on every compile, so a rescan refills them in place.
  const demoNames = new Set<string>();
  const pageUrls = new Set<string>();
  const dependents = new Map<string, Set<string>>();

  function rescan(): DocsCollection {
    const next = collectDocs({ docsDir, facts });

    demoNames.clear();
    pageUrls.clear();

    for (const name of next.demoNames) {
      demoNames.add(name);
    }

    for (const page of next.pages) {
      pageUrls.add(page.url);
    }

    for (const url of options.generatedPages ?? []) {
      pageUrls.add(url);
    }

    return next;
  }

  let collection: DocsCollection = rescan();

  // The pages that show each demo file or example folder, which an edit of it recompiles.
  function onDependency(dependency: string, page: string) {
    const pages = dependents.get(dependency) ?? new Set<string>();

    pages.add(page);
    dependents.set(dependency, pages);
  }

  // `@mdx-js/rollup` is typed against Rollup's hooks, which Vite's Rolldown types read as optional-property mismatches.
  const compile = mdx({
    include: [path.join(docsDir, "**/*.mdx")],
    // Only the languages a page shows: without `langs`, Shiki loads every bundled grammar on each build.
    rehypePlugins: [
      [
        rehypeShiki,
        { defaultColor: "light", langs: [...DEMO_SOURCE_LANGS, EXAMPLE_SOURCE_LANG], themes: SHIKI_THEMES },
      ],
    ],
    remarkPlugins: [
      ...PAGE_SYNTAX,
      ...pagePlugins({
        demoNames,
        demosDir,
        displayRoot: options.repoRoot,
        examplesDir,
        facts,
        onDependency,
        pageUrls,
      }),
    ],
  }) as Plugin;

  return {
    ...compile,
    name: "docs-content",
    api: {
      markdown: (page) => docsMarkdown(page, collection.pages, options),
      pages: () => collection.pages,
    },
    configureServer(server) {
      server.watcher.add(docsDir);
      server.watcher.on("all", (event, file) => onFileEvent(server, event, file));

      if (examplesDir !== undefined) {
        server.watcher.add(examplesDir);
        server.watcher.on("change", (file) => {
          const exampleDir = path.dirname(file);

          if (path.dirname(exampleDir) === examplesDir && dependents.has(exampleDir)) {
            invalidate(server, dependents.get(exampleDir) ?? []);
            server.ws.send({ type: "full-reload" });
          }
        });
      }
    },
    enforce: "pre",
    load(id) {
      return id === `\0${PAGES_MODULE_ID}` ? pagesModule(collection, demosDir) : undefined;
    },
    resolveId(id) {
      return id === PAGES_MODULE_ID ? `\0${id}` : undefined;
    },
  };

  function invalidate(server: ViteDevServer, files: Iterable<string>) {
    for (const file of files) {
      for (const module of server.moduleGraph.getModulesByFile(file) ?? []) {
        server.moduleGraph.invalidateModule(module);
      }
    }
  }

  function isInDocs(file: string): boolean {
    return file === docsDir || file.startsWith(`${docsDir}${path.sep}`);
  }

  function onFileEvent(server: ViteDevServer, event: string, file: string) {
    if (!isInDocs(file)) {
      return;
    }

    // An edited demo changes only the pages that show it.
    if (event === "change" && path.dirname(file) === demosDir) {
      invalidate(server, dependents.get(file) ?? []);
      server.ws.send({ type: "full-reload" });

      return;
    }

    const previous = collection;

    try {
      collection = rescan();
    } catch (error) {
      server.config.logger.error(String(error));

      return;
    }

    // A page or demo added, removed or renamed can change what every page may reference, so every page recompiles
    // through the guard again, along with the modules listing them.
    if (event !== "change") {
      invalidate(server, new Set([...previous.pages, ...collection.pages].map((page) => page.file)));
    }

    const module = server.moduleGraph.getModuleById(`\0${PAGES_MODULE_ID}`);

    if (module) {
      server.moduleGraph.invalidateModule(module);
    }

    server.ws.send({ type: "full-reload" });
  }
}

function pagesModule(collection: DocsCollection, demosDir: string): string {
  const pageEntries = collection.pages.map((page) => `${jsLiteral(page.slug)}: () => import(${jsLiteral(page.file)})`);
  // Only the demos a page runs: a file a page only shows as code may import a server or a build tool. A name with no
  // file is left to the guard, whose message points at the page.
  const demoEntries = [...new Set(collection.pages.flatMap((page) => page.demos))]
    .filter((name) => collection.demoNames.has(name))
    .toSorted()
    .map((name) => `${jsLiteral(name)}: () => import(${jsLiteral(demoFile(demosDir, name))})`);
  const manifest = {
    pages: collection.pages.map((page) => ({
      apis: page.frontmatter.apis,
      demos: page.demos,
      description: page.frontmatter.description,
      lead: page.frontmatter.lead,
      section: page.section,
      slug: page.slug,
      sourcePath: page.sourcePath,
      title: page.frontmatter.title,
      url: page.url,
    })),
    search: buildSearchRecords(collection.pages),
    tree: collection.tree,
  };

  return [
    `export const pages = {${pageEntries.join(",")}};`,
    `export const demos = {${demoEntries.join(",")}};`,
    `export const manifest = ${jsLiteral(manifest)};`,
  ].join("\n");
}

const UNSAFE_IN_SCRIPT: Readonly<Record<string, string>> = {
  "<": "\\u003C",
  ">": "\\u003E",
  "\u2028": "\\u2028",
  "\u2029": "\\u2029",
};

/**
 * A value as a JavaScript literal for generated module code, with `<`, `>` and the line separators escaped, so no file
 * name or page text can close a surrounding tag or break the statement.
 */
function jsLiteral(value: unknown): string {
  return JSON.stringify(value).replaceAll(/[<>\u2028\u2029]/g, (character) => UNSAFE_IN_SCRIPT[character] ?? character);
}
