/** A site's pages in a language beyond English. */

import { readdirSync } from "node:fs";
import path from "node:path";

import { readFolderWords } from "#folder-meta";
import type { DocsPlaces } from "#language";
import type { NavNode } from "#manifest";
import type { DocPage } from "#page";
import { readPage } from "#page";
import { SOURCE_LANGUAGE } from "#paths";

/**
 * Every page of a site in one language, in nav order, and the nav tree with that language's titles.
 *
 * @since 0.0.4
 */
export interface DocsPages {
  readonly pages: ReadonlyArray<DocPage>;
  readonly tree: ReadonlyArray<NavNode>;
}

/** Every file under `folder` by its path in it, but for the hidden ones an editor or a system leaves. */
function filesIn(folder: string): Set<string> {
  return new Set(
    readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
      .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)).split(path.sep).join("/")),
  );
}

/**
 * Reads the pages of one language from its folder in `docs/`, in the order of the English ones: each page's
 * translation, or the English page where there is none yet.
 *
 * @param language - The language, whose pages are in `docs/<language>/`.
 * @param source - The site's English pages and their nav tree.
 * @param places - Where the site's pages are, and what they may name.
 *
 * @throws When a folder's title is not translated, a file in the language's folder translates nothing, or no page is
 *   translated at all.
 *
 * @since 0.0.4
 */
export function collectTranslation(language: string, source: DocsPages, places: DocsPlaces): DocsPages {
  const root = path.join(places.docsDir, language);
  const sourceRoot = path.join(places.docsDir, SOURCE_LANGUAGE);
  const unread = filesIn(root);
  const english = new Map(source.pages.map((page) => [page.url, page]));
  const pages = new Map<string, DocPage>();

  /** The page at `url` in this language, under folders titled `section`. */
  function translate(url: string, section: ReadonlyArray<string>): DocPage | undefined {
    const page = english.get(url);

    if (page === undefined) {
      return undefined;
    }

    const file = path.relative(sourceRoot, page.file).split(path.sep).join("/");
    const translated = unread.delete(file) ? readPage(path.join(root, file), section, places) : { ...page, section };
    const found = { ...translated, frontmatter: { ...translated.frontmatter, apis: page.frontmatter.apis } };

    pages.set(url, found);

    return found;
  }

  function titleOf(page: DocPage): { readonly lang?: string | undefined; readonly title: string } {
    return { lang: page.language === language ? undefined : page.language, title: page.frontmatter.title };
  }

  function translateNodes(
    nodes: ReadonlyArray<NavNode>,
    folder: string,
    section: ReadonlyArray<string>,
  ): Array<NavNode> {
    return nodes.map((node): NavNode => {
      if (node.type === "page") {
        const page = translate(node.url, section);

        return page === undefined ? node : { ...node, ...titleOf(page) };
      }

      const child = path.posix.join(folder, node.name);
      const words = readFolderWords(path.join(root, child), places.docsDir);
      const meta = path.posix.join(child, "meta.json");

      if (words === undefined || (words.description === undefined) !== (node.description === undefined)) {
        const wanted = node.description === undefined ? '"title"' : '"title" and "description"';

        throw new Error(`${language}/${meta}: a folder of ${language} pages has a meta.json with its ${wanted}`);
      }

      unread.delete(meta);

      if (node.url !== undefined) {
        translate(node.url, section);
      }

      return {
        ...node,
        ...words,
        children: translateNodes(node.children, child, [...section, words.title]),
      };
    });
  }

  const tree = translateNodes(source.tree, "", []);

  // The home page is in no folder of the tree.
  translate("/", []);

  const [stray] = unread;

  if (stray !== undefined) {
    throw new Error(`${language}/${stray}: translates no page of ${SOURCE_LANGUAGE}/, and no folder with a title`);
  }

  if (![...pages.values()].some((page) => page.language === language)) {
    throw new Error(`${language}/: has no page yet; a site ships a language from its first translated page on`);
  }

  return { pages: source.pages.map((page) => pages.get(page.url) ?? page), tree };
}
