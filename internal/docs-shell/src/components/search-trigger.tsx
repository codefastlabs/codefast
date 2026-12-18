import { Button } from "@codefast/ui/button";
import { Kbd } from "@codefast/ui/kbd";
import { SearchIcon } from "lucide-react";
import type { JSX } from "react";
import { useSyncExternalStore } from "react";

import { setCommandPaletteOpen } from "#command-palette-store";

function isApple(): boolean {
  return /Mac|iPhone|iPad/.test(globalThis.navigator.platform || globalThis.navigator.userAgent);
}

/**
 * The ⌘K shortcut as this platform writes it: its `aria-keyshortcuts` value and its key label.
 *
 * @remarks
 * Prerendered HTML assumes an Apple platform; the client corrects it after hydration.
 *
 * @since 0.0.1
 */
export function useSearchShortcut(): { readonly keys: string; readonly label: string } {
  const apple = useSyncExternalStore(
    () => () => undefined,
    isApple,
    () => true,
  );

  return apple ? { keys: "Meta+K", label: "⌘K" } : { keys: "Control+K", label: "Ctrl K" };
}

/**
 * The org bar's search field on wide screens and its icon button below 768px; both open ⌘K.
 *
 * @since 0.0.1
 */
export function SearchTrigger({ label }: { readonly label: string }): JSX.Element {
  const shortcut = useSearchShortcut();

  return (
    <>
      <Button
        aria-keyshortcuts={shortcut.keys}
        aria-label={label}
        className="w-60 justify-start pe-1 font-normal text-muted-foreground max-md:hidden"
        size="sm"
        variant="outline"
        onClick={() => {
          setCommandPaletteOpen(true);
        }}
      >
        <SearchIcon aria-hidden />
        <span className="me-2 min-w-0 flex-1 truncate text-start">{label}</span>
        <Kbd aria-hidden>{shortcut.label}</Kbd>
      </Button>
      <Button
        aria-keyshortcuts={shortcut.keys}
        aria-label={label}
        className="max-md:size-11 md:hidden"
        size="icon-sm"
        variant="ghost"
        onClick={() => {
          setCommandPaletteOpen(true);
        }}
      >
        <SearchIcon aria-hidden />
      </Button>
    </>
  );
}
