import path from "node:path";

import type { ApiPage } from "@internal/docs-api/model";
import { listExamples } from "@internal/docs-capture/node-examples";
import mdx from "@mdx-js/rollup";
import rehypeShiki from "@shikijs/rehype";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import { codeToHtml } from "shiki";
import type { PluggableList } from "unified";
import type { Plugin, ViteDevServer } from "vite";

import { SHIKI_THEMES } from "#code-theme";
import { collectDocs, DEMOS_FOLDER } from "#collect";
import type { DocsCollection } from "#collect";
import { DEMO_SOURCE_LANGS, demoFile, remarkDemoSources } from "#demo-sources";
import { EXAMPLE_SOURCE_LANG, remarkExampleSources } from "#example-sources";
import { remarkFacts } from "#facts";
import type { DocsFacts } from "#facts";
import { remarkDocsGuard } from "#guard";
import { remarkHeadingIds } from "#headings";
import { remarkKeyTables } from "#key-tables";
import { pageToMarkdown } from "#markdown";
import type { PageToMarkdownOptions } from "#markdown";
import { remarkPageExports } from "#page-exports";
import { remarkRelated } from "#related";
import { buildSearchRecords } from "#search";

/**
 * The module that lists a site's pages, demos and nav tree.
 *
 * @since 0.0.1
 */
export const PAGES_MODULE_ID = "virtual:docs-content/pages";

/**
 * The module that holds every page as Markdown; only server routes import it.
 *
 * @since 0.0.1
 */
export const MARKDOWN_MODULE_ID = "virtual:docs-content/markdown";

/**
 * Highlights a snippet to HTML with the themes and colors MDX code blocks use, for generated content such as API
 * signatures.
 *
 * @since 0.0.1
 */
export function highlightCode(code: string, lang: string): Promise<string> {
  return codeToHtml(code, { defaultColor: "light", lang, themes: SHIKI_THEMES });
}

/**
 * Options for {@link docsContent}.
 *
 * @since 0.0.1
 */
export interface DocsContentOptions {
  /** Reads the package's API reference, for the Markdown twin of a component page that shows `<Props>`. */
  readonly apiPages?: (() => Promise<ReadonlyArray<ApiPage>>) | undefined;
  /** Absolute path of the package's `docs/` folder. */
  readonly docsDir: string;
  /** Absolute path of the package's `examples/`, for sites whose pages show `<Example>`. */
  readonly examplesDir?: string | undefined;
  /** The `{{name}}` values a page's frontmatter and tag props may name: {@link DocsFacts}. */
  readonly facts?: DocsFacts | undefined;
  /** Paths the site serves from outside `docs/`, such as `/api`, which a page may link like its own pages. */
  readonly generatedPages?: ReadonlyArray<string> | undefined;
  /** What the Markdown twin of an `<InstallCommand>` installs: {@link PageToMarkdownOptions.installPackages}. */
  readonly installPackages?: PageToMarkdownOptions["installPackages"];
  /** The reference the Markdown twin of a `<Reference>` links: {@link PageToMarkdownOptions.reference}. */
  readonly reference?: PageToMarkdownOptions["reference"];
  /** Absolute path that shown file names are relative to, usually the repository root. */
  readonly repoRoot: string;
}

/**
 * Creates the Vite plugins that compile a package's `docs/` for one site.
 *
 * @remarks
 * Each page is its own chunk behind a dynamic import, the guard runs on every compile, and highlighting happens here so
 * no highlighter reaches the browser.
 *
 * @since 0.0.1
 */
export function docsContent(options: DocsContentOptions): Array<Plugin> {
  const docsDir = path.resolve(options.docsDir);
  const facts = options.facts ?? {};
  const demosDir = path.join(docsDir, DEMOS_FOLDER);
  const examplesDir = options.examplesDir === undefined ? undefined : path.resolve(options.examplesDir);
  const exampleNames = new Set(examplesDir === undefined ? [] : listExamples(examplesDir));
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

  const examplePlugins: PluggableList =
    examplesDir === undefined
      ? []
      : [
          [
            remarkExampleSources,
            {
              displayRoot: options.repoRoot,
              examplesDir,
              onDependency: (exampleDir: string, page: string) => {
                const pagesOfExample = dependents.get(exampleDir) ?? new Set<string>();

                pagesOfExample.add(page);
                dependents.set(exampleDir, pagesOfExample);
              },
            },
          ],
        ];

  const mdxPlugin = mdx({
    include: [path.join(docsDir, "**/*.mdx")],
    // Only the languages a page shows: without `langs`, Shiki loads every bundled grammar on each build.
    rehypePlugins: [
      [
        rehypeShiki,
        { defaultColor: "light", langs: [...DEMO_SOURCE_LANGS, EXAMPLE_SOURCE_LANG], themes: SHIKI_THEMES },
      ],
    ],
    remarkPlugins: [
      remarkFrontmatter,
      remarkGfm,
      [remarkFacts, { facts }],
      [remarkDocsGuard, { demoNames, exampleNames, pageUrls }],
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
      ...examplePlugins,
      [remarkRelated, { demoNames }],
      remarkKeyTables,
      remarkHeadingIds,
      remarkPageExports,
    ],
  });

  const manifestPlugin: Plugin = {
    name: "docs-content:manifest",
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
    hotUpdate({ file }) {
      // A twin holds what the reference says, which an edit of the package's source changes; nothing reloads for it.
      const module = isInDocs(file) ? undefined : this.environment.moduleGraph.getModuleById(`\0${MARKDOWN_MODULE_ID}`);

      if (module !== undefined) {
        this.environment.moduleGraph.invalidateModule(module);
      }
    },
    async load(id) {
      if (id === `\0${PAGES_MODULE_ID}`) {
        return pagesModule(collection, demosDir);
      }

      if (id === `\0${MARKDOWN_MODULE_ID}`) {
        const apiPages = await options.apiPages?.();
        const markdown = Object.fromEntries(
          collection.pages.map((page) => [
            page.slug,
            pageToMarkdown(page, {
              apiPages,
              demosDir,
              examplesDir,
              facts,
              installPackages: options.installPackages,
              pages: collection.pages,
              reference: options.reference,
            }),
          ]),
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
