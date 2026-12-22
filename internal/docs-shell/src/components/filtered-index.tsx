import { Button } from "@codefast/ui/button";
import { Input } from "@codefast/ui/input";
import { Kbd } from "@codefast/ui/kbd";
import { Label } from "@codefast/ui/label";
import { Link } from "@tanstack/react-router";
import { FileCodeIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";
import { useId, useRef, useState } from "react";

import { INLINE_CODE_CLASS } from "#code-styles";
import { setCommandPaletteOpen } from "#command-palette-store";
import { useSearchShortcut } from "#components/search-trigger";
import { searchLabel } from "#site-config";
import { useSite } from "#site-context";

/**
 * One row of an index: a page, its one-line summary, and the exports it names.
 */
export interface IndexItem {
  readonly chips: ReadonlyArray<string>;
  readonly summary: ReactNode;
  /** The summary as plain text, which the filter reads with the title and chips. */
  readonly summaryText: string;
  readonly title: string;
  readonly url: string;
}

/**
 * A titled block of rows under its own heading.
 */
export interface TitledIndexGroup {
  readonly description?: string | undefined;
  readonly id: string;
  readonly items: ReadonlyArray<IndexItem>;
  readonly title: string;
}

/**
 * An untitled block of rows, such as a section's loose pages; it shows no heading, so `label` names it to assistive
 * technology.
 */
export interface UntitledIndexGroup {
  readonly id: string;
  readonly items: ReadonlyArray<IndexItem>;
  readonly label: string;
  readonly title?: undefined;
}

/**
 * A block of rows in an index, titled or labelled.
 */
export type IndexGroup = TitledIndexGroup | UntitledIndexGroup;

/**
 * Props for {@link FilteredIndex}.
 */
export interface FilteredIndexProps {
  /** What the rows come from, shown in the source caption above the filter. */
  readonly caption: ReactNode;
  readonly groups: ReadonlyArray<IndexGroup>;
  /** The filter's label, such as "Filter guides". */
  readonly label: string;
  /** The row noun, singular then plural, for the count and the empty state. */
  readonly noun: readonly [string, string];
  /** What the empty state's heading calls a row when it says more than `noun`, such as "API page". */
  readonly emptyNoun?: string | undefined;
  /** What the empty state says the filter reads, when it reads less than titles, summaries and APIs. */
  readonly explain?: string | undefined;
  readonly placeholder: string;
}

function matches(item: IndexItem, query: string): boolean {
  const needle = query.trim().toLowerCase();

  return (
    needle === "" || [item.title, item.summaryText, ...item.chips].some((text) => text.toLowerCase().includes(needle))
  );
}

/**
 * An index page's body: the source caption, a filter with a live count, and the groups of rows it narrows; with no
 * match, a way to clear the filter or search the whole site.
 *
 * @remarks
 * One row design for every index: the title and summary span the row, and the API chips, when a row has any, wrap
 * under the summary.
 */
export function FilteredIndex({
  caption,
  emptyNoun,
  explain,
  groups,
  label,
  noun,
  placeholder,
}: FilteredIndexProps): JSX.Element {
  const { config } = useSite();
  const shortcut = useSearchShortcut();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const countId = useId();
  const shown = groups
    .map((group) => ({ ...group, items: group.items.filter((item) => matches(item, query)) }))
    .filter((group) => group.items.length > 0);
  const count = shown.reduce((total, group) => total + group.items.length, 0);
  // With no chips on any row, the empty state does not claim the filter reads APIs.
  const hasChips = groups.some((group) => group.items.some((item) => item.chips.length > 0));

  return (
    <div className="not-prose flex flex-col gap-5">
      <p className="-mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
        <FileCodeIcon aria-hidden className="mt-0.5 size-3 shrink-0" />
        <span>{caption}</span>
      </p>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3 border-b border-border pb-5">
        <div className="flex max-w-[420px] min-w-0 flex-[1_1_280px] flex-col gap-2">
          <Label htmlFor={inputId}>{label}</Label>
          <Input
            aria-describedby={countId}
            autoComplete="off"
            id={inputId}
            placeholder={placeholder}
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
          />
        </div>
        <p aria-live="polite" className="text-sm text-muted-foreground" id={countId}>
          {count} {count === 1 ? noun[0] : noun[1]}
        </p>
      </div>
      {/* A live status; its content is phrasing only, so lines are spans laid out by the flex column. */}
      {count === 0 ? (
        <output className="flex flex-col items-start gap-2 rounded-xl bg-card p-6 shadow-xs ring-1 ring-foreground/10">
          <span className="font-medium">
            No {emptyNoun ?? noun[0]} matches “{query}”
          </span>
          <span className="text-sm text-muted-foreground">
            {explain ??
              (hasChips
                ? `The filter reads titles, summaries and the APIs each ${noun[0]} names.`
                : "The filter reads titles and summaries.")}{" "}
            Search every page, or clear the filter.
          </span>
          <span className="flex flex-wrap gap-2">
            <Button
              className="hit-area"
              size="sm"
              variant="outline"
              onClick={() => {
                setQuery("");
                // The button leaves with the empty state, so focus moves to the filter, ready for a new query.
                inputRef.current?.focus();
              }}
            >
              Clear filter
            </Button>
            <Button
              aria-keyshortcuts={shortcut.keys}
              className="hit-area"
              size="sm"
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
      ) : null}
      {shown.map((group) => (
        <section
          key={group.id}
          aria-label={group.title === undefined ? group.label : undefined}
          aria-labelledby={group.title === undefined ? undefined : group.id}
          className="flex flex-col gap-3"
        >
          {group.title === undefined ? null : (
            <div className="flex flex-col gap-1">
              <h2
                className="scroll-mt-[calc(var(--header-height)+1.5rem)] text-xl leading-7 font-semibold"
                id={group.id}
              >
                {group.title}
              </h2>
              {group.description === undefined ? null : (
                <p className="max-w-[65ch] leading-6 text-muted-foreground">{group.description}</p>
              )}
            </div>
          )}
          <ul className="flex flex-col gap-0.5 rounded-xl p-1 ring-1 ring-foreground/10">
            {group.items.map((item) => (
              <li key={item.url}>
                <Link
                  className="flex min-h-11 flex-col gap-2 rounded-lg px-3 py-2 hover:bg-muted/50 focus-visible:-outline-offset-2"
                  to={item.url}
                >
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm font-medium">{item.title}</span>
                    <span className="text-sm text-muted-foreground">{item.summary}</span>
                  </span>
                  {item.chips.length === 0 ? null : (
                    <span className="flex flex-wrap gap-1">
                      {item.chips.map((chip) => (
                        <code key={chip} className={INLINE_CODE_CLASS}>
                          {chip}
                        </code>
                      ))}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
