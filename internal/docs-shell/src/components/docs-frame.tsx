import { cn } from "@codefast/ui/lib/utils";
import type { TocEntry } from "@internal/docs-content/manifest";
import type { JSX, ReactNode } from "react";

import type { DocsBreadcrumbProps } from "#components/docs-breadcrumb";
import { DocsBreadcrumb } from "#components/docs-breadcrumb";
import { TableOfContentsPopover, TableOfContentsRail } from "#components/table-of-contents";
import { useSite } from "#site-context";

/**
 * Props for {@link DocsFrame}.
 *
 * @since 0.0.1
 */
export interface DocsFrameProps {
  /** The article's body, under the breadcrumb. */
  readonly children: ReactNode;
  readonly crumbs: DocsBreadcrumbProps["page"];
  /** Where the breadcrumb's folders lead, in the order of `crumbs.section`. */
  readonly crumbUrls?: DocsBreadcrumbProps["folderUrls"];
  /** Where "Edit on GitHub" goes: the file the page is made from. */
  readonly editUrl: string;
  /** The search section the page is indexed under, when it has one. */
  readonly section?: string | undefined;
  readonly toc: ReadonlyArray<TocEntry>;
  /** Widens the article to 780px, for a page of component previews. */
  readonly wide?: boolean | undefined;
}

/**
 * The frame of every docs page: the phone bar, the article under its breadcrumb, 720px wide or 780px when `wide`, and the
 * TOC rail.
 *
 * @since 0.0.1
 */
export function DocsFrame({
  children,
  crumbs,
  crumbUrls,
  editUrl,
  section,
  toc,
  wide = false,
}: DocsFrameProps): JSX.Element {
  const { config } = useSite();

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {/* Below 1280px the outline folds into this bar; below 768px the breadcrumb moves into it too. */}
      <div
        className="flex min-h-11 items-center justify-between gap-2 border-b border-border ps-4 pe-2 md:justify-end xl:hidden"
        data-pagefind-ignore=""
      >
        <DocsBreadcrumb className="min-w-0 py-2 md:hidden" folderUrls={crumbUrls} page={crumbs} withoutRoot />
        <TableOfContentsPopover editUrl={editUrl} toc={toc} />
      </div>
      <div className="flex min-w-0 flex-1">
        <article
          className="flex min-w-0 flex-1 justify-center px-4 pt-6 pb-12 md:px-12 md:pt-8 md:pb-18"
          data-pagefind-body=""
          data-pagefind-meta={`site:${config.id}`}
        >
          {/* Pagefind reads one literal `key:value` per attribute; a second pair after a comma joins the first's value. */}
          {section === undefined ? null : <span data-pagefind-meta={`section:${section}`} hidden />}
          <div className={cn("flex w-full min-w-0 flex-col gap-5", wide ? "max-w-[780px]" : "max-w-[720px]")}>
            <div className="max-md:hidden" data-pagefind-ignore="">
              <DocsBreadcrumb folderUrls={crumbUrls} page={crumbs} />
            </div>
            {children}
          </div>
        </article>
        <TableOfContentsRail editUrl={editUrl} toc={toc} />
      </div>
    </div>
  );
}
