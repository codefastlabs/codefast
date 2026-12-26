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
import { useState } from "react";

/** Stands in for the request that deletes the project. */
async function deleteProject(): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, 2000);
  });
}

export default function AlertDialogBusy() {
  const [open, setOpen] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);

  async function confirm() {
    setIsDeleting(true);
    await deleteProject();
    setIsDeleting(false);
    setOpen(false);
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(isOpen) => {
        setOpen(isOpen || isDeleting);
      }}
    >
      <AlertDialogTrigger asChild>
        <Button variant="outline">Delete project</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this project?</AlertDialogTitle>
          <AlertDialogDescription>Its files go with it. You cannot undo this.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel aria-disabled={isDeleting} className="aria-disabled:opacity-50">
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            aria-disabled={isDeleting}
            variant="destructive"
            onClick={(event) => {
              event.preventDefault();

              if (!isDeleting) {
                void confirm();
              }
            }}
          >
            {isDeleting ? <Spinner data-icon="inline-start" /> : null}
            {isDeleting ? "Deleting…" : "Delete project"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
