import { Alert, AlertTitle } from "@codefast/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@codefast/ui/alert-dialog";
import { Button } from "@codefast/ui/button";
import { Spinner } from "@codefast/ui/spinner";
import { useRef, useState } from "react";

export default function ConfirmDeleteRequest() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"failed" | "idle" | "running">("idle");
  const attempts = useRef(0);
  const isRunning = state === "running";

  /** Stands in for your request: the first one fails, and the next one works. */
  async function deleteProject(): Promise<void> {
    await new Promise((resolve) => {
      setTimeout(resolve, 1500);
    });
    attempts.current += 1;

    if (attempts.current % 2 === 1) {
      throw new Error("The server did not answer");
    }
  }

  // #region confirm
  async function confirm() {
    setState("running");

    try {
      await deleteProject();
      setState("idle");
      setOpen(false);
    } catch {
      setState("failed");
    }
  }
  // #endregion

  return (
    <AlertDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isRunning) {
          setOpen(isOpen);
          setState("idle");
        }
      }}
    >
      <AlertDialogTrigger asChild>
        <Button variant="destructive">Delete project</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this project?</AlertDialogTitle>
          <AlertDialogDescription>
            The project and its deployments are removed for everyone on the team. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {state === "failed" ? (
          <Alert variant="destructive">
            <AlertTitle>The project is still there. Check your connection and try again.</AlertTitle>
          </Alert>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel aria-disabled={isRunning} className="aria-disabled:opacity-50">
            Keep project
          </AlertDialogCancel>
          <AlertDialogAction
            aria-disabled={isRunning}
            variant="destructive"
            onClick={(event) => {
              event.preventDefault();

              if (!isRunning) {
                void confirm();
              }
            }}
          >
            {isRunning ? <Spinner data-icon="inline-start" /> : null}
            {isRunning ? "Deleting…" : "Delete project"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
