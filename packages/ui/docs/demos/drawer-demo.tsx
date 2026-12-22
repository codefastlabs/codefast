// #region usage
import { Button } from "@codefast/ui/button";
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
// #endregion

export default function DrawerDemo() {
  return (
    // #region usage
    <Drawer>
      <DrawerTrigger asChild>
        <Button variant="outline">Share document</Button>
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto w-full max-w-sm">
          <DrawerHeader>
            <DrawerTitle>Share document</DrawerTitle>
            <DrawerDescription>Anyone with the link can view this document.</DrawerDescription>
          </DrawerHeader>
          <DrawerFooter>
            <Button>Copy link</Button>
            <DrawerClose variant="outline">Cancel</DrawerClose>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
    // #endregion
  );
}
