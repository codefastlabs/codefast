import { Alert, AlertDescription, AlertTitle } from "@codefast/ui/alert";
import { Badge } from "@codefast/ui/badge";
import { Button } from "@codefast/ui/button";
import { Command, CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList } from "@codefast/ui/command";
import { DialogClose } from "@codefast/ui/dialog";
import { Kbd } from "@codefast/ui/kbd";
import { Spinner } from "@codefast/ui/spinner";
import type { DocsManifest } from "@internal/docs-content/manifest";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { BoxIcon, CircleAlertIcon, FileTextIcon, HashIcon, XIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";
import { useDeferredValue, useEffect, useRef, useState } from "react";

import { useDocs } from "#data/docs-context";
import { addressWhere, pageWhere } from "#data/page-kind";
import { ENGLISH_DOCS } from "#data/page-loader";
import { useMessages } from "#messages/context";
import { englishLang } from "#messages/languages";
import type { Messages } from "#messages/table";
import { useSearchShortcut } from "#parts/search-trigger";
import { setCommandPaletteOpen, toggleCommandPalette, useCommandPaletteOpen } from "#search/command-palette-store";
import type { SearchAnswer, SearchHit } from "#search/search";
import { prepareSearch, searchSites } from "#search/search";
import { fold } from "#search/search-index";
import { PACKAGE_ENTRIES, searchLabel, siteEntry, siteHref } from "#site/site-config";
import { useSite } from "#site/site-context";
import type { SiteId } from "#site/site-origin";

/** The last answer of the sites, and the query it is for. */
interface SearchResult extends SearchAnswer {
  readonly query: string;
}

/** One row of the palette: a title, where it sits, and where it goes. */
interface PaletteRow {
  readonly title: string;
  /** The language of the title where it is not the reader's: English, on a page with no translation. */
  readonly titleLang?: string | undefined;
  readonly url: string;
  readonly where: string;
  /** The language of `where` where it is not the reader's. */
  readonly whereLang?: string | undefined;
}

/**
 * A titled group of rows.
 *
 * @since 0.0.1
 */
export interface PaletteGroup {
  readonly kind: "package" | "page" | "section";
  readonly rows: ReadonlyArray<PaletteRow>;
  readonly title: string;
}

/** This site's pages, as rows. */
function pageRows({ pages }: DocsManifest, messages: Messages): ReadonlyArray<PaletteRow> {
  return pages.map((page) => ({
    title: page.title,
    titleLang: page.lang,
    url: page.url,
    where: pageWhere(page.url, page.section, messages),
  }));
}

/** The headings of this site's pages, as rows. */
function headingRows({ headings, pages }: DocsManifest): ReadonlyArray<PaletteRow> {
  return pages.flatMap((page) =>
    (headings[page.slug] ?? []).map((heading) => ({
      title: heading.title,
      titleLang: page.lang,
      url: `${page.url}#${heading.id}`,
      where: page.title,
      whereLang: page.lang,
    })),
  );
}

/** The English title of each page and heading of this site, by its address, which is the same in every language. */
const ENGLISH_TITLES: ReadonlyMap<string, string> = new Map(
  ENGLISH_DOCS.manifest.pages.flatMap((page): Array<[address: string, title: string]> => [
    [page.url, page.title],
    ...(ENGLISH_DOCS.manifest.headings[page.slug] ?? []).map((heading): [address: string, title: string] => [
      `${page.url}#${heading.id}`,
      heading.title,
    ]),
  ]),
);

/**
 * Options for {@link paletteGroups}.
 *
 * @since 0.0.1
 */
export interface PaletteGroupsOptions {
  /** The full-text matches of every live site, best first. */
  readonly hits: ReadonlyArray<SearchHit>;
  /** This site's pages in the reader's language. */
  readonly manifest: DocsManifest;
  readonly messages: Messages;
  readonly query: string;
  readonly site: SiteId;
}

/**
 * What ⌘K lists for `query` before and as the full-text index answers.
 *
 * @remarks
 * - A package site lists its own pages by title (with where each sits, "Guides · How-to"), then its headings, then
 *   full-text matches grouped by the site they come from, its own group first. The hub lists the packages first, matched
 *   on name and `package.json` description, as its own pages are few and the packages are what a visitor looks for there.
 * - A title is found with or without its marks, and a translated one by its English words too.
 *
 * @since 0.0.1
 */
export function paletteGroups({ hits, manifest, messages, query, site }: PaletteGroupsOptions): Array<PaletteGroup> {
  const titles = messages.search.groups;
  const needle = fold(query.trim());
  const matches = (text: string): boolean => fold(text).includes(needle);
  const isFound = (row: PaletteRow): boolean => matches(row.title) || matches(ENGLISH_TITLES.get(row.url) ?? "");
  const groups: Array<PaletteGroup> = [];
  const pages = pageRows(manifest, messages);

  if (site === "hub") {
    groups.push({
      kind: "package",
      rows: PACKAGE_ENTRIES.filter((entry) => matches(`${entry.name} ${entry.description}`)).map((entry) => ({
        title: entry.name,
        url: siteHref(entry.id, messages.language),
        where: entry.description,
        whereLang: englishLang(messages.language),
      })),
      title: titles.package,
    });
  }

  groups.push({ kind: "page", rows: pages.filter(isFound), title: titles.page });

  if (needle !== "") {
    groups.push({ kind: "section", rows: headingRows(manifest).filter(isFound), title: titles.section });
  }

  const listed = new Set(groups.flatMap((group) => group.rows.map((row) => row.url)));
  const ownPages = new Map(pages.map((row) => [row.url, row]));
  const bySite = new Map<string, Array<PaletteRow>>();

  for (const { path, site: name, title, titleLang, url } of hits) {
    if (!listed.has(url)) {
      const rows = bySite.get(name) ?? [];

      rows.push(ownPages.get(url) ?? { title, titleLang, url, where: addressWhere(path, messages) });
      bySite.set(name, rows);
    }
  }

  for (const [name, rows] of bySite) {
    groups.push({ kind: "page", rows, title: name });
  }

  return groups.filter((group) => group.rows.length > 0);
}

const GROUP_ICONS = { package: BoxIcon, page: FileTextIcon, section: HashIcon } as const;

function StateBlock({ children }: { readonly children: ReactNode }): JSX.Element {
  return <div className="flex flex-col items-center gap-1 px-4 py-6 text-center">{children}</div>;
}

/**
 * ⌘K: this site's pages and headings at once, full-text matches from every live site's index as they arrive, and on
 * the hub the packages; a footer row names the keys.
 *
 * @since 0.0.1
 */
export function CommandPalette(): JSX.Element {
  const open = useCommandPaletteOpen();
  const { config } = useSite();
  const { manifest } = useDocs();
  const messages = useMessages();
  const { language, search: words } = messages;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const shortcut = useSearchShortcut();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const deferredQuery = useDeferredValue(query.trim());
  const [result, setResult] = useState<SearchResult | undefined>(undefined);
  // Derived, not stored: while the last answer is for an older query, there is none for the new one.
  const answer = result?.query === deferredQuery ? result : undefined;
  const isLoading = deferredQuery !== "" && (answer === undefined || answer.status === "loading");
  const label = searchLabel(config.id, messages);
  const isHub = config.id === "hub";

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      // Some synthetic events (autofill, IME) carry no `key`.
      const key: string | undefined = event.key;

      if (key?.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        toggleCommandPalette();
      }
    }

    globalThis.addEventListener("keydown", onKeyDown);

    return () => {
      globalThis.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (open) {
      prepareSearch(config.id, language);
    }
  }, [open, config.id, language]);

  useEffect(() => {
    if (deferredQuery === "") {
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;

    async function search(): Promise<void> {
      for await (const next of searchSites({ currentSite: config.id, language, query: deferredQuery, signal })) {
        if (signal.aborted) {
          return;
        }

        setResult({ ...next, query: deferredQuery });
      }
    }

    void search();

    return () => {
      controller.abort();
    };
  }, [deferredQuery, config.id, language, attempt]);

  const groups = paletteGroups({
    hits: answer?.hits ?? [],
    manifest,
    messages,
    query: deferredQuery,
    site: config.id,
  });
  const count = groups.reduce((total, group) => total + group.rows.length, 0);
  // Pages are found by their titles at once, so their number is told only when that of the matches in the text is known.
  const isWaiting = isLoading && (answer === undefined || count === 0);
  const status = isWaiting
    ? words.loading
    : answer?.status === "failed"
      ? words.failed
      : count === 0
        ? deferredQuery === ""
          ? ""
          : words.none(deferredQuery)
        : words.results(count);

  function retry(): void {
    // With no answer it is loading again, and says so. The button leaves with the failure, so the focus moves first.
    inputRef.current?.focus();
    setResult(undefined);
    setAttempt((value) => value + 1);
  }

  function go(url: string): void {
    setCommandPaletteOpen(false);

    if (url.startsWith(`${pathname}#`)) {
      // The router does nothing for an address that is open, where the browser goes to the heading once more.
      globalThis.location.assign(url.slice(pathname.length));
    } else if (url.startsWith("/")) {
      void navigate({ to: url });
    } else {
      globalThis.location.assign(url);
    }
  }

  return (
    <CommandDialog
      className="max-md:inset-0 max-md:h-dvh max-md:max-h-none max-md:max-w-none max-md:translate-x-0 max-md:rounded-none max-md:ring-0 md:max-w-[560px] rtl:max-md:translate-x-0"
      description={words.describe}
      open={open}
      title={label}
      onOpenChange={setCommandPaletteOpen}
    >
      <Command className="max-md:rounded-none!" label={label} shouldFilter={false}>
        {/* The space around the field is on the whole line, so its scope and the close button stand in its middle. */}
        <div className="flex items-center gap-2 p-1 pb-0 [&_[data-slot=command-input-wrapper]]:p-0">
          <div className="relative min-w-0 flex-1 max-md:[&_[data-slot=input-group]]:h-11! max-md:[&_input]:text-base">
            <CommandInput ref={inputRef} className="pe-10" placeholder={label} value={query} onValueChange={setQuery} />
            <Badge
              aria-hidden
              className="pointer-events-none absolute inset-e-2.5 top-1/2 -translate-y-1/2 font-normal"
              variant="secondary"
            >
              {isHub ? messages.all : siteEntry(config.id).name}
            </Badge>
          </div>
          <DialogClose asChild>
            <Button aria-label={words.close} className="hit-area md:hidden" size="icon" variant="ghost">
              <XIcon aria-hidden />
            </Button>
          </DialogClose>
        </div>
        {/* Nothing is "no results" until every site has answered. */}
        {answer?.status === "done" && count === 0 ? (
          <StateBlock>
            <p className="font-medium">{words.none(deferredQuery)}</p>
            <p className="text-muted-foreground">{isHub ? words.tryHub : words.trySite}</p>
          </StateBlock>
        ) : null}
        <CommandList aria-busy={isWaiting} className="max-h-90 max-md:max-h-none" label={words.resultsList}>
          {groups.map((group, index) => {
            const Icon = GROUP_ICONS[group.kind];

            return (
              <CommandGroup
                key={`${group.kind}-${group.title}`}
                className={index > 0 ? "border-t border-border" : undefined}
                heading={group.title}
              >
                {group.rows.map((row) => (
                  <CommandItem
                    key={row.url}
                    className="min-h-9 [&>svg:last-child]:hidden"
                    value={row.url}
                    onSelect={() => {
                      go(row.url);
                    }}
                  >
                    <Icon aria-hidden className="text-muted-foreground" />
                    <span
                      className={group.kind === "package" ? "min-w-0 shrink-0 font-mono" : "min-w-0"}
                      lang={row.titleLang}
                    >
                      {row.title}
                    </span>
                    <span
                      className={
                        group.kind === "package"
                          ? "ms-auto min-w-0 truncate ps-2 text-end text-xs text-muted-foreground"
                          : "ms-auto shrink-0 ps-2 text-end text-xs text-muted-foreground"
                      }
                      lang={row.whereLang}
                    >
                      {row.where}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            );
          })}
          {/* It scrolls with the rows but is not one of them, so only the status below says it to a screen reader. */}
          {isLoading ? (
            <div aria-hidden>
              <StateBlock>
                <Spinner className="text-muted-foreground" />
                <p className="text-muted-foreground">{words.loading}…</p>
              </StateBlock>
            </div>
          ) : null}
        </CommandList>
        {answer?.status === "failed" ? (
          <div className="p-2">
            <Alert variant="destructive">
              <CircleAlertIcon aria-hidden />
              <AlertTitle>{words.failed}</AlertTitle>
              <AlertDescription className="flex flex-col items-start gap-2">
                {words.failedHint}
                <Button className="hit-area text-foreground" size="sm" variant="outline" onClick={retry}>
                  {words.again}
                </Button>
              </AlertDescription>
            </Alert>
          </div>
        ) : null}
        <output aria-atomic="true" aria-live="polite" className="sr-only">
          {status}
        </output>
        <div
          aria-hidden
          className="-mx-1 -mb-1 flex min-h-10 items-center gap-4 border-t border-border px-3 text-xs text-muted-foreground max-md:hidden"
        >
          <span className="inline-flex items-center gap-1">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
            {words.keys.move}
          </span>
          <span className="inline-flex items-center gap-1">
            <Kbd>↵</Kbd>
            {words.keys.open}
          </span>
          <span className="inline-flex items-center gap-1">
            <Kbd>Esc</Kbd>
            {words.keys.close}
          </span>
          <span className="ms-auto inline-flex items-center gap-1">
            <Kbd>{shortcut.label}</Kbd>
            {words.keys.toggle}
          </span>
        </div>
      </Command>
    </CommandDialog>
  );
}
