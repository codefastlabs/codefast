import type { ComponentProps, JSX } from "react";
import * as ResizablePrimitive from "react-resizable-panels";

import { cn } from "#lib/utils";

// ── Component: ResizableGroup ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type ResizableGroupProps = ComponentProps<typeof ResizablePrimitive.Group>;

/**
 * Lays out panels, side by side or stacked, with separators between them to drag.
 * It fills its parent, so the parent sets its size: the library writes its own width and height inline.
 *
 * @since 0.3.16-canary.0
 */
function ResizableGroup({ className, ...props }: ResizableGroupProps): JSX.Element {
  return (
    <ResizablePrimitive.Group
      className={cn("flex h-full w-full aria-[orientation=vertical]:flex-col", className)}
      data-slot="resizable-group"
      {...props}
    />
  );
}

// ── Component: ResizablePanel ────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ResizablePanelProps extends ComponentProps<typeof ResizablePrimitive.Panel> {
  /**
   * A ref with the panel's `collapse`, `expand`, `isCollapsed`, `getSize` and `resize`, for a control outside the panel.
   * `usePanelRef` makes one.
   */
  panelRef?: ComponentProps<typeof ResizablePrimitive.Panel>["panelRef"];
}

/**
 * @since 0.3.16-canary.0
 */
function ResizablePanel({ ...props }: ResizablePanelProps): JSX.Element {
  return <ResizablePrimitive.Panel data-slot="resizable-panel" {...props} />;
}

// ── Component: ResizableSeparator ────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ResizableSeparatorProps extends ComponentProps<typeof ResizablePrimitive.Separator> {
  /**
   * Draws a grip on the line, to show that it can be dragged.
   *
   * @defaultValue false
   */
  withHandle?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function ResizableSeparator({ className, withHandle, ...props }: ResizableSeparatorProps): JSX.Element {
  return (
    <ResizablePrimitive.Separator
      className={cn(
        "relative flex w-px items-center justify-center bg-border outline-none after:absolute after:inset-y-0 after:inset-s-1/2 after:w-1 after:-translate-x-1/2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full aria-[orientation=horizontal]:after:inset-s-0 aria-[orientation=horizontal]:after:h-1 aria-[orientation=horizontal]:after:w-full aria-[orientation=horizontal]:after:translate-x-0 aria-[orientation=horizontal]:after:-translate-y-1/2 rtl:after:translate-x-1/2 rtl:aria-[orientation=horizontal]:after:translate-x-0 [&[aria-orientation=horizontal]>div]:rotate-90",
        className,
      )}
      data-slot="resizable-separator"
      {...props}
    >
      {withHandle ? <div className="z-10 flex h-6 w-1 shrink-0 rounded-lg bg-border" /> : null}
    </ResizablePrimitive.Separator>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { useGroupCallbackRef, useGroupRef, usePanelCallbackRef, usePanelRef } from "react-resizable-panels";
export { ResizableGroup, ResizablePanel, ResizableSeparator };
export type { ResizableGroupProps, ResizablePanelProps, ResizableSeparatorProps };
