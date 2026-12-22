// #region usage
import { Button } from "@codefast/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@codefast/ui/drawer";
// #endregion

export default function DrawerUsage() {
  return (
    // #region usage
    <Drawer>
      <DrawerTrigger asChild>
        <Button variant="outline">Share</Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Share document</DrawerTitle>
          <DrawerDescription>Anyone with the link can view this document.</DrawerDescription>
        </DrawerHeader>
      </DrawerContent>
    </Drawer>
    // #endregion
  );
}
