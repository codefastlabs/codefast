import { Slider } from "@codefast/ui/slider";

export default function SliderVertical() {
  return (
    <div className="flex h-40 gap-8">
      <Slider aria-label="Treble" defaultValue={[60]} orientation="vertical" />
      <Slider aria-label="Bass" defaultValue={[30]} disabled orientation="vertical" />
    </div>
  );
}
