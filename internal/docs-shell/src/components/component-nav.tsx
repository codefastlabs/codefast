import { cn } from "@codefast/ui/lib/utils";
import type { JSX } from "react";

import { SIDEBAR_LINK_CLASS } from "#components/docs-nav";
import { SiteLink } from "#components/site-link";
import type { GalleryCategory } from "#gallery-loader";
import { useEnglishLang, useMessages } from "#messages/context";

/**
 * A component page's navigation: the gallery's categories with their counts, the page's own one open into its
 * components in the order the pager walks them.
 *
 * @remarks
 * The page takes the fill and its category stands out by weight alone, since two fills would name two current entries.
 *
 * @since 0.0.1
 */
export function ComponentNav({
  categories,
  current,
}: {
  readonly categories: ReadonlyArray<GalleryCategory>;
  /** The category the page is in, one of `categories`. */
  readonly current: GalleryCategory | undefined;
}): JSX.Element {
  const { all, tabs } = useMessages();
  const lang = useEnglishLang();

  return (
    <nav aria-label={tabs.components}>
      <ul className="flex flex-col gap-0.5">
        {categories.map((category) => (
          <li key={category.url}>
            <SiteLink
              aria-current={category === current ? "true" : undefined}
              className={cn(SIDEBAR_LINK_CLASS, "aria-[current=true]:font-medium")}
              to={category.url}
            >
              <span className="flex-1" lang={category.name === undefined ? undefined : lang}>
                {category.name ?? all}
              </span>
              <span className="text-xs font-normal text-muted-foreground tabular-nums">{category.count}</span>
            </SiteLink>
            {category === current ? (
              <ul
                aria-label={category.name}
                className="ms-[15px] mt-0.5 mb-1.5 flex flex-col gap-0.5 border-s border-sidebar-border ps-2.5"
                lang={lang}
              >
                {category.pages.map((page) => (
                  <li key={page.url}>
                    <SiteLink className={cn(SIDEBAR_LINK_CLASS, "min-h-7 py-1")} to={page.url}>
                      {page.title}
                    </SiteLink>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </nav>
  );
}
