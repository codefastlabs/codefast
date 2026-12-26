import type { UseEmblaCarouselType } from "embla-carousel-react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { composeEventHandlers, Context } from "radix-ui/internal";
import type { ComponentProps, JSX, KeyboardEvent } from "react";
import { useCallback, useEffect, useSyncExternalStore } from "react";

import { Button } from "#components/button";
import { useDirection } from "#components/direction";
import { REDUCED_MOTION_QUERY } from "#lib/media-query";
import { cn } from "#lib/utils";

// ── Context: Carousel ────────────────────────────────────────────────────────────────────────────────────────────────

const CAROUSEL_NAME = "Carousel";

// A type alias, since an interface cannot extend the type parameter `P` it scopes.
type ScopedProps<P> = P & { __scopeCarousel?: Context.Scope };

const [createCarouselContext, createScope] = Context.createContextScope(CAROUSEL_NAME);
/**
 * @since 0.18.0
 */
const createCarouselScope: Context.CreateScope = createScope;

/**
 * @since 0.3.16-canary.0
 */
type CarouselApi = UseEmblaCarouselType[1];
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>;
type CarouselOptions = UseCarouselParameters[0];
type CarouselPlugin = UseCarouselParameters[1];

interface BaseCarouselProps {
  /**
   * Embla's options, such as `align` or `loop`.
   */
  opts?: CarouselOptions;
  /**
   * The way the slides move; `vertical` needs a height on `CarouselContent`.
   *
   * @defaultValue `"horizontal"`
   */
  orientation?: "horizontal" | "vertical";
  /**
   * Embla's plugins, each a package of its own, such as `embla-carousel-autoplay`.
   */
  plugins?: CarouselPlugin;
  /**
   * Called with Embla's API once it is ready, to read the current slide or to scroll from controls of your own.
   */
  setApi?: (api: CarouselApi) => void;
}

type CarouselContextValue = BaseCarouselProps & {
  api: ReturnType<typeof useEmblaCarousel>[1];
  canScrollNext: boolean;
  canScrollPrev: boolean;
  carouselRef: ReturnType<typeof useEmblaCarousel>[0];
  handleKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  scrollNext: () => void;
  scrollPrev: () => void;
};

const [CarouselContextProvider, useCarouselContext] = createCarouselContext<CarouselContextValue>(CAROUSEL_NAME);

// ── Component: Carousel ──────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface CarouselProps extends BaseCarouselProps, ComponentProps<"div"> {}

/**
 * @since 0.3.16-canary.0
 */
function Carousel({
  __scopeCarousel,
  children,
  className,
  onKeyDown,
  opts,
  orientation,
  plugins,
  setApi,
  ...props
}: ScopedProps<CarouselProps>): JSX.Element {
  const inheritedDirection = useDirection();
  // Embla's drag physics and the arrow keys mirror together under RTL; explicit opts.direction wins.
  const direction = opts?.direction ?? inheritedDirection;

  const resolvedOrientation = orientation ?? (opts?.axis === "y" ? "vertical" : "horizontal");
  const [carouselRef, api] = useEmblaCarousel(
    {
      ...opts,
      direction,
      axis: resolvedOrientation === "vertical" ? "y" : "x",
      // Embla animates in JavaScript, out of reach of the stylesheet's reduced motion rule; no duration means a jump.
      breakpoints: { [REDUCED_MOTION_QUERY]: { duration: 0 }, ...opts?.breakpoints },
    },
    plugins,
  );

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (!api) {
        return (): void => {};
      }

      api.on("reInit", onStoreChange);
      api.on("select", onStoreChange);

      return (): void => {
        api.off("reInit", onStoreChange);
        api.off("select", onStoreChange);
      };
    },
    [api],
  );

  // Embla is an external store: read its scroll bounds during render instead of mirroring them into state.
  const canScrollPrevious = useSyncExternalStore(
    subscribe,
    () => api?.canScrollPrev() ?? false,
    () => false,
  );
  const canScrollNext = useSyncExternalStore(
    subscribe,
    () => api?.canScrollNext() ?? false,
    () => false,
  );

  const scrollPrevious = useCallback(() => {
    api?.scrollPrev();
  }, [api]);

  const scrollNext = useCallback(() => {
    api?.scrollNext();
  }, [api]);

  // Bound to the buttons, and to the carousel for a key pressed on itself: a key from anything else inside belongs to
  // that part, be it a field on a slide or one in a popover a slide opened.
  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      // With a modifier the key is a shortcut of the browser's, such as going back a page.
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }

      const isVertical = resolvedOrientation === "vertical";
      // Horizontal arrow keys follow reading direction: in RTL the left key advances.
      const [startKey, endKey] = direction === "rtl" ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
      const previousKey = isVertical ? "ArrowUp" : startKey;
      const nextKey = isVertical ? "ArrowDown" : endKey;

      if (event.key === previousKey) {
        event.preventDefault();
        scrollPrevious();
      } else if (event.key === nextKey) {
        event.preventDefault();
        scrollNext();
      }
    },
    [direction, resolvedOrientation, scrollPrevious, scrollNext],
  );

  useEffect(() => {
    if (!api || !setApi) {
      return;
    }

    setApi(api);
  }, [api, setApi]);

  return (
    <CarouselContextProvider
      api={api}
      canScrollNext={canScrollNext}
      canScrollPrev={canScrollPrevious}
      carouselRef={carouselRef}
      handleKeyDown={handleKeyDown}
      opts={opts}
      orientation={resolvedOrientation}
      scope={__scopeCarousel}
      scrollNext={scrollNext}
      scrollPrev={scrollPrevious}
    >
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- for a carousel given a tabIndex */}
      <div
        aria-roledescription="carousel"
        className={cn("relative", className)}
        data-slot="carousel"
        role="region"
        onKeyDown={composeEventHandlers(onKeyDown, (event) => {
          if (event.target === event.currentTarget) {
            handleKeyDown(event);
          }
        })}
        {...props}
      >
        {children}
      </div>
    </CarouselContextProvider>
  );
}

// ── Component: CarouselContent ───────────────────────────────────────────────────────────────────────────────────────

const CAROUSEL_CONTENT_NAME = "CarouselContent";

/**
 * @since 0.3.16-canary.0
 */
interface CarouselContentProps extends ComponentProps<"div"> {
  /**
   * Classes for the two elements the slides sit in; `className` goes to the inner one, `content`.
   */
  classNames?: {
    /** Class applied to the flex track that holds the slides. */
    content?: string;
    /** Class applied to the scroll viewport (the `overflow-hidden` element). */
    wrapper?: string;
  };
}

/**
 * The scroll viewport requires `overflow-hidden` (Embla hides off-screen slides
 * with it), so any ring/shadow on slide content that sits OUTSIDE the slide's
 * border-box is clipped where the slide meets the viewport edge. This is
 * inherent to every Embla-based carousel — the active slide is flush with both
 * scroll-axis edges, so left/right rings (horizontal) cannot show without
 * revealing the neighbouring slide.
 *
 * To give content shadows/rings breathing room on the CROSS axis (top/bottom
 * for horizontal carousels), add a negative-margin + matching padding via
 * `classNames.wrapper`, e.g. `classNames={{ wrapper: "-my-2 py-2" }}`. This
 * shifts no layout but lets the clip happen `n`px further out.
 *
 * @since 0.3.16-canary.0
 */
function CarouselContent({
  __scopeCarousel,
  className,
  classNames,
  ...props
}: ScopedProps<CarouselContentProps>): JSX.Element {
  const { carouselRef, orientation } = useCarouselContext(CAROUSEL_CONTENT_NAME, __scopeCarousel);

  return (
    <div ref={carouselRef} className={cn("overflow-hidden", classNames?.wrapper)} data-slot="carousel-content">
      <div
        className={cn(
          "flex",
          orientation === "horizontal" ? "-ms-4" : "-mt-4 h-full flex-col",
          classNames?.content,
          className,
        )}
        {...props}
      />
    </div>
  );
}

// ── Component: CarouselItem ──────────────────────────────────────────────────────────────────────────────────────────

const CAROUSEL_ITEM_NAME = "CarouselItem";

/**
 * @since 0.3.16-canary.0
 */
type CarouselItemProps = ComponentProps<"div">;

/**
 * @since 0.3.16-canary.0
 */
function CarouselItem({ __scopeCarousel, className, ...props }: ScopedProps<CarouselItemProps>): JSX.Element {
  const { orientation } = useCarouselContext(CAROUSEL_ITEM_NAME, __scopeCarousel);

  return (
    <div
      aria-roledescription="slide"
      className={cn("min-w-0 shrink-0 grow-0 basis-full", orientation === "horizontal" ? "ps-4" : "pt-4", className)}
      data-slot="carousel-item"
      role="group"
      {...props}
    />
  );
}

// ── Component: CarouselPrevious ──────────────────────────────────────────────────────────────────────────────────────

const CAROUSEL_PREVIOUS_NAME = "CarouselPrevious";

/**
 * @since 0.3.16-canary.0
 */
interface CarouselPreviousProps extends Omit<ComponentProps<typeof Button>, "asChild" | "children"> {
  /**
   * Called before the carousel scrolls; `event.preventDefault()` in it keeps the slide where it is.
   */
  onClick?: ComponentProps<typeof Button>["onClick"];
  /**
   * The size of the button, as on `Button`.
   *
   * @defaultValue `"icon-sm"`
   */
  size?: ComponentProps<typeof Button>["size"];
  /**
   * How much the button stands out, as on `Button`.
   *
   * @defaultValue `"outline"`
   */
  variant?: ComponentProps<typeof Button>["variant"];
}

/**
 * @since 0.3.16-canary.0
 */
function CarouselPrevious({
  __scopeCarousel,
  className,
  onClick,
  onKeyDown,
  size = "icon-sm",
  variant = "outline",
  ...props
}: ScopedProps<CarouselPreviousProps>): JSX.Element {
  const { canScrollPrev, handleKeyDown, orientation, scrollPrev } = useCarouselContext(
    CAROUSEL_PREVIOUS_NAME,
    __scopeCarousel,
  );

  return (
    <Button
      // The browser takes the focus off a button that turns `disabled`, and the arrow keys with it.
      aria-disabled={!canScrollPrev}
      aria-label="Previous slide"
      className={cn(
        "absolute touch-manipulation rounded-full aria-disabled:opacity-50",
        orientation === "horizontal"
          ? "-inset-s-12 top-1/2 -translate-y-1/2 active:not-aria-[haspopup]:translate-y-[calc(-50%+1px)] aria-disabled:active:not-aria-[haspopup]:-translate-y-1/2"
          : "inset-s-1/2 -top-12 -translate-x-1/2 rotate-90 aria-disabled:active:not-aria-[haspopup]:translate-y-0 rtl:translate-x-1/2",
        className,
      )}
      data-slot="carousel-previous"
      size={size}
      variant={variant}
      onClick={canScrollPrev ? composeEventHandlers(onClick, scrollPrev) : undefined}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
      {...props}
    >
      <ChevronLeftIcon className="rtl:rotate-180" />
      <span className="sr-only">Previous slide</span>
    </Button>
  );
}

// ── Component: CarouselNext ──────────────────────────────────────────────────────────────────────────────────────────

const CAROUSEL_NEXT_NAME = "CarouselNext";

/**
 * @since 0.3.16-canary.0
 */
interface CarouselNextProps extends Omit<ComponentProps<typeof Button>, "asChild" | "children"> {
  /**
   * Called before the carousel scrolls; `event.preventDefault()` in it keeps the slide where it is.
   */
  onClick?: ComponentProps<typeof Button>["onClick"];
  /**
   * The size of the button, as on `Button`.
   *
   * @defaultValue `"icon-sm"`
   */
  size?: ComponentProps<typeof Button>["size"];
  /**
   * How much the button stands out, as on `Button`.
   *
   * @defaultValue `"outline"`
   */
  variant?: ComponentProps<typeof Button>["variant"];
}

/**
 * @since 0.3.16-canary.0
 */
function CarouselNext({
  __scopeCarousel,
  className,
  onClick,
  onKeyDown,
  size = "icon-sm",
  variant = "outline",
  ...props
}: ScopedProps<CarouselNextProps>): JSX.Element {
  const { canScrollNext, handleKeyDown, orientation, scrollNext } = useCarouselContext(
    CAROUSEL_NEXT_NAME,
    __scopeCarousel,
  );

  return (
    <Button
      // The browser takes the focus off a button that turns `disabled`, and the arrow keys with it.
      aria-disabled={!canScrollNext}
      aria-label="Next slide"
      className={cn(
        "absolute touch-manipulation rounded-full aria-disabled:opacity-50",
        orientation === "horizontal"
          ? "-inset-e-12 top-1/2 -translate-y-1/2 active:not-aria-[haspopup]:translate-y-[calc(-50%+1px)] aria-disabled:active:not-aria-[haspopup]:-translate-y-1/2"
          : "inset-s-1/2 -bottom-12 -translate-x-1/2 rotate-90 aria-disabled:active:not-aria-[haspopup]:translate-y-0 rtl:translate-x-1/2",
        className,
      )}
      data-slot="carousel-next"
      size={size}
      variant={variant}
      onClick={canScrollNext ? composeEventHandlers(onClick, scrollNext) : undefined}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
      {...props}
    >
      <ChevronRightIcon className="rtl:rotate-180" />
      <span className="sr-only">Next slide</span>
    </Button>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export type {
  CarouselApi,
  CarouselContentProps,
  CarouselItemProps,
  CarouselNextProps,
  CarouselPreviousProps,
  CarouselProps,
};
export { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, createCarouselScope };
