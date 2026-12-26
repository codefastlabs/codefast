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
import { useId, useState } from "react";

const CUSTOMER = {
  Company: "Northwind",
  Contact: "Ana Silva",
  Email: "ana@example.com",
  Phone: "+351 555 0142",
  Street: "Rua das Flores 12",
  City: "Porto",
  "Postal code": "4050-262",
  Country: "Portugal",
};

export default function SheetLongForm() {
  const id = useId();
  const [open, setOpen] = useState(true);
  const [customer, setCustomer] = useState(Object.entries(CUSTOMER));

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline">Edit {customer[0]?.[1]}</Button>
      </SheetTrigger>
      <SheetContent>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);

            setCustomer(
              customer.map(([label, value]) => {
                const typed = form.get(label);

                return [label, typeof typed === "string" ? typed : value];
              }),
            );
            setOpen(false);
          }}
        >
          <SheetHeader>
            <SheetTitle>Edit customer</SheetTitle>
            <SheetDescription>New invoices use these details.</SheetDescription>
          </SheetHeader>
          <SheetBody className="pb-1">
            <FieldGroup className="gap-3">
              {customer.map(([label, value]) => (
                <Field key={label}>
                  <FieldLabel htmlFor={`${id}-${label}`}>{label}</FieldLabel>
                  <Input defaultValue={value} id={`${id}-${label}`} name={label} />
                </Field>
              ))}
            </FieldGroup>
          </SheetBody>
          <SheetFooter>
            <Button type="submit">Save</Button>
            <SheetClose variant="outline">Cancel</SheetClose>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
