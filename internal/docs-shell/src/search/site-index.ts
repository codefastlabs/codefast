/** The search index of one site in one language, in an instance of Pagefind that holds no other. */

import { SOURCE_LANGUAGE } from "@internal/docs-content/paths";

import type { SiteLanguage } from "#messages/languages";
import { searchIndexPath } from "#search/search-index";
import { siteOrigin } from "#site/site-config";
import type { SiteId } from "#site/site-origin";

/** What an index holds of a page. */
export interface IndexedPage {
  /** The page's text, its words separated by spaces. */
  readonly content: string;
  /** Which of those words the query matched, by position. */
  readonly locations: ReadonlyArray<number>;
  readonly meta: Readonly<Record<string, string | undefined>>;
  readonly url: string;
}

/** A page that a query matches. */
interface IndexMatch {
  /** Loads the page, a file of its own. */
  readonly data: () => Promise<IndexedPage>;
  /** How well it matches, compared with the other pages of its index alone. */
  readonly score: number;
}

/** The index of a site in one language. */
export interface SiteIndex {
  /** Whether it is the one the site serves now. After a later deploy it is not, and the files of its words are gone. */
  readonly isServed: () => Promise<boolean>;
  /** How many pages it holds. */
  readonly pages: number;
  /**
   * Finds the pages that match a query, best first. Where a file of words does not load, they are found without those
   * words, and the next search asks for the file again.
   */
  readonly search: (query: string) => Promise<ReadonlyArray<IndexMatch>>;
}

/** Which index: that of `site` in `language`, as a page of `currentSite` reaches it. */
export interface IndexAddress {
  readonly currentSite: SiteId;
  readonly language: SiteLanguage;
  readonly site: SiteId;
}

/** The indexes a page searches, each loaded once. */
export interface SiteIndexes {
  /** Lets go of an index that failed, so that it is loaded anew when it is opened again. */
  readonly close: (address: IndexAddress) => void;
  /** Whether an index was opened: it may still be loading. */
  readonly isOpen: (address: IndexAddress) => boolean;
  /** Gives an index, which it loads first unless it is open. */
  readonly open: (address: IndexAddress) => Promise<SiteIndex>;
}

/** The part of Pagefind's client that is used here. */
interface PagefindClient {
  readonly createInstance: (options: { readonly basePath: string }) => {
    /** Rejects where the index did not load. */
    readonly search: (query: string) => Promise<{ readonly results: ReadonlyArray<IndexMatch> }>;
  };
}

/** What the entry file of an index says of it. */
interface IndexEntry {
  /** What the files of its words are named by: another in each deploy that changes a page. */
  readonly hash: string;
  readonly page_count: number;
}

/** The URL of the folder an index is in. */
function indexFolder({ currentSite, language, site }: IndexAddress): string {
  return `${site === currentSite ? "" : siteOrigin(site)}${searchIndexPath(language)}`;
}

/**
 * Reads the entry file of an index, which has one language. It passes the browser's cache by, where a request that never
 * ends would hold up the next one for the same file.
 */
async function readEntry(folder: string): Promise<IndexEntry> {
  const response = await fetch(`${folder}pagefind-entry.json`, { cache: "no-store" });
  const { languages } = (await response.json()) as { readonly languages: Readonly<Record<string, IndexEntry>> };
  const [entry] = Object.values(languages);

  if (entry === undefined) {
    throw new Error(`No index in ${folder}`);
  }

  return entry;
}

/**
 * Loads an index.
 *
 * @remarks
 * All instances share one worker. The first one starts it from its own folder, and a page may start a worker from its
 * own site alone. So the first index a page opens is one of its site, and none is ever destroyed, which would end the
 * worker with the last of them.
 */
async function loadIndex(folder: string): Promise<SiteIndex> {
  const client = (await import(/* @vite-ignore */ `${searchIndexPath(SOURCE_LANGUAGE)}pagefind.js`)) as PagefindClient;
  const index = client.createInstance({ basePath: folder });
  const { hash, page_count: pages } = await readEntry(folder);

  return {
    isServed: async () => (await readEntry(folder)).hash === hash,
    pages,
    search: async (query) => (await index.search(query)).results,
  };
}

const opened = new Map<string, Promise<SiteIndex>>();

/** The indexes that ⌘K searches. */
export const siteIndexes: SiteIndexes = {
  close: (address) => {
    opened.delete(indexFolder(address));
  },
  isOpen: (address) => opened.has(indexFolder(address)),
  open: (address) => {
    const folder = indexFolder(address);
    const index = opened.get(folder) ?? loadIndex(folder);

    opened.set(folder, index);

    return index;
  },
};
