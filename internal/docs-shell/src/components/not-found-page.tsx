import { Button } from "@codefast/ui/button";
import { Link } from "@tanstack/react-router";
import { SearchIcon } from "lucide-react";
import type { JSX } from "react";

import { setCommandPaletteOpen } from "#command-palette-store";
import { SITES, siteHref } from "#site-config";
import { useSite } from "#site-context";

/**
 * The 404: what happened, the way home, search, and every package as a chip.
 */
export function NotFoundPage(): JSX.Element {
  const { config } = useSite();

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6 px-4 py-20 lg:py-28">
      <p className="font-mono text-sm font-medium text-primary">404</p>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">No page at this address</h1>
      <p className="text-lg text-muted-foreground">
        The page may have moved, or the link has a typo. Start from the home page or search the docs.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button asChild className="min-h-11 sm:min-h-9">
          <Link to="/">Home</Link>
        </Button>
        <Button
          className="min-h-11 sm:min-h-9"
          variant="outline"
          onClick={() => {
            setCommandPaletteOpen(true);
          }}
        >
          <SearchIcon aria-hidden />
          Search
        </Button>
      </div>
      <nav aria-label="Packages" className="flex flex-col gap-3 border-t border-border pt-6">
        <h2 className="text-sm font-semibold">Packages</h2>
        <ul className="flex flex-wrap gap-2">
          {SITES.filter((site) => site.packageName !== undefined && site.id !== config.id).map((site) => (
            <li key={site.id}>
              <a
                className="inline-flex min-h-11 items-center rounded-full border border-border px-3 font-mono text-xs hover:bg-muted sm:min-h-8"
                href={siteHref(site.id)}
              >
                {site.packageName}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
