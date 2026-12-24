import { cn } from "@codefast/ui/lib/utils";
import { Hydrate } from "@tanstack/react-start";
import { visible } from "@tanstack/react-start/hydration";
import type { JSX } from "react";
import { Suspense, use, useLayoutEffect, useRef } from "react";

import { demoModule } from "#page-loader";

/**
 * The most a thumbnail scales its demo: a little under its size, so a demo that fits keeps some room around it.
 */
const THUMBNAIL_SCALE = 0.9;

/**
 * The scale that fits a demo of `content` size into a thumbnail of `room` size, never above {@link THUMBNAIL_SCALE}.
 *
 * @since 0.0.1
 */
export function thumbnailScale(
  content: { readonly height: number; readonly width: number },
  room: { readonly height: number; readonly width: number },
): number {
  if (content.width === 0 || content.height === 0) {
    return THUMBNAIL_SCALE;
  }

  return Math.min(THUMBNAIL_SCALE, room.width / content.width, room.height / content.height);
}

function ScaledDemo({ demo }: { readonly demo: string }): JSX.Element {
  const { default: Demo } = use(demoModule(demo));
  const ref = useRef<HTMLDivElement>(null);

  // The demo lays out in a 352px column, as on a narrow page, then scales down until the whole of it fits the thumbnail;
  // it measures again whenever it resizes.
  useLayoutEffect(() => {
    const element = ref.current;
    const room = element?.closest<HTMLElement>("[data-demo]");

    if (!element || !room) {
      return;
    }

    const fit = (): void => {
      const children = [...element.children].filter((child) => child instanceof HTMLElement);
      const content = {
        height: element.offsetHeight,
        width: Math.max(element.offsetWidth, ...children.map((child) => child.offsetWidth)),
      };
      const box = room.getBoundingClientRect();
      const style = getComputedStyle(room);
      const scale = thumbnailScale(content, {
        height: box.height - Number.parseFloat(style.paddingBlockStart) - Number.parseFloat(style.paddingBlockEnd),
        width: box.width - Number.parseFloat(style.paddingInlineStart) - Number.parseFloat(style.paddingInlineEnd),
      });

      element.style.setProperty("--thumbnail-scale", String(scale));
    };
    const observer = new ResizeObserver(fit);

    fit();
    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div
      className="pointer-events-none flex w-88 shrink-0 origin-center scale-(--thumbnail-scale) justify-center select-none [--thumbnail-scale:0.9]"
      ref={ref}
    >
      <Demo />
    </div>
  );
}

/**
 * The surface of a card that holds a {@link DemoThumbnail} and a link whose overlay makes the whole card its target.
 *
 * @since 0.0.1
 */
export const DEMO_CARD_CLASS =
  "relative flex flex-col overflow-hidden rounded-xl bg-card text-card-foreground shadow-xs ring-1 ring-foreground/10 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-ring has-[a:hover]:shadow-md has-[a:hover]:ring-foreground/20";

/**
 * Props for {@link DemoThumbnail}.
 *
 * @since 0.0.1
 */
export interface DemoThumbnailProps {
  /** The box's height and padding, which the demo scales down to fit. */
  readonly className: string;
  readonly demo: string;
}

/**
 * A demo as a card's picture: scaled to fit, inert and hidden from assistive technology, since the card's link names it.
 *
 * @remarks
 * It sits beside the link, not in it: a demo may hold links and buttons of its own. It hydrates once it scrolls into
 * view, as a preview does.
 *
 * @since 0.0.1
 */
export function DemoThumbnail({ className, demo }: DemoThumbnailProps): JSX.Element {
  return (
    <div
      aria-hidden
      className={cn(
        "flex items-center justify-center overflow-hidden border-b border-border bg-muted/50 *:flex *:w-full *:justify-center",
        className,
      )}
      data-demo={demo}
      inert
    >
      <Suspense fallback={null}>
        {/* `split={false}`: the loader or the card's reveal already started the demo's chunk. */}
        <Hydrate split={false} when={visible()}>
          <ScaledDemo demo={demo} />
        </Hydrate>
      </Suspense>
    </div>
  );
}
