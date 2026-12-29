import { Label } from "@codefast/ui/label";
import { Slider } from "@codefast/ui/slider";
import { useId, useState } from "react";

export default function SliderLabel() {
  const id = useId();
  const [value, setValue] = useState([40]);

  return (
    <div className="grid w-64 gap-3">
      <div className="flex justify-between">
        <Label htmlFor={id}>Opacity</Label>
        <span className="text-sm text-muted-foreground tabular-nums">{value}%</span>
      </div>
      <Slider id={id} value={value} onValueChange={setValue} />
    </div>
  );
}
