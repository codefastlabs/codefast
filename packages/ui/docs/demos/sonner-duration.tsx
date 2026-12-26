import { Button } from "@codefast/ui/button";
import { toast, Toaster } from "@codefast/ui/sonner";
import { useId } from "react";

export default function SonnerDuration() {
  const toasterId = useId();

  function upload() {
    const id = toast.loading("Uploading 12 photos…", { toasterId });

    // Stands in for the end of a real upload.
    setTimeout(() => {
      toast.success("12 photos uploaded", { id, toasterId });
    }, 3000);
  }

  return (
    <>
      <Toaster id={toasterId} />
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          variant="outline"
          onClick={() => {
            toast("Maya shared a board with you", { closeButton: true, duration: Infinity, toasterId });
          }}
        >
          Until it is closed
        </Button>
        <Button variant="outline" onClick={upload}>
          Until the work is done
        </Button>
      </div>
    </>
  );
}
