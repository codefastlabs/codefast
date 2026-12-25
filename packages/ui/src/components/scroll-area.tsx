import { Context } from "radix-ui/internal";
import * as ScrollAreaPrimitive from "radix-ui/scroll-area";
import type { ComponentProps, JSX } from "react";

import { useScrollTabStop } from "#hooks/use-scroll-tab-stop";
import { cn } from "#lib/utils";
import type { ScrollAreaScrollbarVariants } from "#variants/scroll-area";
import { scrollAreaScrollbarVariants } from "#variants/scroll-area";

// ── Context: ScrollArea ──────────────────────────────────────────────────────────────────────────────────────────────

const SCROLL_AREA_NAME = "ScrollArea";

// A type alias, since an interface cannot extend the type parameter `P` it scopes.
type ScopedProps<P> = P & { __scopeScrollArea?: Context.Scope };

const [createScrollAreaContext] = Context.createContextScope(SCROLL_AREA_NAME);

type ScrollAreaContextValue = Pick<ScrollAreaScrollbarVariants, "size">;

const [ScrollAreaContextProvider, useScrollAreaContext] =
  createScrollAreaContext<ScrollAreaContextValue>(SCROLL_AREA_NAME);

// ── Component: ScrollArea ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ScrollAreaProps extends ScopedProps<ComponentProps<typeof ScrollAreaPrimitive.Root>>, ScrollAreaContextValue {
  /**
   * What a screen reader calls the area when Tab stops at it. With a name, the part that scrolls is a `region`.
   */
  "aria-label"?: string | undefined;
  /**
   * The id of an element that names the area, such as the heading above it, in place of `aria-label`.
   */
  "aria-labelledby"?: string | undefined;
  /**
   * The reading direction, which puts the vertical scrollbar at the end of the line; without it, the
   * `DirectionProvider` above decides.
   */
  dir?: ComponentProps<typeof ScrollAreaPrimitive.Root>["dir"];
  /**
   * How many milliseconds the scrollbars stay after the pointer leaves or the scrolling stops, when `type` is `hover` or
   * `scroll`.
   *
   * @defaultValue 600
   */
  scrollHideDelay?: ComponentProps<typeof ScrollAreaPrimitive.Root>["scrollHideDelay"];
  /**
   * When the scrollbars show: while the pointer is over the area (`hover`), while it scrolls (`scroll`), as long as
   * the content overflows (`auto`), or `always`.
   *
   * @defaultValue `"hover"`
   */
  type?: ComponentProps<typeof ScrollAreaPrimitive.Root>["type"];
}

/**
 * @since 0.3.16-canary.0
 */
function ScrollArea({
  "aria-describedby": ariaDescribedby,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  __scopeScrollArea,
  children,
  className,
  role,
  size,
  tabIndex,
  ...props
}: ScrollAreaProps): JSX.Element {
  const tabStop = useScrollTabStop<HTMLDivElement>();
  const isNamed = ariaLabel !== undefined || ariaLabelledby !== undefined;

  return (
    <ScrollAreaContextProvider scope={__scopeScrollArea} size={size}>
      {/* A flex column shrinks the viewport to a max height, which a percentage height does not see. */}
      <ScrollAreaPrimitive.Root className={cn("relative flex flex-col", className)} data-slot="scroll-area" {...props}>
        <ScrollAreaPrimitive.Viewport
          ref={tabStop.ref}
          aria-describedby={ariaDescribedby}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          className="size-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
          data-slot="scroll-area-viewport"
          role={role ?? (isNamed ? "region" : undefined)}
          tabIndex={tabIndex ?? tabStop.tabIndex}
        >
          {children}
        </ScrollAreaPrimitive.Viewport>
        <ScrollAreaScrollbar orientation="vertical" />
        <ScrollAreaScrollbar orientation="horizontal" />
        <ScrollAreaPrimitive.Corner />
      </ScrollAreaPrimitive.Root>
    </ScrollAreaContextProvider>
  );
}

// ── Component: ScrollAreaScrollbar ───────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type ScrollAreaScrollbarProps = ScopedProps<ComponentProps<typeof ScrollAreaPrimitive.Scrollbar>>;

/**
 * @since 0.3.16-canary.0
 */
function ScrollAreaScrollbar({
  __scopeScrollArea,
  className,
  orientation,
  ...props
}: ScrollAreaScrollbarProps): JSX.Element {
  const { size } = useScrollAreaContext(SCROLL_AREA_NAME, __scopeScrollArea);

  return (
    <ScrollAreaPrimitive.Scrollbar
      className={scrollAreaScrollbarVariants({ className, orientation, size })}
      data-orientation={orientation}
      data-slot="scroll-area-scrollbar"
      {...(orientation === undefined ? {} : { orientation })}
      {...props}
    >
      <ScrollAreaPrimitive.ScrollAreaThumb
        className="relative flex-1 rounded-full bg-border"
        data-slot="scroll-area-thumb"
      />
    </ScrollAreaPrimitive.Scrollbar>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { ScrollArea, ScrollAreaScrollbar };
export type { ScrollAreaProps, ScrollAreaScrollbarProps };
