import path from "node:path";

import mdx from "@mdx-js/rollup";
import rehypeShiki from "@shikijs/rehype";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import type { Plugin, ViteDevServer } from "vite";

import { collectDocs, DEMOS_FOLDER } from "#collect";
import type { DocsCollection } from "#collect";
import { DEMO_SOURCE_LANG, demoFile, remarkDemoSources } from "#demo-sources";
import { remarkDocsGuard } from "#guard";
import { remarkHeadingIds } from "#headings";
import { pageToMarkdown } from "#markdown";
import { remarkPageExports } from "#page-exports";
import { buildSearchRecords } from "#search";

/**
 * The module that lists a site's pages, demos and nav tree.
 */
export const PAGES_MODULE_ID = "virtual:docs-content/pages";

/**
 * The module that holds every page as Markdown; only server routes import it.
 */
export const MARKDOWN_MODULE_ID = "virtual:docs-content/markdown";

/**
 * The Shiki themes code blocks are highlighted with; the shell switches between them by color scheme.
 */
export const SHIKI_THEMES = { dark: "github-dark", light: "github-light" } as const;

/**
 * Options for {@link docsContent}.
 */
export interface DocsContentOptions {
  /** Absolute path of the package's `docs/` folder. */
  readonly docsDir: string;
  /** Absolute path that shown file names are relative to, usually the repository root. */
  readonly repoRoot: string;
}

/**
 * Creates the Vite plugins that compile a package's `docs/` for one site.
 *
 * @remarks
 * Each page is its own chunk behind a dynamic import, the guard runs on every compile, and highlighting happens here so
 * no highlighter reaches the browser.
 */
export function docsContent(options: DocsContentOptions): Array<Plugin> {
  const docsDir = path.resolve(options.docsDir);
  const demosDir = path.join(docsDir, DEMOS_FOLDER);
  // The guard reads these sets on every compile, so a rescan refills them in place.
  const demoNames = new Set<string>();
  const pageUrls = new Set<string>();
  const dependents = new Map<string, Set<string>>();

  function rescan(): DocsCollection {
    const next = collectDocs({ docsDir });

    demoNames.clear();
    pageUrls.clear();

    for (const name of next.demoNames) {
      demoNames.add(name);
    }

    for (const page of next.pages) {
      pageUrls.add(page.url);
    }

    return next;
  }

  let collection: DocsCollection = rescan();

  const mdxPlugin = mdx({
    include: [path.join(docsDir, "**/*.mdx")],
    // Only the demo language: without `langs`, Shiki loads every bundled grammar on each build.
    rehypePlugins: [[rehypeShiki, { defaultColor: "light", langs: [DEMO_SOURCE_LANG], themes: SHIKI_THEMES }]],
    remarkPlugins: [
      remarkFrontmatter,
      remarkGfm,
      [remarkDocsGuard, { demoNames, pageUrls }],
      [
        remarkDemoSources,
        {
          demosDir,
          displayRoot: options.repoRoot,
          onDependency: (demo: string, page: string) => {
            const pagesOfDemo = dependents.get(demo) ?? new Set<string>();

            pagesOfDemo.add(page);
            dependents.set(demo, pagesOfDemo);
          },
        },
      ],
      remarkHeadingIds,
      remarkPageExports,
    ],
  });

  const manifestPlugin: Plugin = {
    name: "docs-content:manifest",
    configureServer(server) {
      server.watcher.add(docsDir);
      server.watcher.on("all", (event, file) => onFileEvent(server, event, file));
    },
    load(id) {
      if (id === `\0${PAGES_MODULE_ID}`) {
        return pagesModule(collection, demosDir);
      }

      if (id === `\0${MARKDOWN_MODULE_ID}`) {
        const markdown = Object.fromEntries(
          collection.pages.map((page) => [page.slug, pageToMarkdown(page, { demosDir })]),
        );

        return `export const markdown = ${jsLiteral(markdown)};`;
      }

      return undefined;
    },
    resolveId(id) {
      return id === PAGES_MODULE_ID || id === MARKDOWN_MODULE_ID ? `\0${id}` : undefined;
    },
  };

  function invalidate(server: ViteDevServer, files: Iterable<string>) {
    for (const file of files) {
      for (const module of server.moduleGraph.getModulesByFile(file) ?? []) {
        server.moduleGraph.invalidateModule(module);
      }
    }
  }

  function onFileEvent(server: ViteDevServer, event: string, file: string) {
    if (file !== docsDir && !file.startsWith(`${docsDir}${path.sep}`)) {
      return;
    }

    // An edited demo changes only the pages that show it.
    if (event === "change" && file.endsWith(".tsx")) {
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

    for (const id of [PAGES_MODULE_ID, MARKDOWN_MODULE_ID]) {
      const module = server.moduleGraph.getModuleById(`\0${id}`);

      if (module) {
        server.moduleGraph.invalidateModule(module);
      }
    }

    server.ws.send({ type: "full-reload" });
  }

  // `@mdx-js/rollup` is typed against Rollup's hooks, which Vite's Rolldown types read as optional-property mismatches.
  const compilePlugin = { ...mdxPlugin, enforce: "pre" } as Plugin;

  return [compilePlugin, manifestPlugin];
}

function pagesModule(collection: DocsCollection, demosDir: string): string {
  const pageEntries = collection.pages.map((page) => `${jsLiteral(page.slug)}: () => import(${jsLiteral(page.file)})`);
  const demoEntries = [...collection.demoNames]
    .toSorted()
    .map((name) => `${jsLiteral(name)}: () => import(${jsLiteral(demoFile(demosDir, name))})`);
  const manifest = {
    pages: collection.pages.map((page) => ({
      demos: page.demos,
      description: page.frontmatter.description,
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
