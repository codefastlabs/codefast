import type { JSX, ReactNode } from "react";

import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogTitle } from "#components/alert-dialog";
import { Dialog, DialogContent, DialogTitle } from "#components/dialog";
import { Drawer, DrawerContent, DrawerTitle } from "#components/drawer";
import { Sheet, SheetContent, SheetTitle } from "#components/sheet";

interface OverlayProps {
  readonly children?: ReactNode;
  readonly onCloseAutoFocus?: ((event: Event) => void) | undefined;
  readonly onOpenChange?: (open: boolean) => void;
  readonly open?: boolean;
}

function RenameDialog({ children, onCloseAutoFocus, ...root }: OverlayProps): JSX.Element {
  return (
    <Dialog {...root}>
      <DialogContent aria-describedby={undefined} onCloseAutoFocus={onCloseAutoFocus}>
        <DialogTitle>Rename</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** The parts that open over the page and hold the focus, each with a title and what a test puts in it. */
const OVERLAYS: ReadonlyArray<[string, (props: OverlayProps) => JSX.Element]> = [
  ["Dialog", RenameDialog],
  [
    "AlertDialog",
    ({ children, onCloseAutoFocus, ...root }) => (
      <AlertDialog {...root}>
        <AlertDialogContent aria-describedby={undefined} onCloseAutoFocus={onCloseAutoFocus}>
          <AlertDialogTitle>Rename</AlertDialogTitle>
          {children}
          <AlertDialogCancel>Cancel</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    ),
  ],
  [
    "Drawer",
    ({ children, onCloseAutoFocus, ...root }) => (
      <Drawer {...root}>
        {/* jsdom plays no animation, so Vaul's would never end. */}
        <DrawerContent
          aria-describedby={undefined}
          style={{ animationName: "none" }}
          onCloseAutoFocus={onCloseAutoFocus}
        >
          <DrawerTitle>Rename</DrawerTitle>
          {children}
        </DrawerContent>
      </Drawer>
    ),
  ],
  [
    "Sheet",
    ({ children, onCloseAutoFocus, ...root }) => (
      <Sheet {...root}>
        <SheetContent aria-describedby={undefined} onCloseAutoFocus={onCloseAutoFocus}>
          <SheetTitle>Rename</SheetTitle>
          {children}
        </SheetContent>
      </Sheet>
    ),
  ],
];

export { OVERLAYS, RenameDialog };
export type { OverlayProps };
