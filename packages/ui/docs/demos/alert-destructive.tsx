import { Alert, AlertDescription, AlertTitle } from "@codefast/ui/alert";
import { CircleAlertIcon } from "lucide-react";

export default function AlertDestructive() {
  return (
    <Alert className="max-w-md" variant="destructive">
      <CircleAlertIcon />
      <AlertTitle>Your card was declined</AlertTitle>
      <AlertDescription>
        <p>We could not charge the card ending in 4242. Update your payment method to keep your plan.</p>
        <p>
          <a href="#billing">Go to billing</a>
        </p>
      </AlertDescription>
    </Alert>
  );
}
