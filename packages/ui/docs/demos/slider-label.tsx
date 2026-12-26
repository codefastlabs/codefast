import { FieldTitle } from "@codefast/ui/field";
import { Slider } from "@codefast/ui/slider";
import { useId, useState } from "react";

export default function SliderLabel() {
  const labelId = useId();
  const [value, setValue] = useState([40]);

  return (
    <div className="grid w-64 gap-3">
      <div className="flex justify-between">
        <FieldTitle id={labelId}>Opacity</FieldTitle>
        <span className="text-sm text-muted-foreground tabular-nums">{value}%</span>
      </div>
      <Slider aria-labelledby={labelId} value={value} onValueChange={setValue} />
    </div>
  );
}
