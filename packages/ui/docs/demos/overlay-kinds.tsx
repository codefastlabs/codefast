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
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@codefast/ui/drawer";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@codefast/ui/hover-card";
import { Input } from "@codefast/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@codefast/ui/popover";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@codefast/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@codefast/ui/tooltip";
import type { ReactNode } from "react";

interface GroupProps {
  readonly children: ReactNode;
  readonly title: string;
}

function Group({ children, title }: GroupProps) {
  return (
    <section aria-label={title} className="grid content-start gap-3">
      <p className="text-sm text-muted-foreground">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

export default function OverlayKinds() {
  return (
    <TooltipProvider>
      <div className="grid w-120 max-w-full gap-6 sm:grid-cols-2">
        <Group title="Stops the page">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Rename the project</DialogTitle>
                <DialogDescription>A short task, in the middle of the screen.</DialogDescription>
              </DialogHeader>
              <Input aria-label="Project name" defaultValue="Apollo" />
              <DialogFooter>
                <DialogClose asChild>
                  <Button>Done</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline">Alert dialog</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete the project?</AlertDialogTitle>
                <AlertDialogDescription>A question that needs an answer first.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep it</AlertDialogCancel>
                <AlertDialogAction variant="destructive">Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline">Sheet</Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Project settings</SheetTitle>
                <SheetDescription>A longer task, with the page still in sight.</SheetDescription>
              </SheetHeader>
              <SheetFooter>
                <SheetClose>Done</SheetClose>
              </SheetFooter>
            </SheetContent>
          </Sheet>
          <Drawer>
            <DrawerTrigger asChild>
              <Button variant="outline">Drawer</Button>
            </DrawerTrigger>
            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle>Share the project</DrawerTitle>
                <DrawerDescription>A few choices, near the thumb. Drag it down to close.</DrawerDescription>
              </DrawerHeader>
              <DrawerFooter>
                <DrawerClose>Done</DrawerClose>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>
        </Group>
        <Group title="Leaves the page alone">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">Popover</Button>
            </PopoverTrigger>
            <PopoverContent aria-label="Column name">
              <PopoverHeader>
                <PopoverTitle>Column name</PopoverTitle>
                <PopoverDescription>A setting next to the thing it changes.</PopoverDescription>
              </PopoverHeader>
              <Input aria-label="Column name" defaultValue="Amount" />
            </PopoverContent>
          </Popover>
          <HoverCard>
            <HoverCardTrigger asChild>
              <Button asChild variant="outline">
                <a href="/components/overlay/hover-card">Hover card</a>
              </Button>
            </HoverCardTrigger>
            <HoverCardContent>A preview of the page this link opens.</HoverCardContent>
          </HoverCard>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline">Tooltip</Button>
            </TooltipTrigger>
            <TooltipContent>A few words about the control</TooltipContent>
          </Tooltip>
        </Group>
      </div>
    </TooltipProvider>
  );
}
