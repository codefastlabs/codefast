import { Button } from "@codefast/ui/button";
import { toast, Toaster } from "@codefast/ui/sonner";
import { useId } from "react";

export default function SonnerPosition() {
  const toasterId = useId();

  return (
    <>
      <Toaster id={toasterId} />
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={() => toast("Link copied", { position: "top-center", toasterId })}>
          At the top
        </Button>
        <Button variant="outline" onClick={() => toast("Link copied", { position: "bottom-left", toasterId })}>
          At the bottom left
        </Button>
      </div>
    </>
  );
}
