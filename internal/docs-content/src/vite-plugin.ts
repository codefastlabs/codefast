import path from "node:path";

import { jsLiteral } from "@internal/docs-api/js-literal";
import type { ApiPage } from "@internal/docs-api/model";
import mdx from "@mdx-js/rollup";
import rehypeShiki from "@shikijs/rehype";
import { codeToHtml } from "shiki";
import type { Plugin, ViteDevServer } from "vite";

import { buildManifest } from "#build-manifest";
import { SHIKI_THEMES } from "#code-theme";
import { collectDocs, DEMOS_FOLDER, docsIn } from "#collect";
import type { DocsCollection } from "#collect";
import { DEMO_SOURCE_LANGS, demoFile } from "#demo-sources";
import { EXAMPLE_SOURCE_LANG } from "#example-sources";
import type { DocsLanguage, DocsLanguages, DocsPlaces } from "#language";
import { translationLanguages } from "#language";
import { pageToMarkdown } from "#markdown";
import type { LlmsTxtPackage, PageToMarkdownOptions } from "#markdown";
import type { DocPage } from "#page";
import { pagePlugins } from "#page-plugins";
import { PAGE_SYNTAX } from "#parse-page";
import { SOURCE_LANGUAGE } from "#paths";
import type { MarkdownWords } from "#words";

/**
 * The module that lists a site's pages, demos and nav tree.
 *
 * @since 0.0.1
 */
export const PAGES_MODULE_ID = "virtual:docs-content/pages";

/**
 * The module that lists the languages a site ships beyond English, each with a loader of its pages, which the module at
 * this id with `/<language>` after it holds.
 *
 * @since 0.0.4
 */
export const TRANSLATIONS_MODULE_ID = "virtual:docs-content/translations";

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

/** What a site gives its pages in each language, since it is said in words. */
interface GivenPerLanguage extends DocsLanguage, Pick<PageToMarkdownOptions, "dataTags" | "reference" | "storedItems"> {
  /** The packages that the site leads to, for its `llms.txt`. */
  readonly packages?: (() => ReadonlyArray<LlmsTxtPackage>) | undefined;
}

/**
 * Options for {@link docsContent}. All that a site gives its pages to name comes from {@link PageToMarkdownOptions}, so
 * an option added there reaches a page's Markdown wherever the site serves it.
 *
 * @since 0.0.1
 */
export interface DocsContentOptions
  extends DocsPlaces, Omit<PageToMarkdownOptions, "apiPages" | "demosDir" | "pages" | keyof GivenPerLanguage> {
  /** Reads the package's API reference, for the Markdown of a component page that shows `<Props>`. */
  readonly apiPages?: (() => Promise<ReadonlyArray<ApiPage>>) | undefined;
  /** Paths the site serves from outside `docs/`, such as `/api`, which a page may link like its own pages. */
  readonly generatedPages?: ReadonlyArray<string> | undefined;
  /**
   * The languages the site ships, by language tag, each with what its pages name in their own words; its pages are in
   * `docs/<tag>/`.
   */
  readonly languages: DocsLanguages<GivenPerLanguage>;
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
    /** The languages the site ships beyond English, as language tags. */
    readonly languages: ReadonlyArray<string>;
    /** Writes a page as Markdown, from its file as it is now. */
    readonly markdown: (page: DocPage) => Promise<string>;
    /** The packages that the site leads to from its `llms.txt` in one of its languages, or in English. */
    readonly packages: (language?: string) => ReadonlyArray<LlmsTxtPackage>;
    /** Every page of the site in one of its languages, or in English; after an edit, a dev server has read them again. */
    readonly pages: (language?: string) => ReadonlyArray<DocPage>;
    /** The fixed words of the site's Markdown in one of its languages, or in English. */
    readonly words: (language?: string) => MarkdownWords;
  };
}

/**
 * Writes one of a site's `pages`, all in the page's language, as Markdown, with what the site gives them to name.
 *
 * @since 0.0.1
 */
export async function docsMarkdown(
  page: DocPage,
  pages: ReadonlyArray<DocPage>,
  options: DocsContentOptions,
): Promise<string> {
  const { apiPages, docsDir, languages, ...given } = options;

  return pageToMarkdown(page, {
    ...given,
    ...(languages[page.language] ?? languages.en),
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
  const places: DocsPlaces = { docsDir, languages: options.languages };
  const demosDir = path.join(docsDir, DEMOS_FOLDER);
  const examplesDir = options.examplesDir === undefined ? undefined : path.resolve(options.examplesDir);
  // The guard reads these sets on every compile, so a rescan refills them in place.
  const demoNames = new Set<string>();
  const pageUrls = new Set<string>();
  const dependents = new Map<string, Set<string>>();

  function rescan(): DocsCollection {
    const next = collectDocs(places);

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
  const languages = translationLanguages(options.languages);
  // The code of each module the plugin serves, by its resolved id, written from the pages as they are now.
  const modules = new Map<string, () => string>([
    [`\0${PAGES_MODULE_ID}`, () => `${pagesCode(collection)}\n${demosCode(collection, demosDir)}`],
    [`\0${TRANSLATIONS_MODULE_ID}`, () => translationsCode(languages)],
    ...languages.map((language): [string, () => string] => [
      `\0${TRANSLATIONS_MODULE_ID}/${language}`,
      () => pagesCode(collection, language),
    ]),
  ]);

  function givenIn(language: string): GivenPerLanguage {
    return options.languages[language] ?? options.languages.en;
  }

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
        ...places,
        demoNames,
        displayRoot: options.repoRoot,
        examplesDir,
        onDependency,
        pageUrls,
      }),
    ],
  }) as Plugin;

  return {
    ...compile,
    name: "docs-content",
    api: {
      languages,
      markdown: (page) => docsMarkdown(page, docsIn(collection, page.language).pages, options),
      packages: (language = SOURCE_LANGUAGE) => givenIn(language).packages?.() ?? [],
      pages: (language = SOURCE_LANGUAGE) => docsIn(collection, language).pages,
      words: (language = SOURCE_LANGUAGE) => givenIn(language).words.markdown,
    },
    configureServer(server) {
      server.watcher.add(docsDir);
      server.watcher.on("all", (event, file) => onFileEvent(server, event, file));

      if (examplesDir !== undefined) {
        server.watcher.add(examplesDir);
        // A page shows every file of an example, at any depth, so one edited, added or removed changes the page.
        server.watcher.on("all", (_event, file) => {
          const [name = ""] = path.relative(examplesDir, file).split(path.sep);
          const pages = dependents.get(path.join(examplesDir, name));

          if (pages !== undefined) {
            invalidate(server, pages);
            server.ws.send({ type: "full-reload" });
          }
        });
      }
    },
    enforce: "pre",
    load(id) {
      return modules.get(id)?.();
    },
    resolveId(id) {
      return modules.has(`\0${id}`) ? `\0${id}` : undefined;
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
    // through the guard again, along with the modules listing them. An edited page changes only its translations.
    invalidate(
      server,
      event === "change" ? (dependents.get(file) ?? []) : new Set([...filesOf(previous), ...filesOf(collection)]),
    );

    for (const id of modules.keys()) {
      const module = server.moduleGraph.getModuleById(id);

      if (module) {
        server.moduleGraph.invalidateModule(module);
      }
    }

    server.ws.send({ type: "full-reload" });
  }
}

/** The file of every page of a site, in each of its languages. */
function filesOf({ pages, translations }: DocsCollection): Array<string> {
  return [pages, ...[...translations.values()].map((docs) => docs.pages)].flat().map((page) => page.file);
}

function pagesCode(docs: DocsCollection, language: string = SOURCE_LANGUAGE): string {
  const entries = docsIn(docs, language)
    .pages.filter((page) => page.language === language)
    .map((page) => `${jsLiteral(page.slug)}: () => import(${jsLiteral(page.file)})`);

  return [
    `export const pages = {${entries.join(",")}};`,
    `export const manifest = ${jsLiteral(buildManifest(docs, language))};`,
  ].join("\n");
}

function demosCode({ demoNames, pages }: DocsCollection, demosDir: string): string {
  // Only the demos a page runs: a file a page only shows as code may import a server or a build tool. A name with no
  // file is left to the guard, whose message points at the page.
  const entries = [...new Set(pages.flatMap((page) => page.demos))]
    .filter((name) => demoNames.has(name))
    .toSorted()
    .map((name) => `${jsLiteral(name)}: () => import(${jsLiteral(demoFile(demosDir, name))})`);

  return `export const demos = {${entries.join(",")}};`;
}

function translationsCode(languages: ReadonlyArray<string>): string {
  const entries = languages.map(
    (language) => `${jsLiteral(language)}: () => import(${jsLiteral(`${TRANSLATIONS_MODULE_ID}/${language}`)})`,
  );

  return `export const translations = {${entries.join(",")}};`;
}
