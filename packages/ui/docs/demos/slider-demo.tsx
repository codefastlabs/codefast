// #region usage
import { Slider } from "@codefast/ui/slider";
// #endregion

export default function SliderDemo() {
  return (
    // #region usage
    <Slider aria-label="Volume" className="w-60" defaultValue={[50]} max={100} step={1} />
    // #endregion
  );
}
