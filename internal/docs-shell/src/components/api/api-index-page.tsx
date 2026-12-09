import type { JSX } from "react";
import { apiIndex } from "virtual:docs-api/index";

import { API_PATH } from "#api-loader";
import { DocsBreadcrumb } from "#components/docs-breadcrumb";
import { FilteredIndex } from "#components/filtered-index";
import { useSite } from "#site-context";

/**
 * How many of a page's exports its overview row shows; the filter still reads them all.
 */
const CHIPS_PER_ROW = 4;

/**
 * The API overview: every API page by category, each with the exports it leads with, and a filter.
 */
export function ApiIndexPage(): JSX.Element | null {
  const { config } = useSite();

  if (apiIndex === null) {
    return null;
  }

  const groups = apiIndex.categories.map((category) => ({
    id: category.title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-"),
    items: category.pages.map((page) => ({
      chips: page.exports.slice(0, CHIPS_PER_ROW),
      summary: page.description,
      summaryText: `${page.description} ${page.exports.join(" ")}`,
      title: page.title,
      url: `${API_PATH}/${page.slug}`,
    })),
    title: category.title,
  }));

  return (
    <article
      className="flex min-w-0 flex-1 justify-center px-4 pt-6 pb-12 md:px-12 md:pt-8 md:pb-18"
      data-page-slug="api"
      data-pagefind-body=""
      data-pagefind-meta={`site:${config.id}, section:API`}
    >
      <div className="flex w-full max-w-[720px] min-w-0 flex-col gap-5">
        <div className="max-md:hidden" data-pagefind-ignore="">
          <DocsBreadcrumb page={{ section: [], title: "API" }} />
        </div>
        <header className="flex flex-col gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-balance">API</h1>
          <p className="text-lg text-pretty text-muted-foreground">
            Everything{" "}
            <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.875em]">{apiIndex.packageName}</code>{" "}
            exports, one page per area. Signatures, summaries and remarks come from the published declarations.
          </p>
        </header>
        <FilteredIndex
          caption={
            <>
              Generated from <code className="font-mono">dist/*.d.ts</code> at build · {apiIndex.packageName}{" "}
              {apiIndex.version}
            </>
          }
          groups={groups}
          label="Filter the API"
          noun={["page", "pages"]}
          placeholder="Page or export, like validate"
        />
      </div>
    </article>
  );
}
