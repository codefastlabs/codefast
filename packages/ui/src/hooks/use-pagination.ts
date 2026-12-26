import { useMemo } from "react";

/**
 * Options for {@link usePagination}.
 *
 * @since 0.3.16-canary.0
 */
export interface UsePaginationOptions {
  /**
   * Current page, counted from 1. A page outside the list counts as the nearest one in it.
   */
  currentPage: number;
  /**
   * Number of results displayed per page.
   */
  resultsPerPage: number;
  /**
   * Number of pages to show on each side of the current page.
   *
   * @defaultValue 1
   */
  siblingPagesCount?: number;
  /**
   * Total number of results across all pages.
   */
  totalResults: number;
}

/**
 * Ellipsis marker used to collapse ranges in pagination output.
 *
 * @since 0.3.16-canary.0
 */
export const ELLIPSIS = "•••";

/**
 * Generate a numeric range from start to end inclusive.
 *
 * @param start - Starting number (inclusive).
 * @param end - Ending number (inclusive).
 * @returns Array of numbers from start to end.
 */
const createRange = (start: number, end: number): Array<number> => {
  const length = end - start + 1;

  return Array.from({ length }, (_, index) => start + index);
};

/**
 * Lists the pages to link to, with {@link ELLIPSIS} where pages are left out.
 *
 * The first, the last and the current page are always in the list, and an ellipsis stands for two pages or more. The
 * list keeps its length from page to page, so the links after it stay where they are.
 *
 * @param options - Pagination options. See {@link UsePaginationOptions}.
 * @returns Page numbers and ellipses in order, or an empty array when there are no results.
 *
 * @example
 * ```tsx
 * // [1, "•••", 4, 5, 6, "•••", 20]
 * const pages = usePagination({ currentPage: 5, resultsPerPage: 10, totalResults: 200 });
 * ```
 *
 * @since 0.3.16-canary.0
 */
export function usePagination({
  currentPage,
  resultsPerPage,
  siblingPagesCount = 1,
  totalResults,
}: UsePaginationOptions): Array<number | string> {
  return useMemo<Array<number | string>>(() => {
    const totalPages = Math.ceil(totalResults / Math.floor(resultsPerPage));

    if (!(totalPages > 0)) {
      return [];
    }

    const siblings = Math.max(Math.trunc(siblingPagesCount) || 0, 0);
    const windowLength = 2 * siblings + 1;

    // Around the window go the first and last page, and beside each the page next to it or an ellipsis.
    if (totalPages <= windowLength + 4) {
      return createRange(1, totalPages);
    }

    const page = Math.min(Math.max(Math.trunc(currentPage) || 1, 1), totalPages);
    const start = Math.min(Math.max(page - siblings, 3), totalPages - 1 - windowLength);
    const end = start + windowLength - 1;

    return [
      1,
      start === 3 ? 2 : ELLIPSIS,
      ...createRange(start, end),
      end === totalPages - 2 ? totalPages - 1 : ELLIPSIS,
      totalPages,
    ];
  }, [totalResults, resultsPerPage, siblingPagesCount, currentPage]);
}
