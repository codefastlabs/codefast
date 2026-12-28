import { pause } from "#lib/pause";
import type { IndexAddress, SiteIndex, SiteIndexes } from "#search/site-index";
import type { SiteSearch } from "#search/site-search";
import { searchSite } from "#search/site-search";

type IndexMatches = Awaited<ReturnType<SiteIndex["search"]>>;

const ADDRESS: IndexAddress = { currentSite: "ui", language: "en", site: "di" };

/** Pages that hold the word every test asks for, unless a page says which words it has instead. */
function matches(...pages: ReadonlyArray<string | readonly [title: string, word: string]>): IndexMatches {
  return pages.map((page) => {
    const [title, word] = typeof page === "string" ? [page, "scope"] : page;

    return {
      data: async () => ({ content: `A page about ${word}`, locations: [3], meta: { title }, url: `/${title}/` }),
      score: 1,
    };
  });
}

/** An index that answers a word in quotes as one it does not have. */
function indexOf(search: (query: string) => IndexMatches, changes: Partial<SiteIndex> = {}): SiteIndex {
  return {
    isServed: async () => true,
    pages: 10,
    search: async (query) => (query.startsWith('"') ? [] : search(query)),
    ...changes,
  };
}

/** Indexes that open as `open` says, time after time: the last one again once there are no more. */
function indexesThat(...open: ReadonlyArray<() => Promise<SiteIndex>>) {
  const opened = vi.fn(async (_address: IndexAddress) => {
    const at = Math.min(opened.mock.calls.length, open.length) - 1;

    return (open[at] ?? open[0])!();
  });

  return { close: vi.fn(), open: opened } satisfies SiteIndexes;
}

/** What a test says of a search, which is for `scope` without any words. */
interface SearchOptions extends Partial<SiteSearch> {
  readonly words?: string;
}

/** Searches a site, and gives the titles found. */
async function titlesFrom(
  indexes: SiteIndexes,
  { words = "scope", ...search }: SearchOptions = {},
): Promise<ReadonlyArray<string | undefined> | undefined> {
  const found = searchSite({
    indexes,
    isSought: false,
    length: 5,
    questions: [{ address: ADDRESS, words }],
    reader: "en",
    rest: Promise.resolve(),
    signal: new AbortController().signal,
    ...search,
  });

  await vi.runAllTimersAsync();

  return (await found)?.map(({ page }) => page.meta["title"]);
}

const fail = (): Promise<never> => Promise.reject(new Error("offline"));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("searchSite", () => {
  it("reads the best pages of an index and keeps those that hold the word", async () => {
    const indexes = indexesThat(async () => indexOf(() => matches("one", ["two", "s"], "three", "four")));

    expect(await titlesFrom(indexes, { length: 3 })).toEqual(["one", "three"]);
  });

  it("asks an index which words it has in any form, by each of them in quotes", async () => {
    const search = vi.fn(async (query: string) => (query === '"scoping"' ? [] : matches(["one", "scoped"])));

    expect(
      await titlesFrom(
        indexesThat(async () => indexOf(() => [], { search })),
        { words: "scoping" },
      ),
    ).toEqual([]);

    search.mockImplementation(async () => matches(["one", "scoped"]));
    expect(
      await titlesFrom(
        indexesThat(async () => indexOf(() => [], { search })),
        { words: "scoping" },
      ),
    ).toEqual(["one"]);
  });

  it("reads no page for a query that a newer one replaced while the typing rested", async () => {
    const controller = new AbortController();
    const data = vi.fn();
    const isServed = vi.fn(async () => true);
    const indexes = indexesThat(async () => indexOf(() => [{ data, score: 1 }], { isServed }));
    const rest = pause(300).then(() => {
      controller.abort();
    });

    expect(await titlesFrom(indexes, { isSought: true, rest, signal: controller.signal })).toEqual([]);
    expect(data).not.toHaveBeenCalled();
    expect(isServed).not.toHaveBeenCalled();
  });

  it("asks nothing of an index that opens once a newer query took the place of this one", async () => {
    const controller = new AbortController();
    const search = vi.fn(() => matches("one"));
    const indexes = indexesThat(async () => {
      controller.abort();

      return indexOf(search);
    });

    expect(await titlesFrom(indexes, { signal: controller.signal })).toEqual([]);
    expect(search).not.toHaveBeenCalled();
  });

  it("loads an index that failed anew, and asks it once more", async () => {
    const indexes = indexesThat(fail, async () => indexOf(() => matches("one")));

    expect(await titlesFrom(indexes)).toEqual(["one"]);
    expect(indexes.close.mock.calls).toEqual([[ADDRESS]]);
  });

  it("does so too where the index opens but cannot search, or a page does not load", async () => {
    const broken = indexOf(() => [], { search: fail });
    const pageless = indexOf(() => [{ data: fail, score: 1 }]);

    for (const index of [broken, pageless]) {
      expect(
        await titlesFrom(
          indexesThat(
            async () => index,
            async () => indexOf(() => matches("one")),
          ),
        ),
      ).toEqual(["one"]);
    }
  });

  it("gives up on an index that fails twice, and lets go of it for the next search", async () => {
    const indexes = indexesThat(fail);

    expect(await titlesFrom(indexes)).toBeUndefined();
    expect(indexes.open).toHaveBeenCalledTimes(2);
    expect(indexes.close).toHaveBeenCalledTimes(2);
  });

  it("gives up on a silent site after ten seconds, and lets go of its index too", async () => {
    const indexes = indexesThat(() => new Promise(() => undefined));
    const began = Date.now();

    expect(await titlesFrom(indexes)).toBeUndefined();
    expect(Date.now() - began).toBe(10_000);
    expect(indexes.close).toHaveBeenCalledOnce();
  });

  it("lets go of no index for a query that a newer one replaced, since that one may have loaded it anew", async () => {
    const signal = AbortSignal.abort();

    for (const indexes of [indexesThat(fail), indexesThat(() => new Promise(() => undefined))]) {
      await titlesFrom(indexes, { signal });
      expect(indexes.close).not.toHaveBeenCalled();
    }
  });

  it("asks a site that is sought once more where it finds nothing, as when a file of words did not load", async () => {
    const search = vi.fn(() => matches("one")).mockReturnValueOnce([]);
    const indexes = indexesThat(async () => indexOf(search));

    expect(await titlesFrom(indexes, { isSought: true })).toEqual(["one"]);
    expect(indexes.open).toHaveBeenCalledOnce();
  });

  it("loads the index of a later deploy where a site that is sought finds nothing in the one it may have replaced", async () => {
    for (const isServed of [async () => false, fail]) {
      const indexes = indexesThat(
        async () => indexOf(() => [], { isServed }),
        async () => indexOf(() => matches("one")),
      );

      expect(await titlesFrom(indexes, { isSought: true })).toEqual(["one"]);
      expect(indexes.close).toHaveBeenCalledOnce();
    }
  });

  it("asks whether an index was replaced while its pages load, so that to find none takes no longer", async () => {
    const { promise: isAsked, resolve: ask } = Promise.withResolvers<void>();
    const [page] = matches(["one", "s"]);
    const data = vi.fn(async () => {
      await isAsked;

      return page!.data();
    });
    const isServed = async () => {
      ask();

      return true;
    };

    expect(
      await titlesFrom(
        indexesThat(async () => indexOf(() => [{ data, score: 1 }], { isServed })),
        { isSought: true },
      ),
    ).toEqual([]);
  });

  it("takes the word of any other site that it has nothing", async () => {
    const isServed = vi.fn(async () => false);
    const search = vi.fn(() => []);

    expect(await titlesFrom(indexesThat(async () => indexOf(search, { isServed })))).toEqual([]);
    expect(search).toHaveBeenCalledOnce();
    expect(isServed).not.toHaveBeenCalled();
  });
});
