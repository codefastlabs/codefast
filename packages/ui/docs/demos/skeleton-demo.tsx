// #region usage
import { Skeleton } from "@codefast/ui/skeleton";
// #endregion

export default function SkeletonDemo() {
  return (
    // #region usage
    <div className="flex items-center gap-4">
      <Skeleton className="size-12 rounded-full" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-52" />
        <Skeleton className="h-4 w-40" />
      </div>
    </div>
    // #endregion
  );
}
