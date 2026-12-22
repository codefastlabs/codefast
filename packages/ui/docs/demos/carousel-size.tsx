import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@codefast/ui/carousel";

const SLIDES = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export default function CarouselSize() {
  return (
    <Carousel aria-label="Numbered slides, three at a time" className="w-72" opts={{ align: "start" }}>
      <CarouselContent>
        {SLIDES.map((slide) => (
          <CarouselItem key={slide} aria-label={`${slide} of ${SLIDES.length}`} className="basis-1/3">
            <div className="flex aspect-square items-center justify-center rounded-xl border bg-card text-xl font-semibold">
              {slide}
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  );
}
