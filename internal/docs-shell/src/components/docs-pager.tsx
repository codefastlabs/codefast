import type { ManifestPage } from "@internal/docs-content/manifest";
import { Link } from "@tanstack/react-router";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import type { JSX } from "react";
import { manifest } from "virtual:docs-content/pages";

/**
 * Previous and next pages in nav order.
 */
export function DocsPager({ page }: { readonly page: ManifestPage }): JSX.Element | null {
  const index = manifest.pages.findIndex((candidate) => candidate.url === page.url);
  const previous = index > 0 ? manifest.pages[index - 1] : undefined;
  const next = index >= 0 ? manifest.pages[index + 1] : undefined;

  if (!previous && !next) {
    return null;
  }

  return (
    <nav aria-label="Previous and next pages" className="mt-12 grid gap-3 border-t border-border pt-6 sm:grid-cols-2">
      {previous ? (
        <Link className="flex flex-col gap-1 rounded-lg border border-border p-4 hover:bg-muted" to={previous.url}>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <ArrowLeftIcon aria-hidden className="size-3.5" />
            Previous
          </span>
          <span className="font-medium">{previous.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link
          className="flex flex-col items-end gap-1 rounded-lg border border-border p-4 text-end hover:bg-muted"
          to={next.url}
        >
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            Next
            <ArrowRightIcon aria-hidden className="size-3.5" />
          </span>
          <span className="font-medium">{next.title}</span>
        </Link>
      ) : null}
    </nav>
  );
}
