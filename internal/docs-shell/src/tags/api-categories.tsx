import { Link } from "@tanstack/react-router";
import type { JSX } from "react";
import { apiIndex } from "virtual:docs-api/index";

import { API_PATH, BUILDING_BLOCKS_CATEGORY, apiCategoryId } from "#api-loader";
import { CAPTION_CODE_CLASS } from "#code-styles";
import { listOf } from "#package-facts";
import { useSite } from "#site-context";

/**
 * How many page titles a category card names before it stops.
 */
const NAMED_PAGES = 4;

/**
 * A card per category of the API outline, with how many pages it holds and the first few by name, each opening its
 * group on the API overview; nothing on a site without an API tab.
 *
 * @remarks
 * Categories, counts and names come from `docs/api.json`, so the cards cannot drift from the reference they open. The
 * building-blocks category is left out: the home page's own section links it.
 */
export function ApiCategories(): JSX.Element | null {
  const { config } = useSite();
  // The tab's own `url`, not `API_PATH`: a link typed as `/api` fails `tsc` in a site, like the hub, with no API route.
  const apiTab = config.tabs.find((tab) => tab.url === API_PATH);

  if (apiIndex === null || apiTab === undefined) {
    return null;
  }

  const categories = apiIndex.categories.filter((category) => category.title !== BUILDING_BLOCKS_CATEGORY);
  const pageCount = categories.reduce((total, category) => total + category.pages.length, 0);

  return (
    <div className="flex flex-col gap-4">
      <ul className="not-prose grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-4">
        {categories.map((category) => (
          <li className="flex" key={category.title}>
            <Link
              className="flex w-full flex-col gap-1 rounded-xl bg-card p-4 text-card-foreground shadow-xs ring-1 ring-foreground/10 hover:shadow-md hover:ring-foreground/20 focus-visible:outline-2 focus-visible:outline-ring"
              hash={apiCategoryId(category.title)}
              to={apiTab.url}
            >
              <span className="flex justify-between gap-2">
                <span className="text-sm font-medium">{category.title}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{category.pages.length}</span>
              </span>
              <span className="text-sm text-muted-foreground">
                {listOf(category.pages.slice(0, NAMED_PAGES).map((page) => page.title))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-xs font-medium text-muted-foreground">
        From <code className={CAPTION_CODE_CLASS}>docs/api.json</code>: {pageCount} pages in {categories.length}{" "}
        categories
      </p>
    </div>
  );
}
