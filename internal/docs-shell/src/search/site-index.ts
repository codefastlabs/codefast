/** The search index of one site in one language, in an instance of Pagefind that holds no other. */

import type { SiteLanguage } from "#messages/languages";
import { searchIndexPath } from "#search/search-index";
import { siteOrigin } from "#site/site-config";
import type { SiteId } from "#site/site-origin";

/**
 * What an index holds of a page.
 *
 * @since 0.0.4
 */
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

/**
 * The index of a site in one language.
 *
 * @since 0.0.4
 */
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

/**
 * Which index: that of `site` in `language`, as a page of `currentSite` reaches it.
 *
 * @since 0.0.4
 */
export interface IndexAddress {
  readonly currentSite: SiteId;
  readonly language: SiteLanguage;
  readonly site: SiteId;
}

/**
 * The indexes a page searches, each loaded once.
 *
 * @since 0.0.4
 */
export interface SiteIndexes {
  /** Lets go of an index that failed, so that it is loaded anew when it is opened again. */
  readonly close: (address: IndexAddress) => void;
  /** Gives an index once it has loaded. */
  readonly open: (address: IndexAddress) => Promise<SiteIndex>;
}

/** The part of Pagefind's client that is used here. */
interface PagefindClient {
  /** Starts a search of the index in a folder. */
  readonly createInstance: (options: { readonly basePath: string }) => {
    /** Answers once the index has loaded, and rejects where it did not. */
    readonly filters: () => Promise<unknown>;
    readonly search: (query: string) => Promise<{ readonly results: ReadonlyArray<IndexMatch> }>;
  };
}

/** An index and the client that searches it. */
interface LoadedIndex extends SiteIndex {
  readonly client: PagefindClient;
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

/** How many times the client of each language was started. */
const starts = new Map<SiteLanguage, number>();

/** Starts a client, under an address of its own: for the same one a browser gives the client that it has loaded. */
async function startClient(language: SiteLanguage): Promise<PagefindClient> {
  const start = (starts.get(language) ?? 0) + 1;
  const address = `${searchIndexPath(language)}pagefind.js${start === 1 ? "" : `?start=${start}`}`;

  starts.set(language, start);

  return (await import(/* @vite-ignore */ address)) as PagefindClient;
}

/**
 * Loads an index. That of this site starts a client, and those of the other sites join the client once it has loaded.
 *
 * @remarks
 * A client has one worker, which runs all its indexes on one engine, a WebAssembly module.
 *
 * - The engine knows the endings of the words of one language, so each language has a client of its own.
 * - Every index starts the engine where none runs. Of two that start it together the later would take the memory of the
 *   earlier from under it, so the first index of a client loads alone.
 * - The worker is loaded from the folder of the first index, and a page may start one from its own site alone.
 */
async function loadIndex({ currentSite, language, site }: IndexAddress): Promise<LoadedIndex> {
  const folder = indexFolder({ currentSite, language, site });

  async function start(): Promise<Pick<LoadedIndex, "client" | "search">> {
    const client =
      site === currentSite
        ? await startClient(language)
        : (await openIndex({ currentSite, language, site: currentSite })).client;
    const instance = client.createInstance({ basePath: folder });

    await instance.filters();

    return { client, search: async (query) => (await instance.search(query)).results };
  }

  // The entry file is read at once, so that another site is connected to by the time its index may start.
  const [{ hash, page_count: pages }, started] = await Promise.all([readEntry(folder), start()]);

  return { ...started, isServed: async () => (await readEntry(folder)).hash === hash, pages };
}

const opened = new Map<string, Promise<LoadedIndex>>();

function openIndex(address: IndexAddress): Promise<LoadedIndex> {
  const folder = indexFolder(address);
  const index = opened.get(folder) ?? loadIndex(address);

  opened.set(folder, index);

  return index;
}

/**
 * The indexes that ⌘K searches.
 *
 * @since 0.0.4
 */
export const siteIndexes: SiteIndexes = {
  close: (address) => {
    opened.delete(indexFolder(address));
  },
  open: openIndex,
};
