// #region usage
import { AspectRatio } from "@codefast/ui/aspect-ratio";
// #endregion

export default function AspectRatioDemo() {
  return (
    // #region usage
    <div className="w-72">
      <AspectRatio
        className="flex items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground"
        ratio={16 / 9}
      >
        16 : 9
      </AspectRatio>
    </div>
    // #endregion
  );
}
