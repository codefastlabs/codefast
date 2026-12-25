import { Button } from "@codefast/ui/button";
import { Kbd } from "@codefast/ui/kbd";
import type { JSX } from "react";

import { setCommandPaletteOpen } from "#command-palette-store";
import { ExternalLinkLabel } from "#components/external-link-label";
import { PageMain } from "#components/page-main";
import { useSearchShortcut } from "#components/search-trigger";
import { SiteLink } from "#components/site-link";
import { PACKAGE_ENTRIES, searchLabel, siteEntry, siteHref } from "#site-config";
import { useSite } from "#site-context";

/**
 * The 404, centred: what happened, the way back to this site's start, its search, and every other package as a chip.
 *
 * @remarks
 * It draws no footer: its `data-not-found` marker hides the shared one, which the document renders around every page.
 *
 * @since 0.0.1
 */
export function NotFoundPage(): JSX.Element {
  const { config } = useSite();
  const shortcut = useSearchShortcut();
  const isHub = config.id === "hub";
  const site = siteEntry(config.id);
  const search = searchLabel(config.id);

  return (
    <PageMain>
      <div
        className="mx-auto flex w-full max-w-[560px] flex-col items-center gap-4 px-4 pt-16 pb-12 text-center md:px-6 md:pt-28"
        data-not-found=""
      >
        <p className="font-mono text-xs font-medium text-muted-foreground">404</p>
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">No page at this address</h1>
        <p className="text-lg text-muted-foreground">
          {isHub
            ? `${site.name} has no page here. Search every package, or start from the home page.`
            : `The ${site.name} docs have no page here. Search them, or start from the overview.`}
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button asChild className="hit-area">
            <SiteLink to="/">{isHub ? "Go to the home page" : "Go to the overview"}</SiteLink>
          </Button>
          <Button
            aria-keyshortcuts={shortcut.keys}
            className="hit-area"
            variant="outline"
            onClick={() => {
              setCommandPaletteOpen(true);
            }}
          >
            {search}
            <Kbd aria-hidden className="max-md:hidden">
              {shortcut.label}
            </Kbd>
          </Button>
        </div>
        {/* The width at which the package links break into two rows on every site, never leaving one alone. */}
        <nav aria-labelledby="not-found-packages" className="mt-10 flex max-w-72 flex-col items-center gap-3">
          <h2 className="text-xs font-medium text-muted-foreground" id="not-found-packages">
            {isHub ? "Or open a package" : "Looking for another package?"}
          </h2>
          <ul className="flex flex-wrap justify-center gap-1.5">
            {PACKAGE_ENTRIES.filter((entry) => entry.id !== config.id).map((entry) => (
              <li key={entry.id}>
                <Button asChild className="hit-area rounded-full [--hit-area-reach:3px]" size="sm" variant="outline">
                  <a href={siteHref(entry.id)}>
                    {entry.name}
                    {entry.live ? null : <ExternalLinkLabel />}
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </PageMain>
  );
}
