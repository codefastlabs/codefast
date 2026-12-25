import type { ManifestPage } from "@internal/docs-content/manifest";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type { JSX } from "react";
import { manifest } from "virtual:docs-content/pages";

import { SiteLink } from "#components/site-link";
import { pageLabel } from "#page-kind";

const CARD_CLASS =
  "flex min-w-0 flex-col gap-1 rounded-xl p-4 ring-1 ring-foreground/10 hover:bg-muted/50 hover:ring-foreground/20";

/**
 * A neighbour the pager links to.
 *
 * @since 0.0.1
 */
export interface PagerLink {
  readonly label: string;
  readonly url: string;
}

/**
 * Previous and next links as two cards side by side; a first page keeps Next in the second column.
 *
 * @since 0.0.1
 */
export function Pager({
  next,
  previous,
}: {
  readonly next?: PagerLink | undefined;
  readonly previous?: PagerLink | undefined;
}): JSX.Element | null {
  if (!previous && !next) {
    return null;
  }

  return (
    <nav aria-label="Pager" className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-6">
      {previous ? (
        <SiteLink className={CARD_CLASS} rel="prev" to={previous.url}>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <ChevronLeftIcon aria-hidden className="size-3 rtl:rotate-180" />
            Previous
          </span>
          <span className="text-sm font-medium">{previous.label}</span>
        </SiteLink>
      ) : null}
      {next ? (
        <SiteLink className={`${CARD_CLASS} col-start-2 items-end text-end`} rel="next" to={next.url}>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            Next
            <ChevronRightIcon aria-hidden className="size-3 rtl:rotate-180" />
          </span>
          <span className="text-sm font-medium">{next.label}</span>
        </SiteLink>
      ) : null}
    </nav>
  );
}

function linkTo(page: ManifestPage | undefined): PagerLink | undefined {
  return page === undefined ? undefined : { label: pageLabel(page), url: page.url };
}

/**
 * Previous and next pages in nav order.
 *
 * @since 0.0.1
 */
export function DocsPager({ page }: { readonly page: ManifestPage }): JSX.Element | null {
  const index = manifest.pages.findIndex((candidate) => candidate.url === page.url);

  return (
    <Pager
      next={index >= 0 ? linkTo(manifest.pages[index + 1]) : undefined}
      previous={index > 0 ? linkTo(manifest.pages[index - 1]) : undefined}
    />
  );
}
