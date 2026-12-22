import { Marker, MarkerContent, MarkerIcon } from "@codefast/ui/marker";
import { ArchiveIcon } from "lucide-react";

export default function MarkerLink() {
  return (
    <div className="flex w-72 flex-col gap-6">
      <Marker>
        <MarkerIcon>
          <ArchiveIcon />
        </MarkerIcon>
        <MarkerContent>
          Earlier messages were archived. <a href="#archive">Open the archive</a>
        </MarkerContent>
      </Marker>
      <Marker asChild variant="separator">
        <a href="#unread">12 unread messages</a>
      </Marker>
    </div>
  );
}
