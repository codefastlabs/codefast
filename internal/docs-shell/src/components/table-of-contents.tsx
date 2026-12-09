import { Button } from "@codefast/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@codefast/ui/popover";
import type { TocEntry } from "@internal/docs-content/headings";
import { ArrowUpIcon, ChevronDownIcon, PencilIcon } from "lucide-react";
import type { JSX } from "react";
import { useEffect, useState } from "react";

import { ExternalLinkLabel } from "#components/external-link-label";
import { OnGithub } from "#components/on-github";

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
      // A heading counts once it reaches the sticky header's bottom edge, plus a little reading room.
      const header = document.querySelector("[data-site-header]");
      const offset = (header?.getBoundingClientRect().bottom ?? 0) + 20;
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

function TocList({
  current,
  onNavigate,
  toc,
}: {
  readonly current: string | undefined;
  readonly onNavigate?: (() => void) | undefined;
  readonly toc: ReadonlyArray<TocEntry>;
}): JSX.Element {
  return (
    <ol className="flex flex-col gap-0.5 text-sm">
      {toc.map((entry) => (
        <li key={entry.id} className={entry.depth === 3 ? "ps-3" : undefined}>
          <a
            aria-current={entry.id === current ? "location" : undefined}
            className="flex min-h-7 items-center text-muted-foreground hover:text-foreground aria-[current=location]:font-medium aria-[current=location]:text-primary max-xl:min-h-11"
            href={`#${entry.id}`}
            onClick={onNavigate}
          >
            {entry.title}
          </a>
        </li>
      ))}
    </ol>
  );
}

/**
 * Props for {@link TableOfContentsRail}.
 */
export interface TableOfContentsProps {
  /** "Edit on GitHub" target for this page's source. */
  readonly editUrl: string;
  readonly toc: ReadonlyArray<TocEntry>;
}

/**
 * The page's headings as a rail at 1280px and up, with Edit on GitHub, Back to top and the On GitHub links beneath.
 */
export function TableOfContentsRail({ editUrl, toc }: TableOfContentsProps): JSX.Element {
  const current = useCurrentHeading(toc);

  return (
    <aside className="sticky top-(--header-height) hidden max-h-[calc(100dvh-var(--header-height))] w-56 shrink-0 flex-col gap-4 overflow-y-auto py-8 xl:flex">
      {toc.length > 0 ? (
        <nav aria-label="On this page" className="flex flex-col gap-2">
          <p className="text-xs font-semibold tracking-wide uppercase">On this page</p>
          <TocList current={current} toc={toc} />
        </nav>
      ) : null}
      <div className="flex flex-col gap-1 border-t border-border pt-4 text-sm">
        <a
          className="inline-flex min-h-7 items-center gap-1.5 text-muted-foreground hover:text-foreground"
          href={editUrl}
        >
          <PencilIcon aria-hidden className="size-3.5" />
          Edit on GitHub
          <ExternalLinkLabel />
        </a>
        <a
          className="inline-flex min-h-7 items-center gap-1.5 text-muted-foreground hover:text-foreground"
          href="#main"
        >
          <ArrowUpIcon aria-hidden className="size-3.5" />
          Back to top
        </a>
      </div>
      <div className="border-t border-border pt-4">
        <OnGithub variant="rail" />
      </div>
    </aside>
  );
}

/**
 * The same headings in a popover under the page header, below 1280px.
 */
export function TableOfContentsPopover({ toc }: Pick<TableOfContentsProps, "toc">): JSX.Element | null {
  const current = useCurrentHeading(toc);
  const [open, setOpen] = useState(false);

  if (toc.length === 0) {
    return null;
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button className="min-h-11 xl:hidden" size="sm" variant="outline">
          On this page
          <ChevronDownIcon aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72">
        <nav aria-label="On this page">
          <TocList
            current={current}
            toc={toc}
            onNavigate={() => {
              setOpen(false);
            }}
          />
        </nav>
      </PopoverContent>
    </Popover>
  );
}
