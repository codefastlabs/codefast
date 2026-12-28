import { Button } from "@codefast/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@codefast/ui/popover";
import { Separator } from "@codefast/ui/separator";
import type { TocEntry } from "@internal/docs-content/manifest";
import { ArrowUpIcon, ChevronDownIcon, PencilIcon } from "lucide-react";
import type { JSX } from "react";
import { Fragment, useEffect, useRef, useState } from "react";

import { MAIN_ID } from "#frame/page-main";
import { useOverlay } from "#lib/overlay";
import { useMessages } from "#messages/context";
import { ExternalLinkLabel } from "#parts/external-link-label";
import { OnGithub } from "#parts/on-github";
import { useSite } from "#site/site-context";

/**
 * The entries whose heading is on the page now. A filtered index removes the groups no row matches, so the outline
 * follows the page as it changes and never links to a heading that is gone.
 */
function usePresentEntries(toc: ReadonlyArray<TocEntry>): ReadonlyArray<TocEntry> {
  const [present, setPresent] = useState(toc);

  useEffect(() => {
    const main = document.getElementById(MAIN_ID);
    const update = (): void => {
      const next = toc.filter((entry) => document.getElementById(entry.id) !== null);

      setPresent((previous) =>
        previous.length === next.length && previous.every((entry, index) => entry.id === next[index]?.id)
          ? previous
          : next,
      );
    };

    update();

    if (main === null) {
      return;
    }

    const observer = new MutationObserver(update);

    observer.observe(main, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
    };
  }, [toc]);

  return present;
}

/**
 * Tracks the heading the reader is in: the last one whose top has passed the sticky header.
 */
function useCurrentHeading(toc: ReadonlyArray<TocEntry>): string | undefined {
  const [current, setCurrent] = useState<string | undefined>(undefined);

  useEffect(() => {
    const headings = toc
      .map((entry) => document.getElementById(entry.id))
      .filter((element): element is HTMLElement => element !== null);

    if (headings.length === 0) {
      return;
    }

    const update = (): void => {
      // A heading counts once it reaches where its own link scrolls it to: 24px under the sticky header (its
      // `scroll-margin-top`), plus a pixel for rounding.
      const header = document.querySelector("[data-site-header]");
      const offset = (header?.getBoundingClientRect().bottom ?? 0) + 25;
      let active = headings[0]?.id;

      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= offset) {
          active = heading.id;
        }
      }

      setCurrent(active);
    };

    update();
    globalThis.addEventListener("scroll", update, { passive: true });

    return () => {
      globalThis.removeEventListener("scroll", update);
    };
  }, [toc]);

  return current;
}

/**
 * The rail draws a left border with the current heading's mark on it; the popover fills the current row instead.
 */
const TOC_VARIANTS = {
  popover: {
    link: "flex min-h-8 min-w-0 items-center rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground aria-[current=location]:bg-accent aria-[current=location]:font-medium aria-[current=location]:text-foreground",
    list: "flex flex-col",
    nested: "ps-5",
  },
  rail: {
    link: "-ms-px flex min-h-7 items-center border-s border-transparent py-1 ps-3 text-sm text-muted-foreground hover:text-foreground aria-[current=location]:border-foreground aria-[current=location]:font-medium aria-[current=location]:text-foreground",
    list: "flex flex-col border-s border-border",
    nested: "ps-6",
  },
} as const;

const ASIDE_LINK_CLASS = {
  popover:
    "flex min-h-8 items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground",
  rail: "inline-flex min-h-7 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground",
} as const;

/** A heading's text, free to break a long name such as `createClientTracker` before each capital. */
function EntryTitle({ title }: { readonly title: string }): JSX.Element {
  return (
    <>
      {title.split(/(?<=[a-z])(?=[A-Z])/).map((part, index) => (
        <Fragment key={index}>
          {index === 0 ? null : <wbr />}
          {part}
        </Fragment>
      ))}
    </>
  );
}

function TocList({
  current,
  lang,
  onNavigate,
  toc,
  variant,
}: {
  readonly current: string | undefined;
  readonly lang: string | undefined;
  readonly onNavigate?: (() => void) | undefined;
  readonly toc: ReadonlyArray<TocEntry>;
  readonly variant: keyof typeof TOC_VARIANTS;
}): JSX.Element {
  const classes = TOC_VARIANTS[variant];

  return (
    <ul className={classes.list} lang={lang}>
      {toc.map((entry) => (
        <li key={entry.id} className="flex flex-col">
          <a
            aria-current={entry.id === current ? "location" : undefined}
            className={entry.depth === 3 ? `${classes.link} ${classes.nested}` : classes.link}
            href={`#${entry.id}`}
            onClick={onNavigate}
          >
            <span className="min-w-0 wrap-anywhere">
              <EntryTitle title={entry.title} />
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function AsideLinks({
  editUrl,
  onNavigate,
  variant,
}: {
  readonly editUrl: string;
  readonly onNavigate?: (() => void) | undefined;
  readonly variant: keyof typeof ASIDE_LINK_CLASS;
}): JSX.Element {
  const { page } = useMessages();

  return (
    <div className="flex flex-col">
      <a className={ASIDE_LINK_CLASS[variant]} href={editUrl}>
        <PencilIcon aria-hidden className="size-3.5" />
        {page.edit}
        <ExternalLinkLabel />
      </a>
      <a className={ASIDE_LINK_CLASS[variant]} href={`#${MAIN_ID}`} onClick={onNavigate}>
        <ArrowUpIcon aria-hidden className="size-3.5" />
        {page.backToTop}
      </a>
    </div>
  );
}

/**
 * Props for {@link TableOfContentsRail}.
 *
 * @since 0.0.1
 */
export interface TableOfContentsProps {
  /** "Edit on GitHub" target for this page's source. */
  readonly editUrl: string;
  /** The language of the headings, where it is not the shell's. */
  readonly lang?: string | undefined;
  readonly toc: ReadonlyArray<TocEntry>;
}

/**
 * The page's headings as a rail at 1280px and up, with Edit on GitHub, Back to top and the On GitHub links beneath.
 *
 * @since 0.0.1
 */
export function TableOfContentsRail({ editUrl, lang, toc: pageToc }: TableOfContentsProps): JSX.Element {
  const { page } = useMessages();
  const toc = usePresentEntries(pageToc);
  const current = useCurrentHeading(toc);

  return (
    <aside className="sticky top-(--header-height) hidden max-h-[calc(100dvh-var(--header-height))] w-58 shrink-0 flex-col gap-3 self-start overflow-y-auto ps-2 pe-6 pt-8 pb-12 xl:flex">
      <nav aria-label={page.onThisPage} className="flex flex-col gap-2">
        {toc.length > 0 ? (
          <>
            <p className="text-xs font-medium text-muted-foreground">{page.onThisPage}</p>
            <TocList current={current} lang={lang} toc={toc} variant="rail" />
            <Separator />
          </>
        ) : null}
        <AsideLinks editUrl={editUrl} variant="rail" />
      </nav>
      <OnGithub variant="rail" />
    </aside>
  );
}

/**
 * The same outline in a disclosure popover below 1280px; below 768px it also carries the On GitHub links the hidden
 * rail holds on wide screens.
 *
 * @since 0.0.1
 */
export function TableOfContentsPopover({ editUrl, lang, toc: pageToc }: TableOfContentsProps): JSX.Element {
  const { config } = useSite();
  const { page } = useMessages();
  const toc = usePresentEntries(pageToc);
  const current = useCurrentHeading(toc);
  const { onOpenChange, open } = useOverlay("contents");
  const followedLink = useRef(false);
  const follow = (): void => {
    followedLink.current = true;
    onOpenChange(false);
  };

  return (
    // The page stays where it is while the list is open, or the list would scroll out of the window with its button.
    <Popover modal open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button className="hit-area" size="sm" variant="ghost">
          {page.onThisPage}
          <ChevronDownIcon aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="max-h-(--radix-popover-content-available-height) w-[min(20rem,calc(100vw-1rem))] gap-0 overflow-y-auto p-2"
        collisionPadding={8}
        onCloseAutoFocus={(event) => {
          // Focus back on the button would scroll the page to it, away from the heading the link just led to.
          if (followedLink.current) {
            event.preventDefault();
          }

          followedLink.current = false;
        }}
      >
        <nav aria-label={page.onThisPage}>
          {toc.length > 0 ? (
            <>
              <TocList current={current} lang={lang} toc={toc} variant="popover" onNavigate={follow} />
              <Separator className="my-2" />
            </>
          ) : null}
          <AsideLinks editUrl={editUrl} variant="popover" onNavigate={follow} />
        </nav>
        {config.githubFiles.length > 0 ? (
          <div className="md:hidden">
            <Separator className="my-2" />
            <OnGithub className="[&>p]:px-2" variant="popover" />
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
