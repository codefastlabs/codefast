import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@codefast/ui/carousel";

const SLIDES = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export default function CarouselSize() {
  return (
    // The padding is the room for the two buttons, which sit outside the carousel's box.
    <div className="w-96 px-12">
      <Carousel aria-label="Numbered slides, three at a time" opts={{ align: "start" }}>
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
    </div>
  );
}
