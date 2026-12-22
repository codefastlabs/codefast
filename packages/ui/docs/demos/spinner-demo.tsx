// #region usage
import { Spinner } from "@codefast/ui/spinner";
// #endregion

export default function SpinnerDemo() {
  return (
    // #region usage
    <div className="flex items-center gap-6">
      <Spinner />
      <Spinner className="size-6" />
      <Spinner className="size-8 text-primary" />
    </div>
    // #endregion
  );
}
