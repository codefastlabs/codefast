// #region usage
import { Alert, AlertDescription, AlertTitle } from "@codefast/ui/alert";
import { WifiOffIcon } from "lucide-react";
// #endregion

export default function AlertDemo() {
  return (
    // #region usage
    <Alert className="max-w-sm">
      <WifiOffIcon />
      <AlertTitle>You are offline</AlertTitle>
      <AlertDescription>Your changes stay on this device, and are sent when you are back online.</AlertDescription>
    </Alert>
    // #endregion
  );
}
