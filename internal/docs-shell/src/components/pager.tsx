import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type { JSX } from "react";

import { SiteLink } from "#components/site-link";
import { useMessages } from "#messages/context";

const CARD_CLASS =
  "flex min-w-0 flex-col gap-1 rounded-xl p-4 ring-1 ring-foreground/10 hover:bg-muted/50 hover:ring-foreground/20";

/**
 * A page the pager can link to.
 */
interface PagerPage {
  readonly label: string;
  /** The language of the label, where it is not the shell's. */
  readonly lang?: string | undefined;
  readonly url: string;
}

/**
 * Props for {@link Pager}.
 *
 * @since 0.0.1
 */
export interface PagerProps {
  /** The pages the reader walks through, in order. */
  readonly pages: ReadonlyArray<PagerPage>;
  /** The address of the page the pager is on. */
  readonly url: string;
}

/**
 * The pages before and after this one, as two cards side by side; a first page keeps Next in the second column.
 *
 * @since 0.0.1
 */
export function Pager({ pages, url }: PagerProps): JSX.Element | null {
  const messages = useMessages();
  const index = pages.findIndex((page) => page.url === url);
  const previous = pages[index - 1];
  const next = index < 0 ? undefined : pages[index + 1];

  if (previous === undefined && next === undefined) {
    return null;
  }

  return (
    <nav
      aria-label={messages.page.pager}
      className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-6"
      data-pagefind-ignore=""
    >
      {previous === undefined ? null : (
        <SiteLink className={CARD_CLASS} rel="prev" to={previous.url}>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <ChevronLeftIcon aria-hidden className="size-3 rtl:rotate-180" />
            {messages.page.previous}
          </span>
          <span className="text-sm font-medium" lang={previous.lang}>
            {previous.label}
          </span>
        </SiteLink>
      )}
      {next === undefined ? null : (
        <SiteLink className={`${CARD_CLASS} col-start-2 items-end text-end`} rel="next" to={next.url}>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            {messages.page.next}
            <ChevronRightIcon aria-hidden className="size-3 rtl:rotate-180" />
          </span>
          <span className="text-sm font-medium" lang={next.lang}>
            {next.label}
          </span>
        </SiteLink>
      )}
    </nav>
  );
}
