import { Button } from "@codefast/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@codefast/ui/dialog";
import { toast, Toaster } from "@codefast/ui/sonner";
import { useId, useState } from "react";

const PEOPLE = ["Ana Silva", "Ben Okafor", "Mei Tanaka"];

export default function SonnerOverDialog() {
  // A Toaster of its own takes only the toasts that name it, so each toast shows once on this page.
  const toasterId = useId();
  const [people, setPeople] = useState(PEOPLE);

  function remove(person: string): void {
    setPeople((current) => current.filter((other) => other !== person));
    toast(`${person} removed`, {
      action: {
        label: "Undo",
        onClick: () => {
          setPeople((current) => PEOPLE.filter((other) => other === person || current.includes(other)));
        },
      },
      toasterId,
    });
  }

  return (
    <>
      <Toaster id={toasterId} />
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline">Manage access</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage access</DialogTitle>
            <DialogDescription>
              {people.length > 0 ? "These people can open the file." : "Only you can open the file."}
            </DialogDescription>
          </DialogHeader>
          <ul className="flex flex-col gap-2">
            {people.map((person) => (
              <li key={person} className="flex items-center justify-between gap-4 text-sm">
                {person}
                <Button
                  aria-label={`Remove ${person}`}
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    remove(person);
                  }}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
