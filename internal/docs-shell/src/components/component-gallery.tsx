import { Button } from "@codefast/ui/button";
import { Input } from "@codefast/ui/input";
import { Kbd } from "@codefast/ui/kbd";
import { cn } from "@codefast/ui/lib/utils";
import type { ApiPageSummary } from "@internal/docs-api/model";
import { Link } from "@tanstack/react-router";
import { CheckIcon, ChevronDownIcon, FileCodeIcon } from "lucide-react";
import type { JSX } from "react";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { apiIndex } from "virtual:docs-api/index";

import { API_PATH } from "#api-loader";
import { CAPTION_CODE_CLASS } from "#code-styles";
import { setCommandPaletteOpen } from "#command-palette-store";
import { categoryId, COMPONENTS_PATH, componentCategories, componentCount } from "#component-catalog";
import { PageMain } from "#components/page-main";
import { useSearchShortcut } from "#components/search-trigger";
import { searchLabel } from "#site-config";
import { useSite } from "#site-context";

/**
 * How many cards a category shows before "Show all".
 *
 * @since 0.0.1
 */
export const GALLERY_FIRST_CARDS = 6;

/**
 * The name the gallery gives the list of every component.
 */
const ALL = "All";

/**
 * One gallery entry: a component page of the API outline and the category it sits in.
 *
 * @since 0.0.1
 */
export interface GalleryEntry extends ApiPageSummary {
  readonly category: string;
}

/**
 * One choice of the category rail: its name, its page under {@link COMPONENTS_PATH} and how many components it holds.
 *
 * @since 0.0.1
 */
export interface GalleryCategory {
  readonly count: number;
  readonly name: string;
  readonly url: string;
}

/**
 * The gallery's categories, `All` first, and its entries A to Z, from the API outline's component categories.
 *
 * @since 0.0.1
 */
export function galleryModel(
  categories: ReadonlyArray<{ readonly pages: ReadonlyArray<ApiPageSummary>; readonly title: string }>,
): { readonly categories: Array<GalleryCategory>; readonly entries: Array<GalleryEntry> } {
  const components = componentCategories(categories);
  const entries = components
    .flatMap((category) => category.pages.map((page) => ({ ...page, category: category.title })))
    .toSorted((a, b) => a.title.localeCompare(b.title, "en"));

  return {
    categories: [
      { count: componentCount(categories), name: ALL, url: COMPONENTS_PATH },
      ...components.map((category) => ({
        count: category.pages.length,
        name: category.title,
        url: `${COMPONENTS_PATH}/${categoryId(category.title)}`,
      })),
    ],
    entries,
  };
}

/**
 * The gallery category whose page is `/components/<id>`, or `undefined` for an id the outline has no category for.
 *
 * @since 0.0.1
 */
export function galleryCategory(id: string): GalleryCategory | undefined {
  return apiIndex === null
    ? undefined
    : galleryModel(apiIndex.categories).categories.find((category) => category.url === `${COMPONENTS_PATH}/${id}`);
}

/**
 * Whether an entry matches the filter: its title, its description or one of its exports, case ignored.
 *
 * @since 0.0.1
 */
export function matchesEntry(entry: GalleryEntry, query: string): boolean {
  const needle = query.trim().toLowerCase();

  return (
    needle === "" ||
    [entry.title, entry.description, ...entry.exports].some((text) => text.toLowerCase().includes(needle))
  );
}

function CategoryLink({
  category,
  current,
  className,
}: {
  readonly category: GalleryCategory;
  readonly className: string;
  readonly current: boolean;
}): JSX.Element {
  return (
    <Link
      activeOptions={{ exact: true }}
      aria-current={current ? "page" : undefined}
      className={className}
      to={category.url}
    >
      <span className="flex-1">{category.name}</span>
      {current ? <CheckIcon aria-hidden className="size-4 md:hidden" /> : null}
      <span className="text-xs text-muted-foreground tabular-nums">{category.count}</span>
    </Link>
  );
}

/**
 * The category rail beside the gallery from 768px, and below it a disclosure that opens the same links as a list.
 */
function CategoryNav({
  categories,
  current,
}: {
  readonly categories: ReadonlyArray<GalleryCategory>;
  readonly current: GalleryCategory;
}): JSX.Element {
  const [open, setOpen] = useState(false);
  const labelId = useId();
  const listId = useId();

  return (
    <>
      <div className="relative flex items-center gap-2 border-b border-border px-4 py-2 md:hidden">
        <span className="text-sm font-medium" id={labelId}>
          Category
        </span>
        <Button
          aria-controls={listId}
          aria-describedby={labelId}
          aria-expanded={open}
          className="min-h-11 flex-1 justify-between font-normal"
          variant="outline"
          onClick={() => {
            setOpen(!open);
          }}
        >
          {current.name} · {current.count}
          <ChevronDownIcon aria-hidden className={cn("size-4", open && "rotate-180")} />
        </Button>
        {open ? (
          <nav
            aria-label="Categories"
            className="absolute inset-x-4 top-[calc(100%-4px)] z-30 flex flex-col rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10"
            id={listId}
          >
            {categories.map((category) => (
              <CategoryLink
                category={category}
                className="flex min-h-11 items-center gap-2 rounded-md px-2 text-sm hover:bg-muted aria-[current=page]:font-medium"
                current={category.name === current.name}
                key={category.name}
              />
            ))}
          </nav>
        ) : null}
      </div>
      <aside className="hidden w-64 shrink-0 border-e border-sidebar-border bg-sidebar text-sidebar-foreground md:block">
        <nav
          aria-label="Categories"
          className="sticky top-(--header-height) flex flex-col gap-0.5 ps-6 pe-4 pt-7 pb-12"
        >
          {categories.map((category) => (
            <CategoryLink
              category={category}
              className="flex min-h-8 items-center gap-2 rounded-md px-2 text-sm hover:bg-sidebar-accent aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium"
              current={category.name === current.name}
              key={category.name}
            />
          ))}
        </nav>
      </aside>
    </>
  );
}

/**
 * A component's card: a thumbnail, its name and its one-line description, opening its reference.
 *
 * @remarks
 * The thumbnail is a placeholder that names the import path until each component has a demo of its own, and the card
 * opens the component's API page until it has a page of its own.
 */
function ComponentCard({
  entry,
  packageName,
}: {
  readonly entry: GalleryEntry;
  readonly packageName: string;
}): JSX.Element {
  const url: string = `${API_PATH}/${entry.slug}`;

  return (
    <li className="flex">
      <Link
        className="flex w-full flex-col overflow-hidden rounded-xl bg-card text-card-foreground shadow-xs ring-1 ring-foreground/10 hover:shadow-md hover:ring-foreground/20 focus-visible:outline-2 focus-visible:outline-ring"
        to={url}
      >
        <span
          aria-hidden
          className="flex h-[200px] items-center justify-center border-b border-border bg-muted/50 px-4 font-mono text-xs text-muted-foreground"
        >
          {packageName}/{entry.slug}
        </span>
        <span className="flex flex-col gap-1 p-3">
          <span className="text-sm font-medium">{entry.title}</span>
          <span className="text-sm text-muted-foreground">{entry.description}</span>
        </span>
      </Link>
    </li>
  );
}

/**
 * Props for {@link ComponentGallery}.
 *
 * @since 0.0.1
 */
export interface ComponentGalleryProps {
  /** The category's id under {@link COMPONENTS_PATH}; every component without one. */
  readonly category?: string | undefined;
}

/**
 * The component gallery: a rail of categories with their counts, then the current category's components A to Z as
 * cards, with a filter over every component's name, description and exports.
 *
 * @remarks
 * Categories, counts and descriptions come from `docs/api.json`, so the gallery cannot drift from the reference. A
 * category shows its first {@link GALLERY_FIRST_CARDS} cards, then "Show all"; a filter shows every match.
 *
 * @since 0.0.1
 */
export function ComponentGallery({ category }: ComponentGalleryProps): JSX.Element | null {
  const { config } = useSite();
  const shortcut = useSearchShortcut();
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  if (apiIndex === null) {
    return null;
  }

  const { categories, entries } = galleryModel(apiIndex.categories);
  const current =
    categories.find((candidate) => candidate.url === `${COMPONENTS_PATH}/${category ?? ""}`) ??
    categories.find((candidate) => candidate.name === ALL) ??
    categories[0];

  if (current === undefined) {
    return null;
  }

  const inCategory = current.name === ALL ? entries : entries.filter((entry) => entry.category === current.name);
  const filtering = query.trim() !== "";
  const matches = inCategory.filter((entry) => matchesEntry(entry, query));
  const shown = filtering || showAll ? matches : matches.slice(0, GALLERY_FIRST_CARDS);
  const scope = current.name === ALL ? "" : ` in ${current.name}`;

  return (
    <div className="flex w-full flex-1 flex-col md:flex-row md:items-stretch">
      <CategoryNav categories={categories} current={current} />
      <PageMain className="gap-6 px-4 pt-8 pb-16 md:px-6 lg:px-12">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex max-w-[680px] flex-col gap-2">
            <h1 className="text-3xl font-semibold tracking-tight">
              {current.name === ALL ? "Components" : current.name}
            </h1>
            <p className="text-base text-pretty text-muted-foreground">
              {current.count}
              {current.name === ALL ? " components" : scope}, A to Z. Each component is its own import path with its own
              page.
            </p>
            <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
              <FileCodeIcon aria-hidden className="mt-0.5 size-3 shrink-0" />
              <span>
                From the component pages in <code className={CAPTION_CODE_CLASS}>{config.contentPath}</code>:{" "}
                {componentCount(apiIndex.categories)} components
              </span>
            </p>
          </div>
          <div className="flex w-full flex-col md:w-[min(100%,280px)]">
            <label className="sr-only" htmlFor={inputId}>
              Filter components
            </label>
            <Input
              autoComplete="off"
              className="max-md:min-h-11"
              id={inputId}
              placeholder="Name, keyword or export"
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
              }}
            />
          </div>
        </header>
        {matches.length === 0 ? (
          <output className="flex flex-col items-center gap-2 rounded-xl bg-card px-4 py-12 text-center shadow-xs ring-1 ring-foreground/10">
            <span className="text-base font-medium">No components match “{query}”</span>
            <span className="text-sm text-muted-foreground">Check the spelling, or search every component page.</span>
            <span className="mt-2 flex flex-wrap justify-center gap-2">
              <Button
                className="max-md:min-h-11"
                variant="outline"
                onClick={() => {
                  // The button leaves with the empty state: keep the reader on the filter they just cleared.
                  flushSync(() => {
                    setQuery("");
                  });
                  inputRef.current?.focus();
                }}
              >
                Clear filter
              </Button>
              <Button
                aria-keyshortcuts={shortcut.keys}
                className="max-md:min-h-11"
                variant="ghost"
                onClick={() => {
                  setCommandPaletteOpen(true);
                }}
              >
                {searchLabel(config.id)}
                <Kbd aria-hidden>{shortcut.label}</Kbd>
              </Button>
            </span>
          </output>
        ) : (
          <>
            <ul
              ref={listRef}
              className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4 p-0"
            >
              {shown.map((entry) => (
                <ComponentCard entry={entry} key={entry.slug} packageName={apiIndex?.packageName ?? ""} />
              ))}
            </ul>
            {shown.length < matches.length ? (
              <div className="flex flex-col items-center gap-3">
                <p className="text-sm text-muted-foreground">
                  Showing {shown.length} of {matches.length}
                  {scope}.
                </p>
                <Button
                  className="max-md:min-h-11"
                  variant="outline"
                  onClick={() => {
                    const first = shown.length;

                    // The button leaves once every card shows: move on to the first card it revealed.
                    flushSync(() => {
                      setShowAll(true);
                    });
                    listRef.current?.querySelectorAll("a")[first]?.focus();
                  }}
                >
                  Show all {matches.length}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </PageMain>
    </div>
  );
}
