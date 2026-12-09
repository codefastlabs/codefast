import type { ManifestPage } from "@internal/docs-content/manifest";
import { Link } from "@tanstack/react-router";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type { JSX } from "react";
import { manifest } from "virtual:docs-content/pages";

const CARD_CLASS =
  "flex min-w-0 flex-col gap-1 rounded-xl p-4 ring-1 ring-foreground/10 hover:bg-muted/50 hover:ring-foreground/20";

/**
 * Previous and next pages in nav order, as two cards side by side; a first page keeps Next in the second column.
 */
export function DocsPager({ page }: { readonly page: ManifestPage }): JSX.Element | null {
  const index = manifest.pages.findIndex((candidate) => candidate.url === page.url);
  const previous = index > 0 ? manifest.pages[index - 1] : undefined;
  const next = index >= 0 ? manifest.pages[index + 1] : undefined;

  if (!previous && !next) {
    return null;
  }

  return (
    <nav aria-label="Previous and next pages" className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-6">
      {previous ? (
        <Link className={CARD_CLASS} rel="prev" to={previous.url}>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <ChevronLeftIcon aria-hidden className="size-3 rtl:rotate-180" />
            Previous
          </span>
          <span className="text-sm font-medium">{previous.title}</span>
        </Link>
      ) : null}
      {next ? (
        <Link className={`${CARD_CLASS} col-start-2 items-end text-end`} rel="next" to={next.url}>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            Next
            <ChevronRightIcon aria-hidden className="size-3 rtl:rotate-180" />
          </span>
          <span className="text-sm font-medium">{next.title}</span>
        </Link>
      ) : null}
    </nav>
  );
}
