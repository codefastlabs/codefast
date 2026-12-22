// #region usage
import { Button } from "@codefast/ui/button";
import { toast, Toaster } from "@codefast/ui/sonner";
// #endregion

export default function SonnerDemo() {
  return (
    // #region usage
    <>
      <Toaster />
      <Button
        variant="outline"
        onClick={() => {
          toast("Event created", {
            action: { label: "Undo", onClick: () => undefined },
            description: "Team sync, Monday at 9:00",
          });
        }}
      >
        Show toast
      </Button>
    </>
    // #endregion
  );
}
