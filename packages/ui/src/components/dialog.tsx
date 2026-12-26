import { XIcon } from "lucide-react";
import * as DialogPrimitive from "radix-ui/dialog";
import type { ComponentProps, JSX } from "react";

import { Button } from "#components/button";
import { useScrollTabStop } from "#hooks/use-scroll-tab-stop";
import { AfterMount } from "#lib/after-mount";
import { withFocusReturn } from "#lib/focus-return";
import { behaviorSlot } from "#lib/slot";
import { cn } from "#lib/utils";

// ── Component: Dialog ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DialogProps = ComponentProps<typeof DialogPrimitive.Root>;

/**
 * @since 0.3.16-canary.0
 */
function Dialog({ ...props }: DialogProps): JSX.Element {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

// ── Component: DialogTrigger ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DialogTriggerProps = ComponentProps<typeof DialogPrimitive.Trigger>;

/**
 * @since 0.3.16-canary.0
 */
function DialogTrigger({ ...props }: DialogTriggerProps): JSX.Element {
  return <DialogPrimitive.Trigger {...behaviorSlot("dialog-trigger", props.asChild)} {...props} />;
}

// ── Component: DialogContent ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface DialogContentProps extends ComponentProps<typeof DialogPrimitive.Content> {
  /**
   * The accessible name of the built-in close button.
   *
   * @defaultValue `"Close"`
   */
  closeLabel?: string | undefined;
  /**
   * Called as the dialog closes, before the focus goes back to what opened it. Prevent it to move the focus somewhere
   * else.
   */
  onCloseAutoFocus?: ComponentProps<typeof DialogPrimitive.Content>["onCloseAutoFocus"];
  /**
   * Called when a click or the focus lands outside the dialog, before that closes it. Prevent it to keep the dialog
   * open.
   */
  onInteractOutside?: ComponentProps<typeof DialogPrimitive.Content>["onInteractOutside"];
  /**
   * Whether to draw the icon close button at the top end.
   *
   * @defaultValue true
   */
  showCloseButton?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function DialogContent({
  children,
  className,
  closeLabel = "Close",
  showCloseButton = true,
  ...props
}: DialogContentProps): JSX.Element {
  return (
    <AfterMount>
      <DialogPrimitive.Portal data-slot="dialog-portal">
        <DialogPrimitive.Overlay
          className={
            "fixed inset-0 isolate z-50 bg-black/10 ease-gentle supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:animation-duration-overlay-in data-open:fade-in-0 data-closed:animate-out data-closed:ease-exit data-closed:animation-duration-overlay-out data-closed:fade-out-0"
          }
          data-slot="dialog-overlay"
        />
        <DialogPrimitive.Content
          className={cn(
            "fixed inset-s-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 ease-ui outline-none sm:max-w-sm rtl:translate-x-1/2 data-open:animate-in data-open:animation-duration-overlay-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:ease-exit data-closed:animation-duration-overlay-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className,
          )}
          data-slot="dialog-content"
          {...withFocusReturn(props)}
        >
          {children}
          {showCloseButton ? (
            <DialogPrimitive.Close asChild>
              <Button className="absolute inset-e-2 top-2" size="icon-sm" variant="ghost">
                <XIcon />
                <span className="sr-only">{closeLabel}</span>
              </Button>
            </DialogPrimitive.Close>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </AfterMount>
  );
}

// ── Component: DialogHeader ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DialogHeaderProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function DialogHeader({ className, ...props }: DialogHeaderProps): JSX.Element {
  return <div className={cn("flex shrink-0 flex-col gap-2", className)} data-slot="dialog-header" {...props} />;
}

// ── Component: DialogBody ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Optional scrollable region for long content. When used, the Header and Footer
 * stay pinned (shrink-0) and only this body scrolls; without it, the whole
 * Content scrolls via its own max-height. This is a codefast enhancement over
 * radix-vega, which has no scroll handling for tall dialogs.
 *
 * @since 0.3.16-canary.0
 */
type DialogBodyProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function DialogBody({ className, ref, ...props }: DialogBodyProps): JSX.Element {
  const tabStop = useScrollTabStop(ref);

  return (
    <div
      className={cn(
        "-mx-4 -my-1 min-h-0 flex-1 overflow-y-auto px-4 py-1 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
        className,
      )}
      data-slot="dialog-body"
      {...tabStop}
      {...props}
    />
  );
}

// ── Component: DialogFooter ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface DialogFooterProps extends ComponentProps<"div"> {
  /**
   * The label of the close button `showCloseButton` adds.
   *
   * @defaultValue `"Close"`
   */
  closeLabel?: string | undefined;
  /**
   * Whether to add an outline close button after the footer's children.
   *
   * @defaultValue false
   */
  showCloseButton?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function DialogFooter({
  children,
  className,
  closeLabel = "Close",
  showCloseButton = false,
  ...props
}: DialogFooterProps): JSX.Element {
  return (
    <div
      className={cn(
        "-mx-4 -mb-4 flex shrink-0 flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end",
        className,
      )}
      data-slot="dialog-footer"
      {...props}
    >
      {children}
      {showCloseButton ? (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">{closeLabel}</Button>
        </DialogPrimitive.Close>
      ) : null}
    </div>
  );
}

// ── Component: DialogTitle ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DialogTitleProps = ComponentProps<typeof DialogPrimitive.Title>;

/**
 * @since 0.3.16-canary.0
 */
function DialogTitle({ className, ...props }: DialogTitleProps): JSX.Element {
  return (
    <DialogPrimitive.Title
      className={cn("font-heading text-base leading-none font-medium", className)}
      data-slot="dialog-title"
      {...props}
    />
  );
}

// ── Component: DialogDescription ─────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DialogDescriptionProps = ComponentProps<typeof DialogPrimitive.Description>;

/**
 * @since 0.3.16-canary.0
 */
function DialogDescription({ className, ...props }: DialogDescriptionProps): JSX.Element {
  return (
    <DialogPrimitive.Description
      className={cn(
        "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className,
      )}
      data-slot="dialog-description"
      {...props}
    />
  );
}

// ── Component: DialogClose ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type DialogCloseProps = ComponentProps<typeof DialogPrimitive.Close>;

/**
 * @since 0.3.16-canary.0
 */
function DialogClose({ ...props }: DialogCloseProps): JSX.Element {
  return <DialogPrimitive.Close {...behaviorSlot("dialog-close", props.asChild)} {...props} />;
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
};
export type {
  DialogBodyProps,
  DialogCloseProps,
  DialogContentProps,
  DialogDescriptionProps,
  DialogFooterProps,
  DialogHeaderProps,
  DialogProps,
  DialogTitleProps,
  DialogTriggerProps,
};
