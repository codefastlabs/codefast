// #region usage
import { Separator } from "@codefast/ui/separator";
// #endregion

export default function SeparatorDemo() {
  return (
    // #region usage
    <div className="w-72">
      <div className="flex flex-col gap-1">
        <h4 className="text-sm font-medium">@codefast/ui</h4>
        <p className="text-sm text-muted-foreground">Components built on Radix and Tailwind CSS.</p>
      </div>
      <Separator className="my-4" />
      <div className="flex h-5 items-center gap-4 text-sm">
        <span>Docs</span>
        <Separator orientation="vertical" />
        <span>Components</span>
        <Separator orientation="vertical" />
        <span>Source</span>
      </div>
    </div>
    // #endregion
  );
}
