import { Button } from "@codefast/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@codefast/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@codefast/ui/dropdown-menu";
import { Field, FieldLabel } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import { EllipsisIcon } from "lucide-react";
import { useId, useState } from "react";

export default function DropdownMenuRowActions() {
  const id = useId();
  const [name, setName] = useState("budget.xlsx");
  const [isDeleted, setIsDeleted] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);

  return (
    <div className="flex w-72 max-w-full items-center justify-between rounded-md border ps-3 text-sm">
      {isDeleted ? <s className="text-muted-foreground">{name}</s> : name}
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger asChild>
          <Button aria-label={`Actions for ${name}`} size="icon" variant="ghost">
            <EllipsisIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onSelect={() => {
              setIsRenaming(true);
            }}
          >
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            variant={isDeleted ? "default" : "destructive"}
            onSelect={() => {
              setIsDeleted(!isDeleted);
            }}
          >
            {isDeleted ? "Restore" : "Delete"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={isRenaming} onOpenChange={setIsRenaming}>
        <DialogContent>
          <form
            className="contents"
            onSubmit={(event) => {
              event.preventDefault();
              const newName = new FormData(event.currentTarget).get("name");

              if (typeof newName === "string") {
                setName(newName);
              }

              setIsRenaming(false);
            }}
          >
            <DialogHeader>
              <DialogTitle>Rename file</DialogTitle>
              <DialogDescription>Links to the file keep working.</DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor={id}>File name</FieldLabel>
              <Input defaultValue={name} id={id} name="name" required />
            </Field>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button type="submit">Rename</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
