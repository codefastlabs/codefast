/** The search indexes of a site, one for each of its languages, which Pagefind builds from the prerendered pages. */

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { SOURCE_LANGUAGE, splitAddress } from "@internal/docs-content/paths";
import type { DocsContentPlugin } from "@internal/docs-content/vite-plugin";
import * as pagefind from "pagefind";

import { escapeXml } from "#node/escape-xml";
import { fold, searchIndexPath, translatedTitleKey } from "#search/search-index";

/**
 * Options for {@link writeSearchIndexes}.
 *
 * @since 0.0.4
 */
export interface SearchIndexesOptions {
  /** The site's pages in each of its languages and their Markdown, as `docsContent` hands them out. */
  readonly content: Pick<DocsContentPlugin["api"], "languages" | "markdown" | "pages">;
  /** The folder the prerendered pages are in. */
  readonly outputDir: string;
  /** The URL path of every page in the language it is written in; of two equal matches, the page listed first leads. */
  readonly paths: ReadonlyArray<string>;
}

/** The tag that opens what search reads of a page; React escapes a `>` inside an attribute. */
const SEARCHED_BODY = /<[a-z]+ [^>]*data-pagefind-body[^>]*>/;

/** A word written with a `đ`. */
const STROKED_WORD = /[\p{L}\p{M}\p{N}]*đ[\p{L}\p{M}\p{N}]*/giu;

function failOn(errors: ReadonlyArray<string>, task: string): void {
  if (errors.length > 0) {
    throw new Error(`Pagefind could not ${task}: ${errors.join("; ")}`);
  }
}

/** The title of an English page in each language it is translated into, under the key ⌘K reads it by. */
function translatedTitles(url: string, content: SearchIndexesOptions["content"]): string {
  return content.languages
    .flatMap((language) => {
      const page = content
        .pages(language)
        .find((translated) => translated.url === url && translated.language === language);

      // Pagefind reads one literal `key:value` per attribute; a second pair after a comma joins the first's value.
      return page === undefined
        ? []
        : `<span data-pagefind-meta="${escapeXml(`${translatedTitleKey(language)}:${page.frontmatter.title}`)}" hidden></span>`;
    })
    .join("");
}

/** The words of a translated page that are written with a `đ`, with a `d` in its place, as readers type them. */
async function strokelessWords(
  url: string,
  language: string,
  content: SearchIndexesOptions["content"],
): Promise<string> {
  const page = content.pages(language).find((translated) => translated.url === url);
  const words = page === undefined ? [] : ((await content.markdown(page)).match(STROKED_WORD) ?? []);

  return words.length === 0 ? "" : `<p>${words.map(fold).join(" ")}</p>`;
}

/**
 * Has Pagefind's worker ask for its engine once. Every index comes with a copy of that WebAssembly module, all the same,
 * and Pagefind loads the one of each index that ⌘K searches, only to run the first.
 *
 * @remarks
 * It is put before the worker's own script as text, so it uses nothing from outside itself. The engine of an index is
 * known by the name of its file, which says what language it is for.
 */
function shareEngine(): void {
  const load = globalThis.fetch;
  const engines = new Map<string, Promise<Response>>();

  globalThis.fetch = async (input, init) => {
    const name = typeof input === "string" ? /\/wasm\.[^/]+$/.exec(input)?.[0] : undefined;

    if (name === undefined) {
      return load(input, init);
    }

    const engine = engines.get(name) ?? load(input, init);

    engines.set(name, engine);

    return (await engine).clone();
  };
}

/** Writes the index of one language and returns how many pages it holds. */
async function writeSearchIndex(
  language: string,
  { content, outputDir, paths }: SearchIndexesOptions,
): Promise<number> {
  const { errors, index } = await pagefind.createIndex({ includeCharacters: "@/-." });

  if (!index) {
    throw new Error(`Pagefind could not start: ${errors.join("; ")}`);
  }

  let records = 0;

  for (const address of paths) {
    const place = splitAddress(address, content.languages);
    const sourcePath = path.posix.join(address, "index.html").slice(1);
    const html = place.language === language ? readFileSync(path.join(outputDir, sourcePath), "utf8") : "";

    if (SEARCHED_BODY.test(html)) {
      // What the page itself does not say goes into the copy Pagefind reads, never into the page.
      const added =
        language === SOURCE_LANGUAGE
          ? translatedTitles(place.path, content)
          : await strokelessWords(place.path, language, content);
      const read = await index.addHTMLFile({
        content: html.replace(SEARCHED_BODY, (tag) => `${tag}${added}`),
        sourcePath,
      });

      failOn(read.errors, `index ${address}`);
      records += 1;
    }
  }

  const outputPath = path.join(outputDir, searchIndexPath(language));
  const written = await index.writeFiles({ outputPath });

  failOn(written.errors, "write its index");

  const worker = path.join(outputPath, "pagefind-worker.js");

  writeFileSync(worker, `(${shareEngine.toString()})();\n${readFileSync(worker, "utf8")}`);

  return records;
}

/**
 * Writes the search index of each language of a site beside its pages, and returns how many pages they hold. A page that
 * marks nothing to search in, such as a list of components, is in none.
 *
 * @throws When Pagefind cannot read a page or write an index.
 *
 * @since 0.0.4
 */
export async function writeSearchIndexes(options: SearchIndexesOptions): Promise<number> {
  let records = 0;

  try {
    for (const language of [SOURCE_LANGUAGE, ...options.content.languages]) {
      records += await writeSearchIndex(language, options);
    }
  } finally {
    await pagefind.close();
  }

  return records;
}
