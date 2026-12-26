import { Button } from "@codefast/ui/button";
import type { CarouselApi } from "@codefast/ui/carousel";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@codefast/ui/carousel";
import { useCallback, useState, useSyncExternalStore } from "react";

const SLIDES = [1, 2, 3, 4, 5] as const;

/** The index of the slide in view. Embla keeps it and says when it changes, so there is no copy to keep in step. */
function useCurrentSlide(api: CarouselApi): number {
  const subscribe = useCallback(
    (onChange: () => void) => {
      api?.on("select", onChange).on("reInit", onChange);

      return () => {
        api?.off("select", onChange).off("reInit", onChange);
      };
    },
    [api],
  );

  return useSyncExternalStore(
    subscribe,
    () => api?.selectedScrollSnap() ?? 0,
    () => 0,
  );
}

export default function CarouselPosition() {
  const [api, setApi] = useState<CarouselApi>();
  const current = useCurrentSlide(api);

  return (
    <div className="flex flex-col items-center gap-3">
      <Carousel aria-label="Numbered slides" className="w-48" setApi={setApi}>
        <CarouselContent>
          {SLIDES.map((slide) => (
            <CarouselItem key={slide} aria-label={`${slide} of ${SLIDES.length}`}>
              <div className="flex h-32 items-center justify-center rounded-xl border bg-card text-3xl font-semibold">
                {slide}
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
      <div className="flex">
        {SLIDES.map((slide, index) => (
          <Button
            key={slide}
            aria-current={index === current}
            aria-label={`Go to slide ${slide}`}
            size="icon-xs"
            variant="ghost"
            onClick={() => api?.scrollTo(index)}
          >
            <span className="size-2 rounded-full border border-muted-foreground group-aria-[current=true]/button:border-foreground group-aria-[current=true]/button:bg-foreground" />
          </Button>
        ))}
      </div>
      <output className="text-sm text-muted-foreground">
        Slide {current + 1} of {SLIDES.length}
      </output>
    </div>
  );
}
