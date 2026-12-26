import { useAppearance } from "@codefast/theme";
import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from "lucide-react";
import { DismissableLayer, FocusScope } from "radix-ui/internal";
import type { CSSProperties, JSX, RefObject } from "react";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { ToasterProps as SonnerToasterProps } from "sonner";
import { Toaster as Sonner } from "sonner";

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
 * Renders the toast region in the color scheme resolved by the enclosing `AppearanceProvider`.
 *
 * @since 0.3.16-canary.0
 */
function Toaster({ className, icons, style, toastOptions, ...props }: ToasterProps): JSX.Element {
  const { colorScheme } = useAppearance();
  const regionRef = useRef<HTMLElement>(null);

  return (
    <>
      {/* A press on a toast is not outside the dialog, popover or menu that is open under it. */}
      <DismissableLayer.Branch asChild>
        <Sonner
          ref={regionRef}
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
          theme={colorScheme}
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
      <ToastFocusPass regionRef={regionRef} />
    </>
  );
}

// ── Component: ToastFocusPass ────────────────────────────────────────────────────────────────────────────────────────

/** What Radix has in the page while a layer is open. A popover that is not modal mounts no guard. */
const OPEN_LAYER_SELECTOR = "[data-radix-focus-guard], [data-radix-popper-content-wrapper]";

interface ToastFocusPassProps {
  regionRef: RefObject<HTMLElement | null>;
}

/**
 * Lets the focus into the toasts over a modal dialog, whose focus trap takes it back from everything outside.
 *
 * @remarks
 * Radix pauses a trap while another focus scope is mounted, so this mounts an empty one for as long as the focus is in
 * the toasts.
 */
function ToastFocusPass({ regionRef }: ToastFocusPassProps): JSX.Element | null {
  const [isTrapPaused, setIsTrapPaused] = useState(false);

  useEffect(() => {
    const region = regionRef.current;

    if (region === null) {
      return;
    }

    // Sonner gives the focus back to what had it before, once it is out of the toasts.
    const leave = (): void => {
      const focused = document.activeElement;

      if (focused instanceof HTMLElement && region.contains(focused)) {
        focused.blur();
      }
    };

    const handleFocus = (event: FocusEvent): void => {
      const next = event.type === "focusout" ? event.relatedTarget : event.target;

      if (region.contains(next as Node | null) && document.querySelector(OPEN_LAYER_SELECTOR)) {
        // At once: the trap gets this very event next.
        flushSync(() => {
          setIsTrapPaused(true);
        });
      } else {
        setIsTrapPaused(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape" && region.contains(document.activeElement)) {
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

    const observer = new MutationObserver(() => {
      // Sonner sees to the last toast only.
      if (document.activeElement?.closest("[data-removed=true]")) {
        leave();
      }
    });

    // On the window, to come before the dialog and its trap, which listen on the document.
    window.addEventListener("focusin", handleFocus, { capture: true });
    window.addEventListener("focusout", handleFocus, { capture: true });
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    window.addEventListener("mousedown", handleMouseDown, { capture: true });
    observer.observe(region, { attributeFilter: ["data-removed"], subtree: true });

    return () => {
      window.removeEventListener("focusin", handleFocus, { capture: true });
      window.removeEventListener("focusout", handleFocus, { capture: true });
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      window.removeEventListener("mousedown", handleMouseDown, { capture: true });
      observer.disconnect();
    };
  }, [regionRef]);

  return isTrapPaused ? (
    // The highest layer gets Escape, so an `onEscapeKeyDown` on the dialog does not run for the toasts.
    <DismissableLayer.Root asChild>
      <FocusScope.Root hidden onMountAutoFocus={preventDefault} onUnmountAutoFocus={preventDefault} />
    </DismissableLayer.Root>
  ) : null;
}

function preventDefault(event: Event): void {
  event.preventDefault();
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { toast, useSonner } from "sonner";
export { Toaster };
export type { ToasterProps };
