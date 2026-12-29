import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

import type { FolderMeta } from "#folder-meta";
import { readFolderMeta } from "#folder-meta";
import type { DocsPlaces } from "#language";
import { pagePlace, translationLanguages } from "#language";
import type { NavNode } from "#manifest";
import type { DocPage } from "#page";
import { readPage } from "#page";
import { SOURCE_LANGUAGE } from "#paths";
import type { DocsPages } from "#translation";
import { collectTranslation } from "#translation";

/**
 * The folder under `docs/` that holds browser demos rather than pages.
 *
 * @since 0.0.1
 */
export const DEMOS_FOLDER = "demos";

/**
 * A demo file: a component (`.tsx`), or a module (`.ts`), config (`.jsonc`) or stylesheet (`.css`) a page shows the code
 * of, never a declaration file.
 */
const DEMO_FILE = /^(?!.*\.d\.ts$)(.+)\.(?:tsx?|jsonc|css)$/;

/**
 * What a site needs to know about its package's docs without compiling a page.
 *
 * @since 0.0.1
 */
export interface DocsCollection extends DocsPages {
  readonly demoNames: ReadonlySet<string>;
  /** The same pages in each language the site ships beyond English, by language tag. */
  readonly translations: ReadonlyMap<string, DocsPages>;
}

/**
 * The site's pages in one of its languages, English when it ships no other by that tag.
 *
 * @since 0.0.4
 */
export function docsIn(
  collection: Pick<DocsCollection, "pages" | "translations" | "tree">,
  language: string,
): DocsPages {
  return collection.translations.get(language) ?? collection;
}

/**
 * Reads every page's frontmatter and headings and every `meta.json` under `docs/`, and builds the nav tree, once in
 * each of the site's languages.
 *
 * @throws When a page is in the folder of no language, a page's frontmatter fails its schema, a folder's `meta.json` is
 *   missing, invalid, lists a name with no page or folder, or leaves a page out, or a file of another language
 *   translates nothing.
 *
 * @since 0.0.1
 */
export function collectDocs(places: DocsPlaces): DocsCollection {
  const { docsDir, languages } = places;

  // Nothing below reads a page outside the folders of the languages, so it would be left out with no word.
  for (const file of readdirSync(docsDir, { encoding: "utf8", recursive: true })) {
    if (file.endsWith(".mdx")) {
      pagePlace(path.join(docsDir, file), places);
    }
  }

  const pages: Array<DocPage> = [];
  const tree = readFolder(places, path.join(docsDir, SOURCE_LANGUAGE), [], pages);
  const demosDir = path.join(docsDir, DEMOS_FOLDER);
  const demoNames = new Set(
    existsSync(demosDir)
      ? readdirSync(demosDir)
          .map((entry) => DEMO_FILE.exec(entry)?.[1])
          .filter((name) => name !== undefined)
      : [],
  );

  const translations = new Map(
    translationLanguages(languages).map((language) => [
      language,
      collectTranslation(language, { pages, tree }, places),
    ]),
  );

  return { demoNames, pages, translations, tree };
}

function readFolder(
  places: DocsPlaces,
  folder: string,
  section: ReadonlyArray<string>,
  pages: Array<DocPage>,
): Array<NavNode> {
  const { docsDir } = places;
  const meta = requireFolderMeta(docsDir, folder);
  const entries = readdirSync(folder, { withFileTypes: true });
  const pageNames = new Set(
    entries.filter((entry) => entry.isFile() && entry.name.endsWith(".mdx")).map((entry) => entry.name.slice(0, -4)),
  );
  const folderNames = new Set(entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name));
  const metaFile = path.relative(docsDir, path.join(folder, "meta.json"));

  if (meta.pages.includes("index")) {
    throw new Error(`${metaFile}: "index" is the folder's own page and is not listed in "pages"`);
  }

  for (const name of pageNames) {
    if (name !== "index" && !meta.pages.includes(name)) {
      throw new Error(`${metaFile}: page "${name}.mdx" is not listed in "pages"`);
    }
  }

  for (const name of folderNames) {
    if (!meta.pages.includes(name)) {
      throw new Error(`${metaFile}: folder "${name}" is not listed in "pages"`);
    }
  }

  const nodes: Array<NavNode> = [];

  for (const name of meta.pages) {
    if (pageNames.has(name)) {
      const page = readPage(path.join(folder, `${name}.mdx`), section, places);

      pages.push(page);
      nodes.push({ title: page.frontmatter.title, type: "page", url: page.url });
    } else if (folderNames.has(name)) {
      const child = path.join(folder, name);
      const childMeta = requireFolderMeta(docsDir, child);

      if (childMeta.title === undefined) {
        throw new Error(`${path.relative(docsDir, path.join(child, "meta.json"))}: a folder's meta.json has a "title"`);
      }

      const indexFile = path.join(child, "index.mdx");
      const index = existsSync(indexFile) ? readPage(indexFile, section, places) : undefined;

      if (index) {
        pages.push(index);
      }

      nodes.push({
        children: readFolder(places, child, [...section, childMeta.title], pages),
        description: childMeta.description,
        name,
        title: childMeta.title,
        type: "folder",
        url: index?.url,
      });
    } else {
      throw new Error(`${metaFile}: "${name}" names no page or folder`);
    }
  }

  // A folder's own page is read with the folder that lists it, and nothing lists the home page.
  if (section.length === 0 && pageNames.has("index")) {
    pages.unshift(readPage(path.join(folder, "index.mdx"), section, places));
  }

  return nodes;
}

function requireFolderMeta(docsDir: string, folder: string): FolderMeta {
  const meta = readFolderMeta(folder, docsDir);

  if (meta === undefined) {
    throw new Error(
      `${path.relative(docsDir, path.join(folder, "meta.json"))}: every folder under docs/ has a meta.json`,
    );
  }

  return meta;
}
