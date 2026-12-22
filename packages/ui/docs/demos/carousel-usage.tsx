// #region usage
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@codefast/ui/carousel";
// #endregion

export default function CarouselUsage() {
  return (
    // #region usage
    <Carousel aria-label="Release notes" className="w-48">
      <CarouselContent>
        <CarouselItem aria-label="1 of 2">First slide</CarouselItem>
        <CarouselItem aria-label="2 of 2">Second slide</CarouselItem>
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
    // #endregion
  );
}
