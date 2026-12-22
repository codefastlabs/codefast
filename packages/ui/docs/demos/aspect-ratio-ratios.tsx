import { AspectRatio } from "@codefast/ui/aspect-ratio";

const RATIOS = [
  ["1 : 1", 1],
  ["4 : 3", 4 / 3],
  ["21 : 9", 21 / 9],
] as const;

export default function AspectRatioRatios() {
  return (
    <div className="flex w-full max-w-md items-start gap-4">
      {RATIOS.map(([label, ratio]) => (
        <div className="flex-1" key={label}>
          <AspectRatio
            className="flex items-center justify-center rounded-lg border bg-muted text-xs text-muted-foreground"
            ratio={ratio}
          >
            {label}
          </AspectRatio>
        </div>
      ))}
    </div>
  );
}
