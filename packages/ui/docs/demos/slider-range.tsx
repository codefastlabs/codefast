import { Slider } from "@codefast/ui/slider";
import { useState } from "react";

export default function SliderRange() {
  const [range, setRange] = useState([20, 80]);

  return (
    <div className="flex w-64 flex-col gap-3">
      <Slider
        aria-label="Price"
        max={200}
        minStepsBetweenThumbs={1}
        preserveThumbOrder
        step={5}
        value={range}
        onValueChange={setRange}
      />
      <p className="text-sm text-muted-foreground">
        Price: ${range[0]?.toString()} to ${range[1]?.toString()}
      </p>
    </div>
  );
}
