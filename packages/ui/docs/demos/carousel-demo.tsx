// #region usage
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@codefast/ui/carousel";
// #endregion

const SLIDES = [1, 2, 3, 4, 5] as const;

export default function CarouselDemo() {
  return (
    // #region usage
    <Carousel aria-label="Numbered slides" className="w-48">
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
    // #endregion
  );
}
