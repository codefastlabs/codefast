import * as Slot from "radix-ui/slot";
import type { ComponentProps, JSX } from "react";

import { cn } from "#lib/utils";
import type { BubbleReactionsVariants, BubbleVariants } from "#variants/bubble";
import { bubbleReactionsVariants, bubbleVariants } from "#variants/bubble";

// ── Component: BubbleGroup ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * Vertical stack of consecutive bubbles from one author.
 *
 * @since 0.5.0-canary.3
 */
type BubbleGroupProps = ComponentProps<"div">;

/**
 * @since 0.5.0-canary.3
 */
function BubbleGroup({ className, ...props }: BubbleGroupProps): JSX.Element {
  return (
    <div
      // A bubble takes a share of this box. A message at the end shrinks its parts, so the box asks for the whole column.
      className={cn(
        "flex min-w-0 flex-col gap-2 group-data-[align=end]/message:w-full group-data-[align=end]/message:items-end",
        className,
      )}
      data-slot="bubble-group"
      {...props}
    />
  );
}

// ── Component: Bubble ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Chat bubble wrapper. `variant` colors the content; `align` sets the side.
 *
 * @since 0.5.0-canary.3
 */
interface BubbleProps extends ComponentProps<"div">, BubbleVariants {
  /**
   * The side of its column the bubble sits on. In a `Message` with `align="end"` it is at the end already.
   *
   * @defaultValue `"start"`
   */
  align?: "start" | "end";
  /**
   * The colors of the bubble; `ghost` has no background and takes the full width.
   *
   * @defaultValue `"default"`
   */
  variant?: BubbleVariants["variant"];
}

/**
 * @since 0.5.0-canary.3
 */
function Bubble({ align = "start", className, variant = "default", ...props }: BubbleProps): JSX.Element {
  return (
    <div
      className={bubbleVariants({ className, variant })}
      data-align={align}
      data-slot="bubble"
      data-variant={variant}
      {...props}
    />
  );
}

// ── Component: BubbleContent ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * The bubble's colored surface; render as a button/link with `asChild`.
 *
 * @since 0.5.0-canary.3
 */
interface BubbleContentProps extends ComponentProps<"div"> {
  /**
   * Makes the bubble out of the one child, such as a button or a link, instead of rendering a `div`.
   *
   * @defaultValue false
   */
  asChild?: boolean;
}

/**
 * @since 0.5.0-canary.3
 */
function BubbleContent({ asChild = false, className, ...props }: BubbleContentProps): JSX.Element {
  const Component = asChild ? Slot.Root : "div";

  return (
    <Component
      className={cn(
        "w-fit max-w-full min-w-0 overflow-hidden rounded-xl border border-transparent px-3 py-2 text-sm leading-relaxed wrap-break-word group-data-[align=end]/bubble:self-end [button]:text-start [button,a]:transition-colors [button,a]:outline-none [button,a]:focus-visible:outline-2 [button,a]:focus-visible:outline-offset-2 [button,a]:focus-visible:outline-ring [button,a]:focus-visible:outline-solid",
        className,
      )}
      data-slot="bubble-content"
      {...props}
    />
  );
}

// ── Component: BubbleReactions ───────────────────────────────────────────────────────────────────────────────────────

/**
 * Reaction pill overlapping a bubble corner.
 *
 * @since 0.5.0-canary.3
 */
interface BubbleReactionsProps extends ComponentProps<"div">, BubbleReactionsVariants {
  /**
   * The corner the reactions sit at, on the edge that `side` names.
   *
   * @defaultValue `"end"`
   */
  align?: BubbleReactionsVariants["align"];
  /**
   * The edge of the bubble the reactions sit on.
   *
   * @defaultValue `"bottom"`
   */
  side?: BubbleReactionsVariants["side"];
}

/**
 * @since 0.5.0-canary.3
 */
function BubbleReactions({ align = "end", className, side = "bottom", ...props }: BubbleReactionsProps): JSX.Element {
  return (
    <div
      className={bubbleReactionsVariants({ align, className, side })}
      data-align={align}
      data-side={side}
      data-slot="bubble-reactions"
      {...props}
    />
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { Bubble, BubbleContent, BubbleGroup, BubbleReactions };
export type { BubbleContentProps, BubbleGroupProps, BubbleProps, BubbleReactionsProps };
