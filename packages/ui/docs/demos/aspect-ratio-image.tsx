import { AspectRatio } from "@codefast/ui/aspect-ratio";

export default function AspectRatioImage() {
  return (
    <div className="w-72">
      <AspectRatio ratio={16 / 9}>
        <img
          alt="Mountain ridges at dusk, with the sun low behind them"
          className="size-full rounded-lg object-cover"
          src="/mountains.svg"
        />
      </AspectRatio>
    </div>
  );
}
