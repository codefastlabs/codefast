import { Alert, AlertDescription, AlertTitle } from "@codefast/ui/alert";
import { CircleCheckIcon, TriangleAlertIcon } from "lucide-react";

export default function AlertColors() {
  return (
    <div className="grid w-full max-w-md gap-3">
      <Alert className="border-success/40 text-success" role="status">
        <CircleCheckIcon />
        <AlertTitle>Payment received</AlertTitle>
        <AlertDescription>Your invoice for March is paid. A receipt is on its way to your inbox.</AlertDescription>
      </Alert>
      <Alert className="border-warning/40 text-warning" role="status">
        <TriangleAlertIcon />
        <AlertTitle>Your plan ends in 3 days</AlertTitle>
        <AlertDescription>Renew it before Friday to keep your projects.</AlertDescription>
      </Alert>
    </div>
  );
}
