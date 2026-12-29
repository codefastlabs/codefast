import type { TagProps } from "@internal/docs-content/vocabulary";
import type { JSX } from "react";
import { apiIndex } from "virtual:docs-api/index";

import { API_PATH, apiCategoryId } from "#data/api-loader";
import { categoryId, COMPONENTS_PATH, componentCategories, componentCount } from "#data/component-catalog";
import { useEnglishLang, useMessages } from "#messages/context";
import { ArrowLink } from "#parts/arrow-link";
import { CAPTION_CODE_CLASS } from "#parts/code/code-styles";
import { SiteLink } from "#parts/site-link";
import { listOf } from "#site/package-facts";
import { useSite } from "#site/site-context";
import type { SectionParts } from "#tags/section";

/**
 * Props for {@link ApiCategories}.
 *
 * @since 0.0.1
 */
export type ApiCategoriesProps = TagProps<"ApiCategories">;

/**
 * How many page titles a category card names when the page picks none.
 */
const NAMED_PAGES = 4;

/**
 * The examples a page picks for each category card, written `Form: Button, Input; Display: Badge`, each checked against
 * the category's pages.
 *
 * @throws Error naming a category the outline lacks, or a page its category does not hold.
 *
 * @since 0.0.1
 */
export function pickExamples(
  list: string,
  categories: ReadonlyArray<{ readonly pages: ReadonlyArray<{ readonly title: string }>; readonly title: string }>,
): Map<string, Array<string>> {
  const picks = new Map<string, Array<string>>();

  for (const entry of list.split(";")) {
    const [title = "", names = ""] = entry.split(":").map((part) => part.trim());

    if (title === "") {
      continue;
    }

    const category = categories.find((candidate) => candidate.title === title);

    if (category === undefined) {
      throw new Error(`ApiCategories examples: no category "${title}"`);
    }

    const examples = names
      .split(",")
      .map((name) => name.trim())
      .filter((name) => name !== "");
    const unknown = examples.find((name) => !category.pages.some((page) => page.title === name));

    if (unknown !== undefined) {
      throw new Error(`ApiCategories examples: "${title}" holds no page "${unknown}"`);
    }

    picks.set(title, examples);
  }

  return picks;
}

/**
 * Where a category card and the section's link lead: the component gallery on a site with a Components tab, else the
 * API overview; `undefined` on a site with neither.
 */
function useCatalogTab(): { readonly gallery: boolean; readonly url: string } | undefined {
  const { config } = useSite();
  const components = config.tabs.find((tab) => tab.url === COMPONENTS_PATH);
  // The tab's own `url`, not `API_PATH`: a link typed as `/api` fails `tsc` in a site, like the hub, with no API route.
  const api = config.tabs.find((tab) => tab.url === API_PATH);

  if (components !== undefined) {
    return { gallery: true, url: components.url };
  }

  return api === undefined ? undefined : { gallery: false, url: api.url };
}

/**
 * A card per component category of the API outline, with how many components it holds and the ones the page picks (the
 * first few without a pick), each opening the category in the gallery; nothing on a site without an API tab.
 *
 * @remarks
 * Categories, counts and names come from `docs/api.json`, so the cards cannot drift from the reference. The
 * building-blocks category is left out: the home page's own section links it.
 */
function ApiCategoriesBody({ examples }: ApiCategoriesProps): JSX.Element | null {
  const { config } = useSite();
  const messages = useMessages();
  const englishLang = useEnglishLang();
  const target = useCatalogTab();

  if (apiIndex === null || target === undefined) {
    return null;
  }

  const categories = componentCategories(apiIndex.categories);
  const picks = examples === undefined ? new Map<string, Array<string>>() : pickExamples(examples, categories);

  return (
    <div className="flex flex-col gap-4">
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-4" role="list">
        {categories.map((category) => {
          const named = picks.get(category.title) ?? category.pages.slice(0, NAMED_PAGES).map((page) => page.title);

          return (
            <li className="flex" key={category.title}>
              <SiteLink
                className="flex w-full flex-col gap-1 rounded-xl bg-card p-4 text-card-foreground shadow-xs ring-1 ring-foreground/10 hover:shadow-md hover:ring-foreground/20 focus-visible:outline-2 focus-visible:outline-ring"
                {...(target.gallery
                  ? { to: `${target.url}/${categoryId(category.title)}` }
                  : { hash: apiCategoryId(category.title), to: target.url })}
              >
                <span className="flex justify-between gap-2">
                  <span className="text-sm font-medium" lang={englishLang}>
                    {category.title}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">{category.pages.length}</span>
                </span>
                <span className="text-sm text-muted-foreground">
                  {picks.has(category.title) ? named.join(", ") : listOf(named, messages)}
                </span>
              </SiteLink>
            </li>
          );
        })}
      </ul>
      <p className="text-xs font-medium text-muted-foreground">
        {messages.gallery.source(
          <code className={CAPTION_CODE_CLASS}>{config.contentPath}</code>,
          componentCount(apiIndex.categories),
        )}
      </p>
    </div>
  );
}

/**
 * The section header's link to every component: the gallery's first page, or the API overview without one.
 */
function AllComponentsLink(): JSX.Element | null {
  const { gallery } = useMessages();
  const target = useCatalogTab();

  if (apiIndex === null || target === undefined) {
    return null;
  }

  return (
    <ArrowLink className="text-sm" to={target.url}>
      {gallery.every(componentCount(apiIndex.categories))}
    </ArrowLink>
  );
}

/**
 * The component categories as cards, with a link to every component in the section's header.
 *
 * @since 0.0.1
 */
export const ApiCategories: ((props: ApiCategoriesProps) => JSX.Element | null) & SectionParts = Object.assign(
  ApiCategoriesBody,
  { headerEnd: AllComponentsLink },
);
