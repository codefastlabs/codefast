import { renderHook } from "@testing-library/react";

import { ELLIPSIS, usePagination } from "#hooks/use-pagination";

const MOST_PAGES = 60;

function pagesBetween(first: number, last: number): Array<number> {
  return Array.from({ length: Math.max(last - first + 1, 0) }, (_, index) => first + index);
}

/** Names what is wrong with one list, or returns nothing for a list that is right. */
function faultOf(
  list: ReadonlyArray<number | string>,
  { page, pages, siblings }: { page: number; pages: number; siblings: number },
): string | undefined {
  const hidden = new Map(
    list.flatMap((entry, index) =>
      entry === ELLIPSIS ? [[index, pagesBetween(Number(list[index - 1]) + 1, Number(list[index + 1]) - 1)]] : [],
    ),
  );
  const writtenOut = list.flatMap((entry, index) => hidden.get(index) ?? entry);

  if (writtenOut.join(" ") !== pagesBetween(1, pages).join(" ")) {
    return "does not count from the first page to the last";
  }

  if ([...hidden.values()].some((group) => group.length < 2)) {
    return "has dots where a page fits";
  }

  const wanted = pagesBetween(Math.max(page - siblings, 1), Math.min(page + siblings, pages));

  return wanted.every((number) => list.includes(number)) ? undefined : "lacks the current page or a sibling";
}

describe("usePagination", () => {
  test.each([0, 1, 2, 3, 4, 5, 6])("every list is whole with %i siblings on each side", (siblings) => {
    const { rerender, result } = renderHook(usePagination, {
      initialProps: { currentPage: 1, resultsPerPage: 1, siblingPagesCount: siblings, totalResults: 1 },
    });
    const faults: Array<string> = [];

    for (const pages of pagesBetween(1, MOST_PAGES)) {
      const lengths = new Set<number>();

      for (const currentPage of [Number.NaN, ...pagesBetween(-1, pages + 2)]) {
        rerender({ currentPage, resultsPerPage: 1, siblingPagesCount: siblings, totalResults: pages });
        lengths.add(result.current.length);

        // A page outside the list, or none at all, counts as the nearest one in it.
        const page = Math.min(Math.max(currentPage || 1, 1), pages);
        const fault = faultOf(result.current, { page, pages, siblings });

        if (fault !== undefined) {
          faults.push(`page ${currentPage} of ${pages} ${fault}: ${result.current.join(" ") || "empty"}`);
        }
      }

      if (lengths.size > 1) {
        faults.push(`${pages} pages make lists of ${[...lengths].join(" and ")} entries`);
      }
    }

    expect(faults).toStrictEqual([]);
  });

  test.each([
    { given: -2, meant: 0 },
    { given: 1.5, meant: 1 },
  ])("takes $given siblings for $meant", ({ given, meant }) => {
    const { rerender, result } = renderHook(usePagination, {
      initialProps: { currentPage: 9, resultsPerPage: 10, siblingPagesCount: meant, totalResults: 200 },
    });
    const list = result.current;

    rerender({ currentPage: 9, resultsPerPage: 10, siblingPagesCount: given, totalResults: 200 });

    expect(result.current).toStrictEqual(list);
  });

  test("returns an empty array when totalResults is 0", () => {
    const { result } = renderHook(() =>
      usePagination({
        currentPage: 1,
        resultsPerPage: 10,
        totalResults: 0,
      }),
    );

    expect(result.current).toStrictEqual([]);
  });

  test("returns every page when they all fit", () => {
    const { result } = renderHook(() =>
      usePagination({
        currentPage: 1,
        resultsPerPage: 10,
        siblingPagesCount: 1,
        totalResults: 30,
      }),
    );

    expect(result.current).toStrictEqual([1, 2, 3]);
  });

  test("returns correct pagination structure when right ellipsis is necessary", () => {
    const { result } = renderHook(() =>
      usePagination({
        currentPage: 1,
        resultsPerPage: 10,
        siblingPagesCount: 1,
        totalResults: 100,
      }),
    );

    expect(result.current).toStrictEqual([1, 2, 3, 4, 5, ELLIPSIS, 10]);
  });

  test("returns correct pagination structure when left ellipsis is necessary", () => {
    const { result } = renderHook(() =>
      usePagination({
        currentPage: 10,
        resultsPerPage: 10,
        siblingPagesCount: 1,
        totalResults: 100,
      }),
    );

    expect(result.current).toStrictEqual([1, ELLIPSIS, 6, 7, 8, 9, 10]);
  });

  test("returns correct pagination structure when both ellipses are necessary", () => {
    const { result } = renderHook(() =>
      usePagination({
        currentPage: 5,
        resultsPerPage: 10,
        siblingPagesCount: 1,
        totalResults: 100,
      }),
    );

    expect(result.current).toStrictEqual([1, ELLIPSIS, 4, 5, 6, ELLIPSIS, 10]);
  });
});
