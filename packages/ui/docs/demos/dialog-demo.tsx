import { Button } from "@codefast/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@codefast/ui/dialog";
import { Field, FieldLabel } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import { useId, useState } from "react";

export default function DialogDemo() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Website relaunch");

  return (
    <div className="flex flex-col items-center gap-3 text-sm">
      <p className="font-medium">{name}</p>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline">Rename project</Button>
        </DialogTrigger>
        <DialogContent>
          <form
            className="contents"
            onSubmit={(event) => {
              event.preventDefault();
              const newName = new FormData(event.currentTarget).get("name");

              if (typeof newName === "string") {
                setName(newName);
              }

              setOpen(false);
            }}
          >
            <DialogHeader>
              <DialogTitle>Rename project</DialogTitle>
              <DialogDescription>Everyone in the project sees the new name.</DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor={id}>Project name</FieldLabel>
              <Input defaultValue={name} id={id} name="name" required />
            </Field>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
