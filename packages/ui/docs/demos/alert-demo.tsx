// #region usage
import { Alert, AlertDescription, AlertTitle } from "@codefast/ui/alert";
import { CircleCheckIcon } from "lucide-react";
// #endregion

export default function AlertDemo() {
  return (
    // #region usage
    <Alert className="max-w-sm">
      <CircleCheckIcon />
      <AlertTitle>Payment received</AlertTitle>
      <AlertDescription>Your invoice for March is paid. A receipt is on its way to your inbox.</AlertDescription>
    </Alert>
    // #endregion
  );
}
