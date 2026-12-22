// #region usage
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
import { useId } from "react";
// #endregion

export default function SheetDemo() {
  // #region usage
  const id = useId();
  // #endregion

  return (
    // #region usage
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">Edit profile</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Edit profile</SheetTitle>
          <SheetDescription>Change your name and username, then save.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
              <Input defaultValue="Maya Patel" id={`${id}-name`} />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-username`}>Username</FieldLabel>
              <Input defaultValue="maya" id={`${id}-username`} />
            </Field>
          </FieldGroup>
        </SheetBody>
        <SheetFooter>
          <SheetClose>Save changes</SheetClose>
          <SheetClose variant="outline">Cancel</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
    // #endregion
  );
}
