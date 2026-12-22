// #region usage
import { Marker, MarkerContent, MarkerIcon } from "@codefast/ui/marker";
import { Spinner } from "@codefast/ui/spinner";
import { GitBranchIcon } from "lucide-react";
// #endregion

export default function MarkerDemo() {
  return (
    // #region usage
    <div className="flex w-72 flex-col gap-6">
      <Marker>
        <MarkerIcon>
          <GitBranchIcon />
        </MarkerIcon>
        <MarkerContent>Switched to the branch fix/login</MarkerContent>
      </Marker>
      <Marker variant="separator">
        <MarkerContent>Today</MarkerContent>
      </Marker>
      <Marker asChild>
        <output>
          <MarkerIcon>
            <Spinner />
          </MarkerIcon>
          <MarkerContent className="shimmer">Reading 4 files</MarkerContent>
        </output>
      </Marker>
    </div>
    // #endregion
  );
}
