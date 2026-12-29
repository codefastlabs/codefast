/** What one site finds for a query: the best pages of its index in each language that is asked. */

import { pause } from "#lib/pause";
import type { SiteLanguage } from "#messages/languages";
import { holdsWords } from "#search/query-words";
import type { IndexAddress, IndexedPage, SiteIndex, SiteIndexes } from "#search/site-index";

/** How long a site has to answer before the search goes on without it. */
const ANSWER_LIMIT_MS = 10_000;

/**
 * A page that holds the words of a query.
 *
 * @since 0.0.4
 */
export interface FoundPage {
  readonly page: IndexedPage;
  /** How much of the page is about the words, on one scale for every index. */
  readonly relevance: number;
  /** The language it is written in. */
  readonly written: SiteLanguage;
}

/** What an index is asked for. */
interface IndexQuestion {
  readonly address: IndexAddress;
  readonly words: string;
}

/**
 * Options for {@link searchSite}.
 *
 * @since 0.0.4
 */
export interface SiteSearch {
  readonly indexes: SiteIndexes;
  /** Whether a reader looks for the pages of this site, so that to find none has to be certain. */
  readonly isSought: boolean;
  /** How many pages are read of each index, best first. */
  readonly length: number;
  /** One for each language, that of the reader first. */
  readonly questions: ReadonlyArray<IndexQuestion>;
  /** The reader's language. */
  readonly reader: SiteLanguage;
  /** Fulfilled once the typing rests. */
  readonly rest: Promise<unknown>;
  /** Aborted once a newer query takes the place of this one. */
  readonly signal: AbortSignal;
}

/** The words of a page that a query matched, as the page writes them. */
function matchedWords({ content, locations }: IndexedPage): ReadonlyArray<string> {
  const words = content.split(/\s+/);

  return locations.map((location) => words[location] ?? "");
}

/**
 * How much the words of a query weigh in Pagefind's score of a page, where `found` of the `pages` of an index hold them.
 *
 * @remarks
 * It is the weight of BM25: the fewer the pages, the more. So the site that is about a word scores the lowest for it,
 * and scores of two indexes compare only without it.
 */
function wordWeight(found: number, pages: number): number {
  return Math.log(1 + (pages - found + 0.5) / (found + 0.5));
}

/** The words of a query that an index has in any form: for a word in quotes, Pagefind finds those pages and no others. */
async function knownWords(index: SiteIndex, words: string): Promise<ReadonlySet<string>> {
  const known = await Promise.all(
    words.split(/\s+/).map(async (word) => {
      const pages = await index.search(`"${word.replaceAll('"', "")}"`);

      return pages.length > 0 ? [word] : [];
    }),
  );

  return new Set(known.flat());
}

/**
 * The best pages of an index that hold the words, or none once a newer query has taken the place of this one.
 *
 * @remarks
 * Pagefind keeps each page it has read and marks in it the words of the query that asked for it last. So a query that
 * no longer stands reads none, or the newer one could be given its marks.
 */
async function bestPages(
  index: SiteIndex,
  { address: { language: written }, words }: IndexQuestion,
  { length, reader, rest, signal }: SiteSearch,
): Promise<ReadonlyArray<FoundPage>> {
  if (signal.aborted) {
    return [];
  }

  // The files of the words load while the typing rests, and only then the pages.
  const matches = await index.search(words);
  const known = await knownWords(index, words);

  await rest;

  if (signal.aborted) {
    return [];
  }

  const weight = wordWeight(matches.length, index.pages);
  const pages = await Promise.all(
    matches
      .slice(0, length)
      .map(async ({ data, score }) => ({ page: await data(), relevance: score / weight, written })),
  );

  return pages.filter(({ page }) => holdsWords(matchedWords(page), words, { known, reader, written }));
}

async function askSite(search: SiteSearch): Promise<ReadonlyArray<FoundPage>> {
  const { indexes, isSought, questions, rest, signal } = search;
  const opened = await Promise.all(
    questions.map(async (question) => ({ index: await indexes.open(question.address), question })),
  );
  const read = async (): Promise<ReadonlyArray<FoundPage>> =>
    (await Promise.all(opened.map(({ index, question }) => bestPages(index, question, search)))).flat();
  const areServed = async (): Promise<boolean> =>
    (await Promise.all(opened.map(({ index }) => index.isServed()))).every(Boolean);
  // Asked beside the pages, so that to find none takes no longer.
  const check = rest.then(() => !isSought || signal.aborted || areServed()).catch(() => false);
  const found = await read();

  if (found.length > 0 || !isSought || signal.aborted) {
    return found;
  }

  // To an index, words whose file did not load are words that no page has.
  if (!(await check)) {
    throw new Error("A later deploy may have taken the place of an index");
  }

  return read();
}

/**
 * Searches one site. It asks twice, the second time with its indexes loaded anew, and gives `undefined` where the site
 * fails both times or does not answer in time.
 *
 * @since 0.0.4
 */
export async function searchSite(search: SiteSearch): Promise<ReadonlyArray<FoundPage> | undefined> {
  const { indexes, questions, signal } = search;
  // A query that no longer stands lets go of nothing: the newer one may have loaded the index anew.
  const close = (): void => {
    for (const { address } of signal.aborted ? [] : questions) {
      indexes.close(address);
    }
  };
  const answer = askSite(search).catch(() => {
    close();

    return askSite(search);
  });
  const found = await Promise.race([answer.catch(() => undefined), pause(ANSWER_LIMIT_MS).then(() => undefined)]);

  if (found === undefined) {
    close();
  }

  return found;
}
