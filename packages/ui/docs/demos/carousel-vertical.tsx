import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@codefast/ui/carousel";

const SLIDES = [1, 2, 3, 4, 5] as const;

export default function CarouselVertical() {
  return (
    <div className="py-12">
      <Carousel aria-label="Numbered slides, vertical" className="w-48" orientation="vertical">
        <CarouselContent className="h-40">
          {SLIDES.map((slide) => (
            <CarouselItem key={slide} aria-label={`${slide} of ${SLIDES.length}`} className="basis-1/2">
              <div className="flex h-full items-center justify-center rounded-xl border bg-card text-2xl font-semibold">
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
