import { SOURCE_LANGUAGE, splitAddress } from "@internal/docs-content/paths";

import type { SiteLanguage } from "#messages/languages";
import { englishLang, TRANSLATION_LANGUAGES } from "#messages/languages";
import { fold, searchIndexPath, translatedTitleKey } from "#search/search-index";
import { SITES, siteEntry, siteOrigin, sitePageUrl, siteShips } from "#site/site-config";
import type { SiteId } from "#site/site-origin";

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
  /** The page's text, its words separated by spaces. */
  readonly content: string;
  /** Which of those words the query matched, by position. */
  readonly locations: ReadonlyArray<number>;
  readonly meta: Readonly<Record<string, string | undefined>>;
  readonly url: string;
}

/**
 * The part of a Pagefind bundle that merging touches.
 *
 * @since 0.0.1
 */
export interface MergeableIndex {
  readonly mergeIndex: (url: string, options: IndexOptions) => Promise<void>;
}

/** What a site's index is loaded with: where its pages are, and the filter that finds them among those of all sites. */
interface IndexOptions {
  readonly baseUrl: string;
  readonly mergeFilter: SiteFilter;
}

interface SiteFilter {
  readonly site: SiteId;
}

/** The pages found for a query. A score compares only those of one site. */
interface PagefindResponse {
  readonly results: ReadonlyArray<{ readonly data: () => Promise<PagefindResultData>; readonly score: number }>;
}

/** The part of a Pagefind bundle that answers a query. */
interface SearchableIndex {
  /** Answers once the typing stops, and with nothing if a newer query came first. */
  readonly debouncedSearch: (query: string) => Promise<object | null>;
  readonly search: (query: string, options: { readonly filters: SiteFilter }) => Promise<PagefindResponse>;
}

/** How many pages the index of each site holds. */
type SitePages = Readonly<Partial<Record<SiteId, number>>>;

interface Pagefind extends MergeableIndex, SearchableIndex {
  filters: () => Promise<{ readonly site: SitePages }>;
  init: () => Promise<void>;
  options: (options: IndexOptions) => Promise<void>;
}

/**
 * The indexes of one language: this site's, and those of the other sites merged into it.
 */
export interface LanguageIndex {
  readonly index: SearchableIndex;
  readonly pages: SitePages;
}

/** How many of its own pages a site lists in each language, best first. */
const OWN_PAGES_LISTED = 12;

/** How many pages of the other sites follow them. */
const OTHER_PAGES_LISTED = 6;

/** How many pages the hub lists, its own among those of every site. */
const HUB_PAGES_LISTED = 12;

/** How many of its best pages each site gives where several are listed together. */
const PAGES_PER_SITE = 5;

/** Whether a word of a language has other endings, so that one form of it answers for another. */
const WORDS_CHANGE_ENDINGS: Readonly<Record<SiteLanguage, boolean>> = { en: true, vi: false };

/** The index of each language this page has asked for. */
const indexes = new Map<SiteLanguage, Promise<LanguageIndex>>();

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

  await Promise.all(
    merged.map((id) => index.mergeIndex(indexUrl(id), { baseUrl: `${siteOrigin(id)}/`, mergeFilter: { site: id } })),
  );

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
function loadIndex(currentSite: SiteId, language: SiteLanguage): Promise<LanguageIndex> {
  const loaded = indexes.get(language);

  if (loaded !== undefined) {
    return loaded;
  }

  const loading = (async (): Promise<LanguageIndex> => {
    const module = (await import(/* @vite-ignore */ `${searchIndexPath(language)}pagefind.js`)) as Pagefind;

    await module.options({ baseUrl: "/", mergeFilter: { site: currentSite } });
    await module.init();
    await mergeLiveIndexes(module, currentSite, language);

    const { site: pages } = await module.filters();

    return { index: module, pages };
  })();

  indexes.set(language, loading);
  // A failed load is forgotten, so the next search tries again.
  loading.catch(() => {
    indexes.delete(language);
  });

  return loading;
}

/** The letters and digits of a word, folded: what one word is compared with another by. */
function bareWord(word: string): string {
  return fold(word).replaceAll(/[^\p{L}\p{N}]+/gu, "");
}

/**
 * Whether a page in `language` holds each word of a query.
 *
 * @remarks
 * Pagefind finds pages for any word: where no page has it, those with the longest word it starts with, be that one
 * letter. Half of an English word is enough, as its ending may be another on the page: `disposing` finds `disposed`.
 */
function holdsWords({ content, locations }: PagefindResultData, language: SiteLanguage, query: string): boolean {
  const words = content.split(/\s+/);
  const matched = locations.map((location) => bareWord(words[location] ?? ""));

  return query.split(/\s+/).every((typed) => {
    const word = bareWord(typed);
    const asked = WORDS_CHANGE_ENDINGS[language] ? word.slice(0, Math.max(3, Math.floor(word.length / 2))) : word;

    return matched.some((found) => found.includes(asked));
  });
}

/** The words of a query an English page can hold: those typed without marks. */
function unmarkedWords(query: string): string {
  return query
    .split(/\s+/)
    .filter((word) => fold(word) === word.toLowerCase())
    .join(" ");
}

/**
 * How much the words of a query weigh in Pagefind's score of a page, where `found` of a site's `pages` hold them.
 *
 * @remarks
 * It is the weight of BM25: the fewer the pages, the more. So the site that is about a word scores the lowest for it,
 * and scores of two sites compare only without it.
 */
function wordWeight(found: number, pages: number): number {
  return Math.log(1 + (pages - found + 0.5) / (found + 0.5));
}

/** A page that holds the words of a query, and how much of it is about them, on one scale for every site. */
interface FoundPage {
  readonly page: PagefindResultData;
  readonly relevance: number;
}

/** What is listed of one language: the site's own pages, then the others. The hub's, which are few, count as others. */
interface LanguagePages {
  readonly others: ReadonlyArray<PagefindResultData>;
  readonly own: ReadonlyArray<PagefindResultData>;
}

/** The best pages of one language that hold the words of a query, or `undefined` once a newer query came. */
async function searchLanguage(
  { index, pages }: LanguageIndex,
  currentSite: SiteId,
  language: SiteLanguage,
  query: string,
): Promise<LanguagePages | undefined> {
  if ((await index.debouncedSearch(query)) === null) {
    return undefined;
  }

  const search = async (site: SiteId, length: number): Promise<ReadonlyArray<FoundPage>> => {
    const { results } = await index.search(query, { filters: { site } });
    const weight = wordWeight(results.length, pages[site] ?? 0);
    const best = await Promise.all(
      results.slice(0, length).map(async ({ data, score }) => ({ page: await data(), relevance: score / weight })),
    );

    return best.filter(({ page }) => holdsWords(page, language, query));
  };
  const isHub = currentSite === "hub";
  const others = SITES.map(({ id }) => id).filter((id) => pages[id] !== undefined && (isHub || id !== currentSite));
  const [own, ...found] = await Promise.all([
    isHub ? [] : search(currentSite, OWN_PAGES_LISTED),
    ...others.map((site) => search(site, PAGES_PER_SITE)),
  ]);

  const ranked = found.flat().toSorted((one, other) => other.relevance - one.relevance);
  const listed = ranked.slice(0, isHub ? HUB_PAGES_LISTED : OTHER_PAGES_LISTED);

  return { others: listed.map(({ page }) => page), own: own.map(({ page }) => page) };
}

/**
 * Searches every live site; resolves `undefined` when a newer query superseded this one.
 *
 * @remarks
 * This site's pages come first, and in each part those in the reader's language before the English ones, which hold what
 * is not translated.
 *
 * @since 0.0.1
 */
export async function searchSites(
  currentSite: SiteId,
  language: SiteLanguage,
  query: string,
  load: (currentSite: SiteId, language: SiteLanguage) => Promise<LanguageIndex> = loadIndex,
): Promise<Array<SearchHit> | undefined> {
  const answers = await Promise.all(
    [...new Set<SiteLanguage>([language, SOURCE_LANGUAGE])].map(async (searched) => {
      const words = searched === SOURCE_LANGUAGE ? unmarkedWords(query) : query;

      return words === ""
        ? { others: [], own: [] }
        : searchLanguage(await load(currentSite, searched), currentSite, searched, words);
    }),
  );
  const found = answers.filter((answer) => answer !== undefined);
  const pages = [...found.flatMap(({ own }) => own), ...found.flatMap(({ others }) => others)];

  return found.length < answers.length ? undefined : toSearchHits(pages, currentSite, language);
}
