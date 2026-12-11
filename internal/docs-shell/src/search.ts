import { SITES, siteEntry, siteOrigin } from "#site-config";
import type { SiteId } from "#site-origin";

function isSiteId(value: string | undefined): value is SiteId {
  return SITES.some((site) => site.id === value);
}

function siteLabel(id: SiteId): string {
  return siteEntry(id).name;
}

/**
 * One full-text match, from this site's index or another site's merged into it.
 *
 * @since 0.0.1
 */
export interface SearchHit {
  readonly excerpt: string;
  /** The top-level folder the page sits in on its site, such as "Guides"; empty for a page outside one. */
  readonly section: string;
  /** The short name of the site the page belongs to: `ui`, or `codefastlabs.com` for the hub. */
  readonly site: string;
  readonly title: string;
  readonly url: string;
}

/**
 * What Pagefind returns for one result once its data has loaded.
 *
 * @since 0.0.1
 */
export interface PagefindResultData {
  readonly excerpt: string;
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

interface Pagefind extends MergeableIndex {
  debouncedSearch: (query: string) => Promise<{ results: Array<{ data: () => Promise<PagefindResultData> }> } | null>;
  init: () => Promise<void>;
  options: (options: { baseUrl?: string }) => Promise<void>;
}

/**
 * The URL path every site serves its Pagefind bundle from; the hub reads the others' from their origins.
 *
 * @since 0.0.1
 */
export const PAGEFIND_PATH = "/pagefind/";

let pagefind: Promise<Pagefind> | undefined;

/**
 * Whether the site at `origin` answers for its Pagefind entry file.
 *
 * @since 0.0.1
 */
export async function hasIndex(origin: string): Promise<boolean> {
  try {
    const response = await fetch(`${origin}${PAGEFIND_PATH}pagefind-entry.json`, { mode: "cors" });

    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Merges the index of every other live site whose entry file answers into `index`; returns the sites merged.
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
  probe: (origin: string) => Promise<boolean> = hasIndex,
): Promise<ReadonlyArray<SiteId>> {
  const candidates = SITES.filter((site) => site.live && site.id !== currentSite).map((site) => site.id);
  const reachable = await Promise.all(candidates.map(async (id) => ((await probe(siteOrigin(id))) ? id : undefined)));
  const merged = reachable.filter((id): id is SiteId => id !== undefined);

  for (const id of merged) {
    await index.mergeIndex(`${siteOrigin(id)}${PAGEFIND_PATH}`, { baseUrl: `${siteOrigin(id)}/` });
  }

  return merged;
}

const INDEX_HTML_SUFFIX = "/index.html";

/**
 * A page URL as the manifest writes it: Pagefind indexes `…/index.html`, so its URLs end in `/` (or `index.html`).
 *
 * @since 0.0.1
 */
export function normalizePageUrl(url: string): string {
  let end = url.length;

  if (url.endsWith(INDEX_HTML_SUFFIX)) {
    end -= INDEX_HTML_SUFFIX.length;
  } else {
    while (end > 0 && url[end - 1] === "/") {
      end -= 1;
    }
  }

  return end === 0 ? "/" : url.slice(0, end);
}

/**
 * Turns loaded Pagefind results into hits: normalized URLs, each page once, labelled with the site it belongs to.
 *
 * @since 0.0.1
 */
export function toSearchHits(entries: ReadonlyArray<PagefindResultData>, currentSite: SiteId): Array<SearchHit> {
  const seen = new Set<string>();
  const hits: Array<SearchHit> = [];

  for (const entry of entries) {
    const url = normalizePageUrl(entry.url);

    if (!seen.has(url)) {
      seen.add(url);
      hits.push({
        excerpt: entry.excerpt,
        section: entry.meta.section ?? "",
        site: siteLabel(isSiteId(entry.meta.site) ? entry.meta.site : currentSite),
        title: entry.meta.title ?? url,
        url,
      });
    }
  }

  return hits;
}

/**
 * Loads this site's Pagefind bundle once and merges every other live site's index into it.
 *
 * @remarks
 * Each bundle is static and served with `Access-Control-Allow-Origin: *`, so merging needs no server. A site whose
 * index does not answer is left out, so one missing index never breaks search on the others.
 *
 * @since 0.0.1
 */
export function loadSearch(currentSite: SiteId): Promise<Pagefind> {
  pagefind ??= (async () => {
    const module = (await import(/* @vite-ignore */ `${PAGEFIND_PATH}pagefind.js`)) as Pagefind;

    await module.options({ baseUrl: "/" });
    await module.init();
    await mergeLiveIndexes(module, currentSite);

    return module;
  })();

  pagefind.catch(() => {
    pagefind = undefined;
  });

  return pagefind;
}

/**
 * Searches every loaded index; resolves `undefined` when a newer query superseded this one.
 *
 * @since 0.0.1
 */
export async function searchSites(currentSite: SiteId, query: string): Promise<Array<SearchHit> | undefined> {
  const index = await loadSearch(currentSite);
  const response = await index.debouncedSearch(query);

  if (response === null) {
    return undefined;
  }

  return toSearchHits(await Promise.all(response.results.slice(0, 12).map((result) => result.data())), currentSite);
}
