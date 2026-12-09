import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandLoading,
} from "@codefast/ui/command";
import { useNavigate } from "@tanstack/react-router";
import { BoxIcon, FileTextIcon, TextSearchIcon } from "lucide-react";
import type { JSX } from "react";
import { useDeferredValue, useEffect, useState } from "react";
import { manifest } from "virtual:docs-content/pages";

import { setCommandPaletteOpen, useCommandPaletteOpen } from "#command-palette-store";
import type { SearchHit } from "#search";
import { searchSites } from "#search";
import { SITES, siteHref } from "#site-config";
import { useSite } from "#site-context";

/**
 * The last answer from the full-text index, for the query it answers.
 */
type SearchResult =
  | { hits: ReadonlyArray<SearchHit>; query: string; status: "done" }
  | { query: string; status: "error" };

type SearchState = SearchResult | { status: "idle" | "loading" };

/**
 * ⌘K: this site's pages by title at once, full-text matches from every site's index as they arrive, and the packages.
 */
export function CommandPalette(): JSX.Element {
  const open = useCommandPaletteOpen();
  const { config } = useSite();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim());
  const [result, setResult] = useState<SearchResult | undefined>(undefined);
  // Derived, not stored: an empty query is idle, and a result for an older query means the new one is loading.
  const search: SearchState =
    deferredQuery === "" ? { status: "idle" } : result?.query === deferredQuery ? result : { status: "loading" };

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      // Some synthetic events (autofill, IME) carry no `key`.
      const key: string | undefined = event.key;

      if (key?.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setCommandPaletteOpen(true);
      }
    }

    globalThis.addEventListener("keydown", onKeyDown);

    return () => {
      globalThis.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (deferredQuery === "") {
      return;
    }

    let cancelled = false;

    searchSites(config.id, deferredQuery).then(
      (hits) => {
        if (!cancelled && hits !== undefined) {
          setResult({ hits, query: deferredQuery, status: "done" });
        }
      },
      () => {
        if (!cancelled) {
          setResult({ query: deferredQuery, status: "error" });
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [deferredQuery, config.id]);

  const needle = deferredQuery.toLowerCase();
  const pages = manifest.search.filter(
    (page) =>
      needle === "" ||
      page.title.toLowerCase().includes(needle) ||
      page.headings.some((heading) => heading.title.toLowerCase().includes(needle)),
  );
  const packages = SITES.filter(
    (site) => site.packageName !== undefined && (needle === "" || site.packageName.includes(needle)),
  );
  const hits = search.status === "done" ? search.hits.filter((hit) => !pages.some((page) => page.url === hit.url)) : [];

  function go(url: string): void {
    setCommandPaletteOpen(false);

    if (url.startsWith("/")) {
      void navigate({ to: url });
    } else {
      globalThis.location.assign(url);
    }
  }

  return (
    <CommandDialog
      description="Type to search. Arrow keys move through the results, Enter opens one, Escape closes."
      open={open}
      title={config.id === "hub" ? "Search all packages" : "Search the docs"}
      onOpenChange={setCommandPaletteOpen}
    >
      <Command shouldFilter={false}>
        <CommandInput
          placeholder={config.id === "hub" ? "Search all packages…" : "Search the docs…"}
          value={query}
          onValueChange={setQuery}
        />
        <CommandList className="max-h-[min(28rem,60vh)]">
          {search.status === "loading" && hits.length === 0 ? (
            <CommandLoading>Loading the search index…</CommandLoading>
          ) : null}
          {/* Nothing is "no results" until the index has answered. */}
          {search.status === "loading" ? null : (
            <CommandEmpty>
              {search.status === "error" ? "The search index is not available here." : `No results for “${query}”.`}
            </CommandEmpty>
          )}
          {pages.length > 0 ? (
            <CommandGroup heading="Pages">
              {pages.slice(0, 8).map((page) => (
                <CommandItem key={page.url} value={page.url} onSelect={() => go(page.url)}>
                  <FileTextIcon aria-hidden />
                  <span className="truncate">{page.title}</span>
                  <span className="ms-auto truncate text-xs text-muted-foreground">{page.section}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
          {hits.length > 0 ? (
            <CommandGroup heading="In the docs">
              {hits.map((hit) => (
                <CommandItem key={hit.url} value={hit.url} onSelect={() => go(hit.url)}>
                  <TextSearchIcon aria-hidden />
                  <span className="truncate">{hit.title}</span>
                  <span className="ms-auto truncate text-xs text-muted-foreground">{hit.site}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
          {packages.length > 0 ? (
            <CommandGroup heading="Packages">
              {packages.map((site) => (
                <CommandItem key={site.id} value={site.id} onSelect={() => go(siteHref(site.id))}>
                  <BoxIcon aria-hidden />
                  <span className="truncate">{site.packageName}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
