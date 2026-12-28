import { Command as CommandPrimitive, useCommandState } from "cmdk";
import { CheckIcon, SearchIcon } from "lucide-react";
import { composeEventHandlers, useComposedRefs } from "radix-ui/internal";
import type { ComponentProps, JSX, KeyboardEvent, RefObject } from "react";
import { createContext, use, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "#components/dialog";
import { InputGroup, InputGroupAddon } from "#components/input-group";
import { keepCommandHighlight } from "#lib/resting-mouse";
import { cn } from "#lib/utils";

// ── Context: CommandHighlight ────────────────────────────────────────────────────────────────────────────────────────

interface CommandHighlight {
  readonly defaultValue: string | undefined;
  readonly highlight: (value: string) => void;
}

/** Moves the highlight of a `Command`, and is `null` in one whose `value` the app holds. */
const CommandHighlightContext = createContext<CommandHighlight | null>(null);

// ── Component: Command ───────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface CommandProps extends ComponentProps<typeof CommandPrimitive> {
  /**
   * Whether an item under the pointer stays without the highlight. A click still picks it.
   *
   * @defaultValue false
   */
  disablePointerSelection?: boolean;
  /**
   * Whether the arrow keys go from the last item to the first one, and back.
   *
   * @defaultValue false
   */
  loop?: boolean;
  /**
   * Whether it filters and sorts the items by what is typed. With `false`, your app renders only the items that match.
   *
   * @defaultValue true
   */
  shouldFilter?: boolean;
  /**
   * Whether `Ctrl` with `N` or `J`, and with `P` or `K`, moves the highlight as the arrow keys do.
   *
   * @defaultValue true
   */
  vimBindings?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function Command({ className, defaultValue, onKeyDown, ref, value, ...props }: CommandProps): JSX.Element {
  const composedRef = useComposedRefs(ref, keepCommandHighlight);
  const [nextValue, setNextValue] = useState<string>();
  const shownValue = value ?? nextValue;
  const isControlled = value !== undefined;
  const context = useMemo<CommandHighlight | null>(
    () =>
      isControlled
        ? null
        : {
            defaultValue,
            // `cmdk` keeps a `value` it is given for one render, and then moves the highlight itself again.
            highlight: (next) => {
              flushSync(() => {
                setNextValue(next);
              });
              setNextValue(undefined);
            },
          },
    [defaultValue, isControlled],
  );

  return (
    <CommandHighlightContext value={context}>
      <CommandPrimitive
        ref={composedRef}
        className={cn(
          "flex size-full flex-col overflow-hidden rounded-xl! bg-popover p-1 text-popover-foreground",
          className,
        )}
        data-slot="command"
        {...props}
        // `cmdk` calls this before it takes the key itself.
        onKeyDown={composeEventHandlers(onKeyDown, limitEnterToItem)}
        {...(defaultValue !== undefined && { defaultValue })}
        {...(shownValue !== undefined && { value: shownValue })}
      />
    </CommandHighlightContext>
  );
}

// ── Component: CommandDialog ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface CommandDialogProps extends ComponentProps<typeof Dialog> {
  className?: string | undefined;
  /**
   * The accessible name of the close button `showCloseButton` adds.
   *
   * @defaultValue `"Close"`
   */
  closeLabel?: string | undefined;
  /**
   * What a screen reader says after the name of the dialog; nothing shows it.
   *
   * @defaultValue `"Search for a command to run..."`
   */
  description?: string;
  /**
   * Whether to draw the icon close button at the top end.
   *
   * @defaultValue false
   */
  showCloseButton?: boolean;
  /**
   * The accessible name of the dialog; nothing shows it.
   *
   * @defaultValue `"Command Palette"`
   */
  title?: string;
}

/**
 * @since 0.3.16-canary.0
 */
function CommandDialog({
  children,
  className,
  closeLabel,
  description = "Search for a command to run...",
  showCloseButton = false,
  title = "Command Palette",
  ...props
}: CommandDialogProps): JSX.Element {
  return (
    <Dialog data-slot="command-dialog" {...props}>
      <DialogContent
        className={cn("top-1/3 max-h-[calc(200dvh/3-1rem)] translate-y-0 overflow-hidden rounded-xl p-0", className)}
        closeLabel={closeLabel}
        data-slot="command-dialog-content"
        showCloseButton={showCloseButton}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

// ── Component: CommandInput ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type CommandInputProps = ComponentProps<typeof CommandPrimitive.Input>;

/**
 * @since 0.3.16-canary.0
 */
function CommandInput({ className, ...props }: CommandInputProps): JSX.Element {
  return (
    <div className="p-1 pb-0" data-slot="command-input-wrapper">
      <InputGroup className="h-8! rounded-lg! border-input/30 bg-input/30 shadow-none! has-[[data-slot=command-input]:disabled]:bg-input/50 *:data-[slot=input-group-addon]:ps-2! dark:has-[[data-slot=command-input]:disabled]:bg-input/80">
        <CommandPrimitive.Input
          className={cn(
            "w-full text-sm outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
          data-slot="command-input"
          {...props}
        />
        <InputGroupAddon>
          <SearchIcon className="size-4 shrink-0 opacity-50" />
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
}

// ── Component: CommandList ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type CommandListProps = ComponentProps<typeof CommandPrimitive.List>;

/**
 * @since 0.3.16-canary.0
 */
function CommandList({ className, ref, ...props }: CommandListProps): JSX.Element {
  const listRef = useRef<HTMLDivElement>(null);
  const composedRef = useComposedRefs(ref, listRef);

  useHighlightedItem(listRef);

  return (
    <CommandPrimitive.List
      ref={composedRef}
      className={cn("max-h-72 scroll-py-1 scrollbar-none overflow-x-hidden overflow-y-auto outline-none", className)}
      data-slot="command-list"
      {...props}
    />
  );
}

// ── Component: CommandEmpty ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type CommandEmptyProps = ComponentProps<typeof CommandPrimitive.Empty>;

/**
 * @since 0.3.16-canary.0
 */
function CommandEmpty({ className, ...props }: CommandEmptyProps): JSX.Element {
  return (
    <CommandPrimitive.Empty
      className={cn("py-6 text-center text-sm", className)}
      data-slot="command-empty"
      {...props}
    />
  );
}

// ── Component: CommandGroup ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type CommandGroupProps = ComponentProps<typeof CommandPrimitive.Group>;

/**
 * @since 0.3.16-canary.0
 */
function CommandGroup({ className, ...props }: CommandGroupProps): JSX.Element {
  return (
    <CommandPrimitive.Group
      className={cn(
        "overflow-hidden p-1 text-foreground **:[[cmdk-group-heading]]:px-2 **:[[cmdk-group-heading]]:py-1.5 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:font-medium **:[[cmdk-group-heading]]:text-muted-foreground",
        className,
      )}
      data-slot="command-group"
      {...props}
    />
  );
}

// ── Component: CommandSeparator ──────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type CommandSeparatorProps = ComponentProps<typeof CommandPrimitive.Separator>;

/**
 * @since 0.3.16-canary.0
 */
function CommandSeparator({ className, ...props }: CommandSeparatorProps): JSX.Element {
  return (
    <CommandPrimitive.Separator
      aria-hidden
      className={cn("-mx-1 h-px w-auto bg-border", className)}
      data-slot="command-separator"
      {...props}
    />
  );
}

// ── Component: CommandItem ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface CommandItemProps extends ComponentProps<typeof CommandPrimitive.Item> {
  /**
   * Whether it is out of use: grayed, and passed over by clicks and by the keyboard.
   *
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * Whether it stays in the list whatever is typed.
   *
   * @defaultValue false
   */
  forceMount?: boolean;
  /**
   * Other words that find the item, such as `settings` for Preferences.
   */
  keywords?: Array<string>;
  /**
   * Called with the `value` of the item when it is picked, by a click or Enter.
   */
  onSelect?: (value: string) => void;
  /**
   * What typing is matched with and `onSelect` is called with. When left out, it is the text of the item, so set one when
   * that text changes or when two items read the same.
   */
  value?: string;
}

/**
 * @since 0.3.16-canary.0
 */
function CommandItem({ children, className, ...props }: CommandItemProps): JSX.Element {
  return (
    <CommandPrimitive.Item
      className={cn(
        "group/command-item relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none in-data-[slot=dialog-content]:rounded-lg! data-selected:bg-muted data-selected:text-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-selected:**:[svg]:text-foreground",
        className,
      )}
      data-slot="command-item"
      {...props}
    >
      {children}
      <CheckIcon className="ms-auto opacity-0 group-has-data-[slot=command-shortcut]/command-item:hidden group-data-checked/command-item:opacity-100" />
    </CommandPrimitive.Item>
  );
}

// ── Component: CommandLoading ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type CommandLoadingProps = ComponentProps<typeof CommandPrimitive.Loading>;

/**
 * @since 0.3.16-canary.0
 */
function CommandLoading({ className, ...props }: CommandLoadingProps): JSX.Element {
  return (
    <CommandPrimitive.Loading
      className={cn("flex justify-center p-2", className)}
      data-slot="command-loading"
      {...props}
    />
  );
}

// ── Component: CommandShortcut ───────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type CommandShortcutProps = ComponentProps<"span">;

/**
 * @since 0.3.16-canary.0
 */
function CommandShortcut({ className, ...props }: CommandShortcutProps): JSX.Element {
  return (
    <span
      className={cn(
        "ms-auto text-xs tracking-widest text-muted-foreground group-data-selected/command-item:text-foreground",
        className,
      )}
      data-slot="command-shortcut"
      {...props}
    />
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** What Enter presses while it has the focus. In a field, the app's own too, Enter picks the highlighted item. */
const PRESSED_BY_ENTER = 'a[href], button, input:is([type="button"], [type="reset"], [type="submit"]), summary';

/**
 * Keeps `cmdk` from picking the highlighted item with an Enter that presses a button or a link, or that is held down
 */
function limitEnterToItem(event: KeyboardEvent<HTMLElement>): void {
  // A press that moves the focus to the field, as a button beside it can, would go on there while the key is down.
  if (event.key === "Enter" && (event.repeat || (event.target as Element).matches(PRESSED_BY_ENTER))) {
    // Said of React's event alone, which `cmdk` asks. The browser goes by its own, so it still presses the control.
    event.defaultPrevented = true;
  }
}

/** What was typed, and what the list has shown for it so far. */
interface ShownSearch {
  firstValue?: string | null | undefined;
  /** Whether the first item is to have the highlight: after a letter, until a key or the pointer moves it on. */
  isFirstDue: boolean;
  readonly search: string;
}

/**
 * Names the highlighted item to the input and keeps it in view, both of which `cmdk` does before React has drawn it
 */
function useHighlightedItem(listRef: RefObject<HTMLElement | null>): void {
  const context = use(CommandHighlightContext);
  const search = useCommandState((state) => state.search);
  const value = useCommandState((state) => state.value);
  const lastSearchRef = useRef<ShownSearch>({ isFirstDue: search !== "", search });

  // `cmdk` highlights the first item as a letter is typed, which is one of the old list where the app shows the new one
  // later. Of several items that go at once, it looks only at the last to see whether the highlighted one is gone.
  const highlightFirst = useEffectEvent((list: Element, isDue: boolean): void => {
    const nextValue = getFirstItem(list)?.getAttribute("data-value");

    if (context && nextValue && (isDue || value !== (context.defaultValue ?? ""))) {
      context.highlight(nextValue);
    }
  });
  const isLeftToApp = useEffectEvent(() => context === null);

  // The effects of the list run before those of `cmdk`'s root, which scroll the page on mount and after each letter.
  useLayoutEffect(() => {
    const list = listRef.current;
    const root = list?.closest("[cmdk-root]");

    if (!list || !root) {
      return;
    }

    if (lastSearchRef.current.search !== search) {
      lastSearchRef.current = { isFirstDue: true, search };
    }

    const shown = lastSearchRef.current;
    const release = holdScroll(list);
    let isScrollDue = true;

    const settle = (): void => {
      const item = list.isConnected ? getHighlightedItem(list) : null;
      const first = getFirstItem(list);
      const firstValue = first?.getAttribute("data-value");

      // With the same first item as before, it was a key or the pointer that took the highlight from it.
      shown.isFirstDue &&= item === first || firstValue !== shown.firstValue;
      shown.firstValue = firstValue;

      const isDue = shown.isFirstDue && item !== first && !isLeftToApp();

      setActiveDescendant(list, item);
      setActiveDescendant(root.querySelector("[cmdk-input]"), item);

      if (item === null || isDue) {
        isScrollDue = true;
        highlightFirst(list, isDue);
      } else {
        release();

        if (isScrollDue) {
          scrollInside(root, item);
          isScrollDue = false;
        }
      }
    };

    // An item that the pointer highlights is under it, and must stay there.
    const handleUse = (event: Event): void => {
      release();
      isScrollDue = event.type === "keydown";
    };

    const observer = new MutationObserver(settle);

    observer.observe(root, {
      attributeFilter: ["aria-activedescendant", "aria-selected"],
      childList: true,
      subtree: true,
    });
    root.addEventListener("keydown", handleUse, true);
    root.addEventListener("pointermove", handleUse, true);
    queueMicrotask(settle);

    return () => {
      release();
      observer.disconnect();
      root.removeEventListener("keydown", handleUse, true);
      root.removeEventListener("pointermove", handleUse, true);
      // The input may stay when the list goes.
      queueMicrotask(settle);
    };
  }, [listRef, search]);
}

function getHighlightedItem(list: Element): HTMLElement | null {
  return list.querySelector<HTMLElement>('[cmdk-item][aria-selected="true"]');
}

function getFirstItem(list: Element): Element | null {
  return list.querySelector('[cmdk-item]:not([aria-disabled="true"])');
}

/**
 * Lets no item and no heading scroll into view until the returned function is called
 */
function holdScroll(list: Element): () => void {
  const held = [...list.querySelectorAll<HTMLElement>("[cmdk-item], [cmdk-group-heading]")];

  for (const element of held) {
    element.scrollIntoView = (options) => {
      // `cmdk` asks for the highlighted item only, so with none it is the app that asks.
      if (getHighlightedItem(list) === null) {
        Reflect.deleteProperty(element, "scrollIntoView");
        element.scrollIntoView(options);
      }
    };
  }

  return () => {
    for (const element of held.splice(0)) {
      Reflect.deleteProperty(element, "scrollIntoView");
    }
  };
}

/**
 * Scrolls to the item, and to the heading above it, as `scrollIntoView` does, but nothing outside `root`
 */
function scrollInside(root: Element, item: HTMLElement): void {
  const isFirst = item.parentElement?.firstElementChild === item;
  const heading = isFirst ? item.closest("[cmdk-group]")?.querySelector("[cmdk-group-heading]") : null;

  for (const target of [heading, item]) {
    for (let box = target?.parentElement; target && box && box !== root; box = box.parentElement) {
      const { scrollPaddingBottom, scrollPaddingTop } = getComputedStyle(box);
      const { bottom, height, top } = box.getBoundingClientRect();
      const area = target.getBoundingClientRect();
      const above = area.top - top - (Number.parseFloat(scrollPaddingTop) || 0);
      const below = area.bottom - bottom + (Number.parseFloat(scrollPaddingBottom) || 0);

      // A popover that opens is drawn smaller than it is.
      box.scrollTop += (above < 0 ? above : Math.max(below, 0)) / (height / box.offsetHeight || 1);
    }
  }
}

/**
 * Says which item is highlighted, and writes nothing that is there already, since each write is observed
 */
function setActiveDescendant(element: Element | null, item: Element | null): void {
  if (item === null) {
    element?.removeAttribute("aria-activedescendant");
  } else if (element?.getAttribute("aria-activedescendant") !== item.id) {
    element?.setAttribute("aria-activedescendant", item.id);
  }
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandLoading,
  CommandSeparator,
  CommandShortcut,
};
export type {
  CommandDialogProps,
  CommandEmptyProps,
  CommandGroupProps,
  CommandInputProps,
  CommandItemProps,
  CommandListProps,
  CommandLoadingProps,
  CommandProps,
  CommandSeparatorProps,
  CommandShortcutProps,
};
