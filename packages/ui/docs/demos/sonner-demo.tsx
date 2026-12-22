import { Button } from "@codefast/ui/button";
import { toast, Toaster } from "@codefast/ui/sonner";

export default function SonnerDemo() {
  return (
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
  );
}
