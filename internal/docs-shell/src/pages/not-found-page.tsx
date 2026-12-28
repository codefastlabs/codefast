import { Button } from "@codefast/ui/button";
import { Kbd } from "@codefast/ui/kbd";
import type { JSX } from "react";

import { useMessages } from "#messages/context";
import { MessagePage, StartButton } from "#pages/message-page";
import { ExternalLinkLabel } from "#parts/external-link-label";
import { useSearchShortcut } from "#parts/search-trigger";
import { setCommandPaletteOpen } from "#search/command-palette-store";
import { PACKAGE_ENTRIES, searchLabel, siteEntry, siteHref } from "#site/site-config";
import { useSite } from "#site/site-context";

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
  const messages = useMessages();
  const { notFound } = messages;

  return (
    <MessagePage
      actions={
        <>
          <StartButton />
          <Button
            aria-keyshortcuts={shortcut.keys}
            className="hit-area"
            variant="outline"
            onClick={() => {
              setCommandPaletteOpen(true);
            }}
          >
            {searchLabel(config.id, messages)}
            <Kbd aria-hidden className="max-md:hidden">
              {shortcut.label}
            </Kbd>
          </Button>
        </>
      }
      lead={isHub ? notFound.onHub(site.name) : notFound.onSite(site.name)}
      mark={
        <p className="font-mono text-xs font-medium text-muted-foreground" data-not-found="">
          404
        </p>
      }
      title={notFound.title}
    >
      {/* The width at which the package links break into two rows on every site, never leaving one alone. */}
      <nav aria-labelledby="not-found-packages" className="mt-10 flex max-w-72 flex-col items-center gap-3">
        <h2 className="text-xs font-medium text-muted-foreground" id="not-found-packages">
          {isHub ? notFound.packages : notFound.otherPackages}
        </h2>
        <ul className="flex flex-wrap justify-center gap-1.5">
          {PACKAGE_ENTRIES.filter((entry) => entry.id !== config.id).map((entry) => (
            <li key={entry.id}>
              <Button asChild className="hit-area rounded-full [--hit-area-reach:3px]" size="sm" variant="outline">
                <a href={siteHref(entry.id, messages.language)}>
                  {entry.name}
                  {entry.live ? null : <ExternalLinkLabel />}
                </a>
              </Button>
            </li>
          ))}
        </ul>
      </nav>
    </MessagePage>
  );
}
