import { Button } from "@codefast/ui/button";
import { Input } from "@codefast/ui/input";
import { Kbd } from "@codefast/ui/kbd";
import { cn } from "@codefast/ui/lib/utils";
import type { ApiPageSummary } from "@internal/docs-api/model";
import { Link } from "@tanstack/react-router";
import { Hydrate } from "@tanstack/react-start";
import { visible } from "@tanstack/react-start/hydration";
import { CheckIcon, ChevronDownIcon, FileCodeIcon } from "lucide-react";
import type { JSX } from "react";
import { Suspense, use, useId, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { apiIndex } from "virtual:docs-api/index";

import { CAPTION_CODE_CLASS } from "#code-styles";
import { setCommandPaletteOpen } from "#command-palette-store";
import {
  categoryId,
  COMPONENTS_PATH,
  componentCategories,
  componentCount,
  componentDemo,
  componentPageUrl,
} from "#component-catalog";
import { PageMain } from "#components/page-main";
import { useSearchShortcut } from "#components/search-trigger";
import { demoModule } from "#page-loader";
import { searchLabel } from "#site-config";
import { useSite } from "#site-context";

/**
 * How many cards a category shows before "Show all".
 */
export const GALLERY_FIRST_CARDS = 6;

/**
 * The name the gallery gives the list of every component.
 */
const ALL = "All";

/**
 * One gallery entry: a component page of the API outline and the category it sits in.
 */
export interface GalleryEntry extends ApiPageSummary {
  readonly category: string;
}

/**
 * One choice of the category rail: its name, its page under {@link COMPONENTS_PATH} and how many components it holds.
 */
export interface GalleryCategory {
  readonly count: number;
  readonly name: string;
  readonly url: string;
}

/**
 * The gallery's categories, `All` first, and its entries A to Z, from the API outline's component categories.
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
 */
export function galleryCategory(id: string): GalleryCategory | undefined {
  return apiIndex === null
    ? undefined
    : galleryModel(apiIndex.categories).categories.find((category) => category.url === `${COMPONENTS_PATH}/${id}`);
}

/**
 * The entries a gallery page shows before "Show all": the first {@link GALLERY_FIRST_CARDS} of its category, A to Z.
 */
function firstEntries(category: string | undefined): Array<GalleryEntry> {
  if (apiIndex === null) {
    return [];
  }

  const { categories, entries } = galleryModel(apiIndex.categories);
  const current = categories.find((candidate) => candidate.url === `${COMPONENTS_PATH}/${category ?? ""}`);
  const shown = current === undefined ? entries : entries.filter((entry) => entry.category === current.name);

  return shown.slice(0, GALLERY_FIRST_CARDS);
}

/**
 * A gallery route's loader body: loads the demos of the cards the page shows first, so their thumbnails prerender with
 * no pending boundary; the rest load when "Show all" or a filter reveals them.
 */
export async function loadGalleryDemos(category?: string): Promise<void> {
  await Promise.all(firstEntries(category).map((entry) => demoModule(componentDemo(entry.slug))));
}

/**
 * Whether an entry matches the filter: its title, its description or one of its exports, case ignored.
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
  /** `page` on the category's own gallery page; `true` on a page inside the category, such as a component's. */
  readonly current: "page" | "true" | undefined;
}): JSX.Element {
  return (
    <Link activeOptions={{ exact: true }} aria-current={current} className={className} to={category.url}>
      <span className="flex-1">{category.name}</span>
      {current ? <CheckIcon aria-hidden className="size-4 md:hidden" /> : null}
      <span className="text-xs text-muted-foreground tabular-nums">{category.count}</span>
    </Link>
  );
}

/**
 * The category rail beside the gallery from 768px, and below it a disclosure that opens the same links as a list.
 */
export function CategoryNav({
  categories,
  current,
  rail = false,
}: {
  readonly categories: ReadonlyArray<GalleryCategory>;
  readonly current: GalleryCategory;
  /** Draws the rail alone, as a component page does: below 768px its breadcrumb bar says where the reader is. */
  readonly rail?: boolean | undefined;
}): JSX.Element {
  const [open, setOpen] = useState(false);
  const labelId = useId();
  const listId = useId();
  // On a page inside the category the link is not the page itself, so it marks the category as the current one.
  const currentValue = rail ? "true" : "page";

  return (
    <>
      <div
        className={cn("relative flex items-center gap-2 border-b border-border px-4 py-2 md:hidden", rail && "hidden")}
      >
        <span className="text-sm font-medium" id={labelId}>
          Category
        </span>
        <Button
          aria-controls={listId}
          aria-describedby={labelId}
          aria-expanded={open}
          className="hit-area flex-1 justify-between font-normal"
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
                className="flex min-h-7 items-center gap-2 rounded-md px-2 text-sm hover:bg-muted aria-[current=page]:font-medium aria-[current=true]:font-medium"
                current={category.name === current.name ? currentValue : undefined}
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
              className="flex min-h-8 items-center gap-2 rounded-md px-2 text-sm hover:bg-sidebar-accent aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium aria-[current=true]:bg-sidebar-accent aria-[current=true]:font-medium"
              current={category.name === current.name ? currentValue : undefined}
              key={category.name}
            />
          ))}
        </nav>
      </aside>
    </>
  );
}

/**
 * The most a thumbnail scales its demo: a little under its size, so a demo that fits keeps some room around it.
 */
const THUMBNAIL_SCALE = 0.9;

/**
 * The scale that fits a demo of `content` size into a thumbnail of `room` size, never above {@link THUMBNAIL_SCALE}.
 */
export function thumbnailScale(
  content: { readonly height: number; readonly width: number },
  room: { readonly height: number; readonly width: number },
): number {
  if (content.width === 0 || content.height === 0) {
    return THUMBNAIL_SCALE;
  }

  return Math.min(THUMBNAIL_SCALE, room.width / content.width, room.height / content.height);
}

function Thumbnail({ slug }: { readonly slug: string }): JSX.Element {
  const { default: Demo } = use(demoModule(componentDemo(slug)));
  const ref = useRef<HTMLDivElement>(null);

  // The demo lays out in a 352px column, as on a narrow page, then scales down until the whole of it fits the thumbnail;
  // it measures again whenever it resizes.
  useLayoutEffect(() => {
    const element = ref.current;
    const room = element?.closest<HTMLElement>("[data-demo]");

    if (!element || !room) {
      return;
    }

    const fit = (): void => {
      const children = [...element.children].filter((child) => child instanceof HTMLElement);
      const content = {
        height: element.offsetHeight,
        width: Math.max(element.offsetWidth, ...children.map((child) => child.offsetWidth)),
      };
      const box = room.getBoundingClientRect();
      const style = getComputedStyle(room);
      const scale = thumbnailScale(content, {
        height: box.height - Number.parseFloat(style.paddingBlockStart) - Number.parseFloat(style.paddingBlockEnd),
        width: box.width - Number.parseFloat(style.paddingInlineStart) - Number.parseFloat(style.paddingInlineEnd),
      });

      element.style.setProperty("--thumbnail-scale", String(scale));
    };
    const observer = new ResizeObserver(fit);

    fit();
    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div
      className="pointer-events-none flex w-88 shrink-0 origin-center scale-(--thumbnail-scale) justify-center select-none [--thumbnail-scale:0.9]"
      ref={ref}
    >
      <Demo />
    </div>
  );
}

/**
 * A component's card: its demo as the thumbnail, its name and its one-line description, opening its page.
 *
 * @remarks
 * The thumbnail is the demo the page previews first, drawn inert and hidden from assistive technology: the link names
 * the card. It sits beside the link, not in it, since a demo may hold links and buttons of its own; the link's overlay
 * makes the whole card its target. It hydrates once it scrolls into view, as a preview does.
 */
function ComponentCard({ entry }: { readonly entry: GalleryEntry }): JSX.Element {
  const url: string = componentPageUrl(entry.category, entry.slug);

  return (
    <li className="relative flex flex-col overflow-hidden rounded-xl bg-card text-card-foreground shadow-xs ring-1 ring-foreground/10 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-ring has-[a:hover]:shadow-md has-[a:hover]:ring-foreground/20">
      <div
        aria-hidden
        className="flex h-[200px] items-center justify-center overflow-hidden border-b border-border bg-muted/50 p-6 *:flex *:w-full *:justify-center"
        data-demo={componentDemo(entry.slug)}
        inert
      >
        <Suspense fallback={null}>
          {/* `split={false}`: the loader or the card's reveal already started the demo's chunk. */}
          <Hydrate split={false} when={visible()}>
            <Thumbnail slug={entry.slug} />
          </Hydrate>
        </Suspense>
      </div>
      <div className="flex flex-col gap-1 p-3">
        <Link className="text-sm font-medium outline-none after:absolute after:inset-0 after:content-['']" to={url}>
          {entry.title}
        </Link>
        <span className="text-sm text-muted-foreground">{entry.description}</span>
      </div>
    </li>
  );
}

/**
 * Props for {@link ComponentGallery}.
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
                className="hit-area"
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
                className="hit-area"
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
                <ComponentCard entry={entry} key={entry.slug} />
              ))}
            </ul>
            {shown.length < matches.length ? (
              <div className="flex flex-col items-center gap-3">
                <p className="text-sm text-muted-foreground">
                  Showing {shown.length} of {matches.length}
                  {scope}.
                </p>
                <Button
                  className="hit-area"
                  variant="outline"
                  onClick={() => {
                    const first = shown.length;

                    // The button leaves once every card shows: move on to the first card it revealed.
                    flushSync(() => {
                      setShowAll(true);
                    });
                    listRef.current?.querySelectorAll<HTMLElement>(":scope > li > div > a")[first]?.focus();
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
