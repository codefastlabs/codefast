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
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@codefast/ui/drawer";
import { Field, FieldLabel } from "@codefast/ui/field";
import { useMediaQuery } from "@codefast/ui/hooks/use-media-query";
import { Input } from "@codefast/ui/input";
import type { ComponentProps } from "react";
import { useId, useState } from "react";

export default function DrawerOrDialog() {
  const id = useId();
  const isWide = useMediaQuery("(min-width: 640px)");
  const [open, setOpen] = useState(true);
  const [email, setEmail] = useState("maya@example.com");
  const [savedEmail, setSavedEmail] = useState(email);

  const save: ComponentProps<"form">["onSubmit"] = (event) => {
    event.preventDefault();
    setSavedEmail(email);
    setOpen(false);
  };

  const trigger = <Button variant="outline">Change email</Button>;

  const field = (
    <Field>
      <FieldLabel htmlFor={id}>Email</FieldLabel>
      <Input
        autoComplete="email"
        id={id}
        required
        type="email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
        }}
      />
    </Field>
  );

  return (
    <div className="flex flex-col items-start gap-3 text-sm">
      <p>{savedEmail}</p>
      {isWide ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>{trigger}</DialogTrigger>
          <DialogContent>
            <form className="contents" onSubmit={save}>
              <DialogHeader>
                <DialogTitle>Change email</DialogTitle>
                <DialogDescription>We send your receipts there.</DialogDescription>
              </DialogHeader>
              {field}
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Close</Button>
                </DialogClose>
                <Button type="submit">Save</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      ) : (
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerTrigger asChild>{trigger}</DrawerTrigger>
          <DrawerContent>
            <form className="contents" onSubmit={save}>
              <DrawerHeader>
                <DrawerTitle>Change email</DrawerTitle>
                <DrawerDescription>We send your receipts there.</DrawerDescription>
              </DrawerHeader>
              <DrawerBody className="pb-1">{field}</DrawerBody>
              <DrawerFooter>
                <Button type="submit">Save</Button>
                <DrawerClose variant="outline">Close</DrawerClose>
              </DrawerFooter>
            </form>
          </DrawerContent>
        </Drawer>
      )}
    </div>
  );
}
