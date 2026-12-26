import type { JSX } from "react";
import { apiIndex } from "virtual:docs-api/index";

import { API_PATH, apiCategoryId } from "#api-loader";
import { CAPTION_CODE_CLASS, INLINE_CODE_CLASS } from "#components/code/code-styles";
import { DocsFrame } from "#components/docs-frame";
import { FilteredIndex } from "#components/filtered-index";
import { githubEditUrl } from "#github";
import { useSite } from "#site-context";

/**
 * The API overview: every API page by category, each with the exports it leads with, and a filter; its outline is
 * the categories, and "Edit on GitHub" opens `docs/api.json`, the file the rows come from.
 *
 * @since 0.0.1
 */
export function ApiIndexPage(): JSX.Element | null {
  const { config } = useSite();

  if (apiIndex === null) {
    return null;
  }

  const groups = apiIndex.categories.map((category) => ({
    id: apiCategoryId(category.title),
    items: category.pages.map((page) => ({
      chips: page.leading,
      summary: page.description,
      summaryText: `${page.description} ${page.exports.join(" ")}`,
      title: page.title,
      url: `${API_PATH}/${page.slug}`,
    })),
    title: category.title,
  }));

  const example = apiIndex.categories[0]?.pages[0]?.leading[0];

  return (
    <DocsFrame
      crumbs={{ section: [], title: "API" }}
      editUrl={githubEditUrl(`${config.contentPath}/api.json`)}
      section="API"
      toc={groups.map((group) => ({ depth: 2 as const, id: group.id, title: group.title }))}
    >
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">API</h1>
        <p className="text-lg text-pretty text-muted-foreground">
          Everything <code className={INLINE_CODE_CLASS}>{apiIndex.packageName}</code> exports, one page per area.
          Signatures, summaries and remarks come from the published declarations.
        </p>
      </header>
      <FilteredIndex
        caption={
          <>
            Generated from <code className={CAPTION_CODE_CLASS}>dist/*.d.ts</code> at build · {apiIndex.packageName}{" "}
            {apiIndex.version}
          </>
        }
        emptyNoun="API page"
        groups={groups}
        label="Filter the API"
        noun={["page", "pages"]}
        placeholder={example === undefined ? "Page or export" : `Page or export, like ${example}`}
      />
    </DocsFrame>
  );
}
