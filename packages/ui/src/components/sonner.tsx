import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from "lucide-react";
import { DismissableLayer, FocusScope } from "radix-ui/internal";
import type { CSSProperties, JSX } from "react";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import type { ToasterProps as SonnerToasterProps } from "sonner";
import { Toaster as Sonner } from "sonner";

import type { FocusableElement } from "#lib/focusable";
import { isFocusable } from "#lib/focusable";
import { cn } from "#lib/utils";

// ── Component: Sonner ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ToasterProps extends SonnerToasterProps {
  /**
   * Classes for the list of toasts, added to its own.
   */
  className?: string;
  /**
   * Whether every toast has a close button.
   *
   * @defaultValue false
   */
  closeButton?: boolean;
  /**
   * The reading direction of the toasts; without it, or with `auto`, the direction of the `html` element decides.
   */
  dir?: "auto" | "ltr" | "rtl";
  /**
   * How many milliseconds a toast stays; `Infinity` keeps it until it is closed.
   *
   * @defaultValue 4000
   */
  duration?: number;
  /**
   * Whether the toasts show below each other instead of stacked.
   *
   * @defaultValue false
   */
  expand?: boolean;
  /**
   * An icon for a kind of toast, such as `success`; a kind left out keeps its own.
   */
  icons?: NonNullable<SonnerToasterProps["icons"]>;
  /**
   * The corner or the edge the toasts come in at.
   *
   * @defaultValue `"bottom-right"`
   */
  position?: "bottom-center" | "bottom-left" | "bottom-right" | "top-center" | "top-left" | "top-right";
  /**
   * Whether the success, info, warning and error toasts take Sonner's own colors.
   *
   * @defaultValue false
   */
  richColors?: boolean;
  /**
   * Styles of the toast region, added to the theme's; `--normal-bg`, `--normal-border`, `--normal-text` and
   * `--border-radius` each replace one of them.
   */
  style?: CSSProperties;
  /**
   * Whether Sonner's own colors are the ones for light or for dark; without it, the class `dark` around the toasts
   * decides.
   */
  theme?: "dark" | "light" | "system";
  /**
   * What each toast takes when it does not say so itself, such as a `duration`; the `classNames` add to the theme's.
   */
  toastOptions?: NonNullable<SonnerToasterProps["toastOptions"]>;
  /**
   * How many toasts show at once.
   *
   * @defaultValue 3
   */
  visibleToasts?: number;
}

/** Sonner's own ring is black, which does not show on a dark toast. Its stylesheet is in no layer, hence the `!`. */
const FOCUS_RING =
  "focus-visible:outline-2! focus-visible:outline-offset-2! focus-visible:outline-ring! focus-visible:outline-solid!";

/**
 * Renders the toast region. Under the class `dark` the toasts are dark, as every other component is.
 *
 * @since 0.3.16-canary.0
 */
function Toaster({ className, icons, style, theme, toastOptions, ...props }: ToasterProps): JSX.Element {
  const [region, setRegion] = useState<HTMLElement | null>(null);
  const isDark = useIsDark(region);

  return (
    <>
      {/* A press on a toast is not outside the dialog, popover or menu that is open under it. */}
      <DismissableLayer.Branch asChild>
        <Sonner
          ref={setRegion}
          className={cn("toaster group pointer-events-auto", className)}
          icons={{
            error: <OctagonXIcon className="size-4" />,
            info: <InfoIcon className="size-4" />,
            loading: <Loader2Icon className="size-4 animate-spin" />,
            success: <CircleCheckIcon className="size-4" />,
            warning: <TriangleAlertIcon className="size-4" />,
            ...icons,
          }}
          style={
            {
              "--border-radius": "var(--radius)",
              "--normal-bg": "var(--popover)",
              "--normal-border": "var(--border)",
              "--normal-text": "var(--popover-foreground)",
              ...style,
            } as CSSProperties
          }
          theme={theme ?? (isDark ? "dark" : "light")}
          toastOptions={{
            ...toastOptions,
            classNames: {
              ...toastOptions?.classNames,
              actionButton: cn(FOCUS_RING, toastOptions?.classNames?.actionButton),
              cancelButton: cn(FOCUS_RING, toastOptions?.classNames?.cancelButton),
              closeButton: cn(FOCUS_RING, toastOptions?.classNames?.closeButton),
              toast: cn(FOCUS_RING, toastOptions?.classNames?.toast),
            },
          }}
          {...props}
        />
      </DismissableLayer.Branch>
      <ToastFocusPass region={region} />
    </>
  );
}

// ── Component: ToastFocusPass ────────────────────────────────────────────────────────────────────────────────────────

/** What Radix has in the page while a layer is open. A popover that is not modal mounts no guard. */
const OPEN_LAYER_SELECTOR = "[data-radix-focus-guard], [data-radix-popper-content-wrapper]";

/** What a modal layer keeps the focus from: the page behind it, and the guards around both. */
const BEHIND_MODAL_SELECTOR = "[aria-hidden=true], [data-radix-focus-guard]";

interface ToastFocusPassProps {
  region: HTMLElement | null;
}

/**
 * Lets the focus into the toasts over a modal dialog, whose focus trap takes it back from everything outside, and sees
 * it out of them.
 *
 * @remarks
 * Radix pauses a trap while another focus scope is mounted, so this mounts an empty one for as long as the focus is in
 * the toasts.
 */
function ToastFocusPass({ region }: ToastFocusPassProps): JSX.Element | null {
  const [isTrapPaused, setIsTrapPaused] = useState(false);

  useEffect(() => {
    const page = region?.ownerDocument;
    const view = page?.defaultView;

    if (!region || !view) {
      return;
    }

    // Sonner gives the focus back to what had it before, once it is out of the toasts.
    const leave = (): void => {
      const focused = page.activeElement;

      if (isFocusable(focused) && region.contains(focused)) {
        focused.blur();
      }
    };

    // Where a script sends the focus from the toasts, such as into the dialog that an action opens.
    let destination: FocusableElement | null = null;
    let isTabPressed = false;

    // Sonner sends every focus that leaves back to where it was before, which is right for Tab alone.
    const followScript = ({ relatedTarget, target, type }: FocusEvent): void => {
      const wanted = destination;

      destination = null;

      if (type === "focusin") {
        if (target !== wanted) {
          wanted?.focus({ preventScroll: true });
        }
      } else if (region.contains(target as Node) && !region.contains(relatedTarget as Node | null)) {
        destination = !isTabPressed && isFocusable(relatedTarget) ? relatedTarget : null;
        collapse(region);
      }
    };

    const handleFocus = (event: FocusEvent): void => {
      const next = event.type === "focusout" ? event.relatedTarget : event.target;

      followScript(event);

      if (event.type === "focusin" && region.contains(event.target as Node)) {
        expand(event.target as Element);
      }

      if (region.contains(next as Node | null) && page.querySelector(OPEN_LAYER_SELECTOR)) {
        // At once: the trap gets this very event next.
        flushSync(() => {
          setIsTrapPaused(true);
        });
      } else {
        setIsTrapPaused(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Tab") {
        isTabPressed = true;
        // The browser moves the focus before any timer.
        setTimeout(() => {
          isTabPressed = false;
        });
      }

      if (event.key === "Escape" && region.contains(page.activeElement)) {
        // Else the dialog closes too.
        event.preventDefault();
        // After Sonner's own handler, which collapses the stack only while the focus is in it.
        setTimeout(leave);
      }
    };

    const handleMouseDown = (event: MouseEvent): void => {
      if (!region.contains(event.target as Node)) {
        // Else Sonner takes the focus back from the field that this press is about to give it to.
        leave();
      }
    };

    // On a Mac the menu takes the end of the press, and Sonner stops the time of every toast until it ends.
    const handleContextMenu = (event: MouseEvent): void => {
      event.target?.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    };

    const observer = new MutationObserver(() => {
      // Sonner sees to the last toast only.
      if (page.activeElement?.closest("[data-removed=true]")) {
        leave();
      }
    });

    // On the window, to come before the dialog and its trap, which listen on the document.
    view.addEventListener("focusin", handleFocus, { capture: true });
    view.addEventListener("focusout", handleFocus, { capture: true });
    view.addEventListener("keydown", handleKeyDown, { capture: true });
    view.addEventListener("mousedown", handleMouseDown, { capture: true });
    region.addEventListener("contextmenu", handleContextMenu);
    observer.observe(region, { attributeFilter: ["data-removed"], subtree: true });

    return () => {
      view.removeEventListener("focusin", handleFocus, { capture: true });
      view.removeEventListener("focusout", handleFocus, { capture: true });
      view.removeEventListener("keydown", handleKeyDown, { capture: true });
      view.removeEventListener("mousedown", handleMouseDown, { capture: true });
      region.removeEventListener("contextmenu", handleContextMenu);
      observer.disconnect();
    };
  }, [region]);

  useEffect(() => {
    if (!isTrapPaused) {
      return;
    }

    const page = region?.ownerDocument;

    return () => {
      // Radix gives the trap back in a timer, too late to see the focus go to something it guards.
      setTimeout(() => {
        page?.activeElement
          ?.closest(BEHIND_MODAL_SELECTOR)
          ?.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
      });
    };
  }, [isTrapPaused, region]);

  return isTrapPaused ? (
    // The highest layer gets Escape, so an `onEscapeKeyDown` on the dialog does not run for the toasts.
    <DismissableLayer.Root asChild>
      <FocusScope.Root hidden onMountAutoFocus={preventDefault} onUnmountAutoFocus={preventDefault} />
    </DismissableLayer.Root>
  ) : null;
}

/**
 * Whether an element is dark, by the question that the `dark:` variant asks.
 *
 * @remarks
 * Sonner keeps its dark colors for an attribute, which no stylesheet can set.
 */
function useIsDark(element: Element | null): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const observer = new MutationObserver(onChange);

      for (let around = element; around; around = around.parentElement) {
        observer.observe(around, { attributeFilter: ["class"] });
      }

      return (): void => {
        observer.disconnect();
      };
    },
    [element],
  );

  return useSyncExternalStore(
    subscribe,
    () => element?.matches(".dark, .dark *") ?? false,
    () => false,
  );
}

/** Opens the stack for the keyboard, as Sonner does for the mouse, or a toast could go from under the focus. */
function expand(focused: Element): void {
  if (focused.matches(":focus-visible")) {
    focused.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
  }
}

/** Closes a stack that the keyboard has opened, which Sonner does only on Escape and when the mouse leaves it. */
function collapse(region: HTMLElement): void {
  for (const list of region.children) {
    if (!list.matches(":hover")) {
      list.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: region }));
    }
  }
}

function preventDefault(event: Event): void {
  event.preventDefault();
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { toast, useSonner } from "sonner";
export { Toaster };
export type { ToasterProps };
