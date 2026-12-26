import { useAppearance } from "@codefast/theme";
import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from "lucide-react";
import type { CSSProperties, JSX } from "react";
import type { ToasterProps as SonnerToasterProps } from "sonner";
import { Toaster as Sonner } from "sonner";

// ── Component: Sonner ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ToasterProps extends SonnerToasterProps {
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
   * How many toasts show at once.
   *
   * @defaultValue 3
   */
  visibleToasts?: number;
}

/**
 * Renders the toast region in the color scheme resolved by the enclosing `AppearanceProvider`.
 *
 * @since 0.3.16-canary.0
 */
function Toaster({ icons, style, ...props }: ToasterProps): JSX.Element {
  const { colorScheme } = useAppearance();

  return (
    <Sonner
      className="toaster group"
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
        classNames: {
          toast: "rounded-2xl",
        },
      }}
      {...props}
    />
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { toast, useSonner } from "sonner";
export { Toaster };
export type { ToasterProps };
