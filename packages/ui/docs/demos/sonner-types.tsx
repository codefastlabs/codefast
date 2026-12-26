import { Button } from "@codefast/ui/button";
import { toast, Toaster } from "@codefast/ui/sonner";
import { useId } from "react";

const SAVE_DELAY_MS = 2000;

function saveDraft(): Promise<{ name: string }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ name: "Quarterly report" });
    }, SAVE_DELAY_MS);
  });
}

export default function SonnerTypes() {
  // A second Toaster on the page takes only the toasts that name it, so each toast shows once.
  const toasterId = useId();

  return (
    <>
      <Toaster id={toasterId} />
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={() => toast.success("Changes saved", { toasterId })}>
          Success
        </Button>
        <Button variant="outline" onClick={() => toast.info("Your trial ends in 3 days", { toasterId })}>
          Info
        </Button>
        <Button variant="outline" onClick={() => toast.warning("Storage is 90% full", { toasterId })}>
          Warning
        </Button>
        <Button variant="outline" onClick={() => toast.error("Could not reach the server", { toasterId })}>
          Error
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            toast.promise(saveDraft(), {
              error: "Could not save the draft",
              loading: "Saving draft…",
              success: (draft) => `${draft.name} saved`,
              toasterId,
            });
          }}
        >
          Promise
        </Button>
      </div>
    </>
  );
}
