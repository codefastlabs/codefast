import { Button } from "@codefast/ui/button";
import { Field, FieldGroup, FieldLabel } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@codefast/ui/sheet";
import { Textarea } from "@codefast/ui/textarea";
import { useId, useState } from "react";

/** Reads a text field of a form, whose entries can be files too. */
function readText(form: FormData, field: string): string {
  const value = form.get(field);

  return typeof value === "string" ? value : "";
}

export default function SheetDemo() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [task, setTask] = useState({ name: "Send the invoice", notes: "Ask Ben for the hours first." });

  return (
    <div className="flex flex-col items-center gap-3 text-sm">
      <div className="text-center">
        <p className="font-medium">{task.name}</p>
        <p className="text-muted-foreground">{task.notes}</p>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline">Edit task</Button>
        </SheetTrigger>
        <SheetContent>
          <form
            className="contents"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);

              setTask({ name: readText(form, "name"), notes: readText(form, "notes") });
              setOpen(false);
            }}
          >
            <SheetHeader>
              <SheetTitle>Edit task</SheetTitle>
              <SheetDescription>Your team sees the changes once you save.</SheetDescription>
            </SheetHeader>
            <SheetBody>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
                  <Input defaultValue={task.name} id={`${id}-name`} name="name" required />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${id}-notes`}>Notes</FieldLabel>
                  <Textarea defaultValue={task.notes} id={`${id}-notes`} name="notes" />
                </Field>
              </FieldGroup>
            </SheetBody>
            <SheetFooter>
              <Button type="submit">Save</Button>
              <SheetClose variant="outline">Cancel</SheetClose>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
