import { Alert, AlertAction, AlertDescription, AlertTitle } from "@codefast/ui/alert";
import { Button } from "@codefast/ui/button";
import { InfoIcon, XIcon } from "lucide-react";
import { useRef, useState } from "react";

export default function AlertDismissible() {
  const nextRef = useRef<HTMLButtonElement>(null);
  const [isShown, setIsShown] = useState(true);

  return (
    <div className="grid w-full max-w-md gap-3">
      {isShown ? (
        <Alert role="status">
          <InfoIcon />
          <AlertTitle>Exports have a new place</AlertTitle>
          <AlertDescription>You find them in Settings, under Data.</AlertDescription>
          <AlertAction>
            <Button
              aria-label="Dismiss"
              size="icon-xs"
              variant="ghost"
              onClick={() => {
                nextRef.current?.focus();
                setIsShown(false);
              }}
            >
              <XIcon />
            </Button>
          </AlertAction>
        </Alert>
      ) : null}
      <Button
        ref={nextRef}
        className="justify-self-start"
        variant="outline"
        onClick={() => {
          setIsShown(true);
        }}
      >
        What is new
      </Button>
    </div>
  );
}
