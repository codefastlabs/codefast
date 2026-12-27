import { Button } from "@codefast/ui/button";
import { Kbd } from "@codefast/ui/kbd";
import type { JSX } from "react";

import { useMessages } from "#messages/context";
import { useSearchShortcut } from "#parts/search-trigger";
import { setCommandPaletteOpen } from "#search/command-palette-store";
import { searchLabel } from "#site/site-config";
import { useSite } from "#site/site-context";

/**
 * What a filter shows when no row matches: the query, what to try next, and the two ways out. Its content is phrasing
 * only, as `output` allows, so lines are spans laid out by the flex column.
 *
 * @since 0.0.1
 */
export function NoMatches({
  explain,
  noun,
  onClear,
  query,
}: {
  readonly explain: string;
  /** What one row is called, such as "guide". */
  readonly noun: string;
  /** Clears the filter; the button leaves with this message, so it also moves focus to the filter. */
  readonly onClear: () => void;
  readonly query: string;
}): JSX.Element {
  const { config } = useSite();
  const messages = useMessages();
  const shortcut = useSearchShortcut();

  return (
    <output className="flex flex-col items-center gap-4 rounded-xl bg-card p-4 text-center text-sm shadow-xs ring-1 ring-foreground/10">
      <span className="max-w-full font-medium wrap-anywhere">{messages.filter.none(noun, query)}</span>
      <span className="text-muted-foreground">{explain}</span>
      <span className="flex flex-wrap justify-center gap-2">
        <Button className="hit-area" size="sm" variant="outline" onClick={onClear}>
          {messages.filter.clear}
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
          {searchLabel(config.id, messages)}
          <Kbd aria-hidden>{shortcut.label}</Kbd>
        </Button>
      </span>
    </output>
  );
}
