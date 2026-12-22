import { Alert, AlertAction, AlertDescription, AlertTitle } from "@codefast/ui/alert";
import { Button } from "@codefast/ui/button";
import { InfoIcon } from "lucide-react";

export default function AlertActionDemo() {
  return (
    <Alert className="max-w-md">
      <InfoIcon />
      <AlertTitle>A new version is available</AlertTitle>
      <AlertDescription>Reload the page to get the latest changes.</AlertDescription>
      <AlertAction>
        <Button size="xs" variant="outline">
          Reload
        </Button>
      </AlertAction>
    </Alert>
  );
}
