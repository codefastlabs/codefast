import { Button } from "@codefast/ui/button";
import { Input } from "@codefast/ui/input";
import { cn } from "@codefast/ui/lib/utils";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import type { JSX } from "react";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { apiIndex } from "virtual:docs-api/index";

import { COMPONENTS_PATH, componentCount, componentDemo, componentPageUrl } from "#data/component-catalog";
import type { GalleryCategory, GalleryEntry } from "#data/gallery-loader";
import { GALLERY_FIRST_CARDS, galleryModel, matchesEntry } from "#data/gallery-loader";
import { PageMain } from "#frame/page-main";
import { useEnglishLang, useMessages } from "#messages/context";
import { CAPTION_CODE_CLASS } from "#parts/code/code-styles";
import { DEMO_CARD_CLASS, DemoThumbnail } from "#parts/demo-thumbnail";
import { NoMatches } from "#parts/no-matches";
import { SourceCaption } from "#parts/reference-parts";
import { SiteLink } from "#parts/site-link";
import { useSite } from "#site/site-context";

function CategoryLink({
  category,
  current,
  className,
}: {
  readonly category: GalleryCategory;
  readonly className: string;
  /** Whether the reader is on the category's own gallery page. */
  readonly current: boolean;
}): JSX.Element {
  const { all } = useMessages();
  const lang = useEnglishLang();

  return (
    <SiteLink aria-current={current ? "page" : undefined} className={className} to={category.url}>
      <span className="flex-1" lang={category.name === undefined ? undefined : lang}>
        {category.name ?? all}
      </span>
      {current ? <CheckIcon aria-hidden className="size-4 md:hidden" /> : null}
      <span className="text-xs text-muted-foreground tabular-nums">{category.count}</span>
    </SiteLink>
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
  const { all, gallery } = useMessages();
  const [open, setOpen] = useState(false);
  const labelId = useId();
  const listId = useId();

  return (
    <>
      <div className="relative flex items-center gap-2 border-b border-border px-4 py-2 md:hidden">
        <span className="text-sm font-medium" id={labelId}>
          {gallery.category}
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
          {current.name ?? all} · {current.count}
          <ChevronDownIcon aria-hidden className={cn("size-4", open && "rotate-180")} />
        </Button>
        {open ? (
          <nav
            aria-label={gallery.categories}
            className="absolute inset-x-4 top-[calc(100%-4px)] z-30 flex flex-col rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10"
            id={listId}
          >
            {categories.map((category) => (
              <CategoryLink
                category={category}
                className="flex min-h-7 items-center gap-2 rounded-md px-2 text-sm hover:bg-muted aria-[current=page]:font-medium"
                current={category === current}
                key={category.url}
              />
            ))}
          </nav>
        ) : null}
      </div>
      <aside className="hidden w-64 shrink-0 border-e border-sidebar-border bg-sidebar text-sidebar-foreground md:block">
        <nav
          aria-label={gallery.categories}
          className="sticky top-(--header-height) flex flex-col gap-0.5 ps-6 pe-4 pt-7 pb-12"
        >
          {categories.map((category) => (
            <CategoryLink
              category={category}
              className="flex min-h-8 items-center gap-2 rounded-md px-2 text-sm hover:bg-sidebar-accent aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium"
              current={category === current}
              key={category.url}
            />
          ))}
        </nav>
      </aside>
    </>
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
  const lang = useEnglishLang();

  return (
    <li className={DEMO_CARD_CLASS}>
      <DemoThumbnail className="h-[200px] p-6" demo={componentDemo(entry.slug)} />
      <div className="flex flex-col gap-1 p-3" lang={lang}>
        <SiteLink className="text-sm font-medium outline-none after:absolute after:inset-0 after:content-['']" to={url}>
          {entry.title}
        </SiteLink>
        <span className="text-sm text-muted-foreground">{entry.description}</span>
      </div>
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
  const { gallery, tabs } = useMessages();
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
    categories.find((candidate) => candidate.name === undefined);

  if (current === undefined) {
    return null;
  }

  const inCategory = current.name === undefined ? entries : entries.filter((entry) => entry.category === current.name);
  const filtering = query.trim() !== "";
  const matches = inCategory.filter((entry) => matchesEntry(entry, query));
  const shown = filtering || showAll ? matches : matches.slice(0, GALLERY_FIRST_CARDS);

  return (
    <div className="flex w-full flex-1 flex-col md:flex-row md:items-stretch">
      <CategoryNav categories={categories} current={current} />
      <PageMain className="gap-6 px-4 pt-8 pb-16 md:px-6 lg:px-12">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex max-w-[680px] flex-col gap-2">
            <h1 className="text-3xl font-semibold tracking-tight">{current.name ?? tabs.components}</h1>
            <p className="text-base text-pretty text-muted-foreground">{gallery.lead(current.count, current.name)}</p>
            <SourceCaption className="mt-0">
              {gallery.source(
                <code className={CAPTION_CODE_CLASS}>{config.contentPath}</code>,
                componentCount(apiIndex.categories),
              )}
            </SourceCaption>
          </div>
          <div className="flex w-full flex-col md:w-[min(100%,280px)]">
            <label className="sr-only" htmlFor={inputId}>
              {gallery.filter}
            </label>
            <Input
              autoComplete="off"
              id={inputId}
              placeholder={gallery.placeholder}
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
          <NoMatches
            explain={gallery.explain}
            noun={gallery.noun}
            query={query}
            onClear={() => {
              // The button leaves with the empty state: keep the reader on the filter they just cleared.
              flushSync(() => {
                setQuery("");
              });
              inputRef.current?.focus();
            }}
          />
        ) : (
          <>
            <ul
              ref={listRef}
              className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4 p-0"
              role="list"
            >
              {shown.map((entry) => (
                <ComponentCard entry={entry} key={entry.slug} />
              ))}
            </ul>
            {shown.length < matches.length ? (
              <div className="flex flex-col items-center gap-3">
                <p className="text-sm text-muted-foreground">
                  {gallery.showing(shown.length, matches.length, current.name)}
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
                  {gallery.showAll(matches.length)}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </PageMain>
    </div>
  );
}
