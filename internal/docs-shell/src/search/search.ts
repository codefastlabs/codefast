/** What ⌘K finds in the text of the pages of every site, as the sites answer. */

import { SOURCE_LANGUAGE, splitAddress } from "@internal/docs-content/paths";
import { preconnect } from "react-dom";

import { pause } from "#lib/pause";
import type { SiteLanguage } from "#messages/languages";
import { englishLang, TRANSLATION_LANGUAGES } from "#messages/languages";
import { askedWords } from "#search/query-words";
import { translatedTitleKey } from "#search/search-index";
import type { IndexedPage, SiteIndexes } from "#search/site-index";
import { siteIndexes } from "#search/site-index";
import type { FoundPage } from "#search/site-search";
import { searchSite } from "#search/site-search";
import { SITES, siteEntry, siteOrigin, sitePageUrl, siteShips } from "#site/site-config";
import type { SiteId } from "#site/site-origin";

function isSiteId(value: string | undefined): value is SiteId {
  return SITES.some((site) => site.id === value);
}

/**
 * One full-text match, on this site or another.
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

/** A query as a reader typed it. */
export interface SearchRequest {
  readonly currentSite: SiteId;
  /** The reader's language. */
  readonly language: SiteLanguage;
  readonly query: string;
  /** Aborted once a newer query takes the place of this one, so that no page is read for it. */
  readonly signal: AbortSignal;
}

/** What is known of a query so far. */
export interface SearchAnswer {
  /** The pages found, best first. A later answer adds to the end of them and moves none. */
  readonly hits: ReadonlyArray<SearchHit>;
  /** It ends with `done`, or with `failed` where a site did not answer whose pages a reader looks for here. */
  readonly status: "done" | "failed" | "loading";
}

/** How many of its own pages a site lists in each language, best first. */
const OWN_PAGES_LISTED = 12;

/** How many pages of the other sites follow them. */
const OTHER_PAGES_LISTED = 6;

/** How many pages the hub lists, its own among those of every site. */
const HUB_PAGES_LISTED = 12;

/** How many of its best pages each site gives where several are listed together. */
const PAGES_PER_SITE = 5;

/** How long the typing rests before the pages found are read, each with a request of its own. */
const TYPING_REST_MS = 300;

/** How long the indexes of the other sites wait for the pages of this one before they load too. */
const HEAD_START_MS = 3000;

/** How long pages wait for others that belong above them, once they are found. */
const ORDER_WAIT_MS = 300;

/**
 * The path of a page on its site, as the manifest writes it: Pagefind indexes `…/index.html`, so its URLs end in `/`.
 *
 * @since 0.0.1
 */
export function pagePath(url: string): string {
  return new URL(url, siteOrigin("hub")).pathname.replace(/\/(?:index\.html)?$/, "") || "/";
}

/**
 * Turns the pages found into hits: each page once, whichever index found it, by its title in the reader's language where
 * it is translated, and labelled with the site it belongs to.
 *
 * @since 0.0.1
 */
export function toSearchHits(
  pages: Iterable<Pick<IndexedPage, "meta" | "url">>,
  currentSite: SiteId,
  language: SiteLanguage,
): Array<SearchHit> {
  const hits = new Map<string, SearchHit>();

  for (const { meta, url } of pages) {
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

/** The languages of the pages a reader is shown: their own, then English, which has what is not translated. */
function shownLanguages(language: SiteLanguage): ReadonlyArray<SiteLanguage> {
  return [...new Set<SiteLanguage>([language, SOURCE_LANGUAGE])];
}

/** The other sites that are live. */
function otherSites(currentSite: SiteId): ReadonlyArray<SiteId> {
  return SITES.filter(({ id, live }) => live && id !== currentSite).map(({ id }) => id);
}

/**
 * Does what a first search would wait for, while the reader still types: it loads the indexes of this site, and connects
 * to the others.
 *
 * @since 0.0.1
 */
export function prepareSearch(
  currentSite: SiteId,
  language: SiteLanguage,
  indexes: Pick<SiteIndexes, "open"> = siteIndexes,
): void {
  for (const written of shownLanguages(language)) {
    if (siteShips(currentSite, written)) {
      // The search that needs an index tells that it failed, and loads it anew.
      indexes.open({ currentSite, language: written, site: currentSite }).catch(() => undefined);
    }
  }

  for (const site of otherSites(currentSite)) {
    preconnect(siteOrigin(site), { crossOrigin: "anonymous" });
  }
}

/**
 * Searches every live site, each in an index of its own, and tells what is found as the sites answer.
 *
 * @remarks
 * - The pages of this site come first, as soon as it answers. Those of the others follow, ranked together, and on the hub
 *   its own few pages are among them. In each part, pages in the reader's language stand before the English ones, which
 *   hold what is not translated.
 * - A site that is slow holds back its own pages alone, and one that fails is left out until the next search.
 *
 * @since 0.0.1
 */
export async function* searchSites(
  { currentSite, language, query, signal }: SearchRequest,
  indexes: SiteIndexes = siteIndexes,
): AsyncGenerator<SearchAnswer, void> {
  const isHub = currentSite === "hub";
  const others = otherSites(currentSite);
  const ranked = isHub ? [currentSite, ...others] : others;
  /** The sites whose pages a reader looks for here. */
  const sought = isHub ? ranked : [currentSite];
  const languages = shownLanguages(language);
  const rest = pause(TYPING_REST_MS);
  const { promise: firstRanked, resolve: startRanking } = Promise.withResolvers<void>();
  /** What each site found, or `undefined` where it failed. */
  const answers = new Map<SiteId, ReadonlyArray<FoundPage> | undefined>();
  const listed = new Set<FoundPage>();

  async function ask(site: SiteId, start: Promise<unknown>): Promise<void> {
    const found = await searchSite({
      indexes,
      isSought: sought.includes(site),
      length: isHub || site !== currentSite ? PAGES_PER_SITE : OWN_PAGES_LISTED,
      questions: languages
        .filter((written) => siteShips(site, written))
        .map((written) => ({ address: { currentSite, language: written, site }, words: askedWords(query, written) }))
        .filter(({ words }) => words !== ""),
      reader: language,
      rest,
      signal,
      start,
    });

    answers.set(site, found);

    if (ranked.includes(site) && found !== undefined && found.length > 0) {
      startRanking();
    }
  }

  /** Adds what was found since to the list: of this site all, and of those that are ranked the best. */
  function list(rankedPages: ReadonlyArray<FoundPage>, status: SearchAnswer["status"]): SearchAnswer {
    const own = isHub ? [] : (answers.get(currentSite) ?? []);
    const best = languages.flatMap((written) =>
      rankedPages
        .filter((page) => page.written === written)
        .toSorted((one, other) => other.relevance - one.relevance)
        .slice(0, isHub ? HUB_PAGES_LISTED : OTHER_PAGES_LISTED),
    );

    for (const page of [...own, ...best]) {
      listed.add(page);
    }

    return {
      hits: toSearchHits(
        Array.from(listed, ({ page }) => page),
        currentSite,
        language,
      ),
      status,
    };
  }

  const own = ask(currentSite, Promise.resolve());
  const start = isHub ? Promise.resolve() : Promise.race([own, pause(HEAD_START_MS)]);
  const theirs = others.map((site) => ({ answer: ask(site, start), site }));
  const asked = [{ answer: own, site: currentSite }, ...theirs];
  const ranking = Promise.race([
    Promise.all((isHub ? asked : theirs).map(({ answer }) => answer)),
    firstRanked.then(() => pause(ORDER_WAIT_MS)),
  ]);
  const late = (): ReadonlyArray<Promise<void>> =>
    asked.filter(({ site }) => !answers.has(site)).map(({ answer }) => answer);
  const rankedPages = (): ReadonlyArray<FoundPage> => ranked.flatMap((site) => answers.get(site) ?? []);

  if (!isHub) {
    await Promise.race([own, ranking.then(() => pause(ORDER_WAIT_MS))]);
    yield list([], "loading");
  }

  await ranking;

  for (let waiting = late(); waiting.length > 0; waiting = late()) {
    yield list(rankedPages(), "loading");
    await Promise.race(waiting);
  }

  yield list(rankedPages(), sought.every((site) => answers.get(site) !== undefined) ? "done" : "failed");
}
