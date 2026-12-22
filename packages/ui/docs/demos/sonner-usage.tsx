// #region usage
import { AppearanceProvider } from "@codefast/theme";
import { Button } from "@codefast/ui/button";
import { toast, Toaster } from "@codefast/ui/sonner";
// #endregion

export default function SonnerUsage() {
  return (
    // #region usage
    <AppearanceProvider>
      <Toaster />
      <Button
        onClick={() => {
          toast("Event created");
        }}
      >
        Show toast
      </Button>
    </AppearanceProvider>
    // #endregion
  );
}
