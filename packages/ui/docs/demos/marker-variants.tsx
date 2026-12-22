import { Marker, MarkerContent, MarkerIcon } from "@codefast/ui/marker";
import { HistoryIcon } from "lucide-react";

export default function MarkerVariants() {
  return (
    <div className="flex w-72 flex-col gap-6">
      <Marker>
        <MarkerIcon>
          <HistoryIcon />
        </MarkerIcon>
        <MarkerContent>variant=&quot;default&quot;</MarkerContent>
      </Marker>
      <Marker variant="separator">
        <MarkerContent>variant=&quot;separator&quot;</MarkerContent>
      </Marker>
      <Marker variant="border">
        <MarkerIcon>
          <HistoryIcon />
        </MarkerIcon>
        <MarkerContent>variant=&quot;border&quot;</MarkerContent>
      </Marker>
    </div>
  );
}
