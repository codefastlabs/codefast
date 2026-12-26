import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@codefast/ui/carousel";
import { DirectionProvider } from "@codefast/ui/direction";

const SLIDES = ["١", "٢", "٣", "٤", "٥"] as const;

export default function CarouselRtl() {
  return (
    <DirectionProvider dir="rtl">
      <div dir="rtl" lang="ar">
        <Carousel aria-label="شرائح مرقمة" aria-roledescription="عرض شرائح" className="w-48">
          <CarouselContent>
            {SLIDES.map((slide) => (
              <CarouselItem key={slide} aria-label={`${slide} من ٥`} aria-roledescription="شريحة">
                <div className="flex h-32 items-center justify-center rounded-xl border bg-card text-3xl font-semibold">
                  {slide}
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious aria-label="الشريحة السابقة" />
          <CarouselNext aria-label="الشريحة التالية" />
        </Carousel>
      </div>
    </DirectionProvider>
  );
}
