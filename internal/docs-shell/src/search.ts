import { SOURCE_LANGUAGE, splitAddress } from "@internal/docs-content/paths";

import type { SiteLanguage } from "#languages";
import { englishLang, TRANSLATION_LANGUAGES } from "#languages";
import { searchIndexPath, translatedTitleKey } from "#search-index";
import { SITES, siteEntry, siteOrigin, sitePageUrl, siteShips } from "#site-config";
import type { SiteId } from "#site-origin";

function isSiteId(value: string | undefined): value is SiteId {
  return SITES.some((site) => site.id === value);
}

/**
 * One full-text match, from this site's index or another site's merged into it.
 *
 * @since 0.0.1
 */
export interface SearchHit {
  /** The page's path on its site, the same in every language. */
  readonly path: string;
  /** The short name of the site the page belongs to: `ui`, or `codefastlabs.com` for the hub. */
  readonly site: string;
  readonly title: string;
  /** The language of the title where it is not the reader's: English, on a page with no translation. */
  readonly titleLang?: string | undefined;
  /** What opens the page: its path on this site, or its address on another, in the reader's language if it has it. */
  readonly url: string;
}

/**
 * What Pagefind returns for one result once its data has loaded.
 *
 * @since 0.0.1
 */
export interface PagefindResultData {
  readonly meta: Readonly<Record<string, string | undefined>>;
  readonly url: string;
}

/**
 * The part of a Pagefind bundle that merging touches.
 *
 * @since 0.0.1
 */
export interface MergeableIndex {
  readonly mergeIndex: (url: string, options?: { baseUrl?: string }) => Promise<void>;
}

/**
 * The part of a Pagefind bundle that answers a query: the results, best first, or nothing once a newer query came.
 */
export interface SearchableIndex {
  readonly debouncedSearch: (
    query: string,
  ) => Promise<{ readonly results: ReadonlyArray<{ readonly data: () => Promise<PagefindResultData> }> } | null>;
}

interface Pagefind extends MergeableIndex, SearchableIndex {
  init: () => Promise<void>;
  options: (options: { baseUrl?: string }) => Promise<void>;
}

/** How many results are read from the index of each language, best first. */
const RESULTS_READ = 12;

/** The index of each language this page has asked for. */
const indexes = new Map<SiteLanguage, Promise<Pagefind>>();

/** Whether a site answers for the entry file of its index at `url`. */
async function hasIndex(url: string): Promise<boolean> {
  try {
    const response = await fetch(`${url}pagefind-entry.json`, { mode: "cors" });

    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Merges into a language's `index` that of every other live site that ships the language and whose entry file answers;
 * returns the sites merged.
 *
 * @remarks
 * Pagefind loads a merged index lazily, at the first search, and one that fails rejects every search after; probing
 * first is what keeps a site that is down from breaking search on the others.
 *
 * @since 0.0.1
 */
export async function mergeLiveIndexes(
  index: MergeableIndex,
  currentSite: SiteId,
  language: SiteLanguage,
  probe: (url: string) => Promise<boolean> = hasIndex,
): Promise<ReadonlyArray<SiteId>> {
  const indexUrl = (id: SiteId): string => `${siteOrigin(id)}${searchIndexPath(language)}`;
  const candidates = SITES.filter(({ id, live }) => live && id !== currentSite && siteShips(id, language)).map(
    (site) => site.id,
  );
  const reachable = await Promise.all(candidates.map(async (id) => ((await probe(indexUrl(id))) ? id : undefined)));
  const merged = reachable.filter((id): id is SiteId => id !== undefined);

  for (const id of merged) {
    await index.mergeIndex(indexUrl(id), { baseUrl: `${siteOrigin(id)}/` });
  }

  return merged;
}

/**
 * The path of a page on its site, as the manifest writes it: Pagefind indexes `…/index.html`, so its URLs end in `/`.
 *
 * @since 0.0.1
 */
export function pagePath(url: string): string {
  return new URL(url, siteOrigin("hub")).pathname.replace(/\/(?:index\.html)?$/, "") || "/";
}

/**
 * Turns loaded Pagefind results into hits: each page once, whichever index found it, by its title in the reader's
 * language where it is translated, and labelled with the site it belongs to.
 *
 * @since 0.0.1
 */
export function toSearchHits(
  entries: ReadonlyArray<PagefindResultData>,
  currentSite: SiteId,
  language: SiteLanguage,
): Array<SearchHit> {
  const hits = new Map<string, SearchHit>();

  for (const { meta, url } of entries) {
    const site = isSiteId(meta["site"]) ? meta["site"] : currentSite;
    const { language: written, path } = splitAddress(pagePath(url), TRANSLATION_LANGUAGES);
    const key = `${site}${path}`;

    if (!hits.has(key)) {
      const title = meta[written === language ? "title" : translatedTitleKey(language)];

      hits.set(key, {
        path,
        site: siteEntry(site).name,
        title: title ?? meta["title"] ?? path,
        titleLang: title === undefined ? englishLang(language) : undefined,
        url: site === currentSite ? path : sitePageUrl(site, path, language),
      });
    }
  }

  return [...hits.values()];
}

/**
 * Loads this site's index of a language once and merges every other live site's into it.
 *
 * @remarks
 * - Each index is static and served with `Access-Control-Allow-Origin: *`, so merging needs no server. A site whose
 *   index does not answer is left out, so one missing index never breaks search on the others.
 * - Each language has its own copy of Pagefind's client, since a copy searches all it has loaded by the rules of one
 *   language.
 */
function loadIndex(currentSite: SiteId, language: SiteLanguage): Promise<Pagefind> {
  const loaded = indexes.get(language);

  if (loaded !== undefined) {
    return loaded;
  }

  const loading = (async () => {
    const module = (await import(/* @vite-ignore */ `${searchIndexPath(language)}pagefind.js`)) as Pagefind;

    await module.options({ baseUrl: "/" });
    await module.init();
    await mergeLiveIndexes(module, currentSite, language);

    return module;
  })();

  indexes.set(language, loading);
  // A failed load is forgotten, so the next search tries again.
  loading.catch(() => {
    indexes.delete(language);
  });

  return loading;
}

/**
 * Searches the pages of every live site in the reader's language, then the English ones, which hold what is not
 * translated; resolves `undefined` when a newer query superseded this one.
 *
 * @since 0.0.1
 */
export async function searchSites(
  currentSite: SiteId,
  language: SiteLanguage,
  query: string,
  load: (currentSite: SiteId, language: SiteLanguage) => Promise<SearchableIndex> = loadIndex,
): Promise<Array<SearchHit> | undefined> {
  const responses = await Promise.all(
    [...new Set<SiteLanguage>([language, SOURCE_LANGUAGE])].map(async (searched) => {
      const index = await load(currentSite, searched);

      return index.debouncedSearch(query);
    }),
  );
  const answers = responses.filter((response) => response !== null);

  if (answers.length < responses.length) {
    return undefined;
  }

  const results = answers.flatMap((response) => response.results.slice(0, RESULTS_READ));

  return toSearchHits(await Promise.all(results.map((result) => result.data())), currentSite, language);
}
