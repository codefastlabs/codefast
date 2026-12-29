// #region usage
import { Button } from "@codefast/ui/button";
import { toast, Toaster } from "@codefast/ui/sonner";
// #endregion

export default function SonnerUsage() {
  return (
    // #region usage
    <>
      <Toaster />
      <Button
        onClick={() => {
          toast("Event created");
        }}
      >
        Show toast
      </Button>
    </>
    // #endregion
  );
}
