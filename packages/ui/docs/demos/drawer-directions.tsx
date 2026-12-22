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

const DIRECTIONS = ["top", "right", "bottom", "left"] as const;

export default function DrawerDirections() {
  return (
    <div className="flex flex-wrap gap-2">
      {DIRECTIONS.map((direction) => (
        <Drawer defaultOpen={direction === "bottom"} direction={direction} key={direction}>
          <DrawerTrigger asChild>
            <Button className="capitalize" variant="outline">
              {direction}
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Filters</DrawerTitle>
              <DrawerDescription>This drawer opens from the {direction} edge.</DrawerDescription>
            </DrawerHeader>
            <DrawerFooter>
              <DrawerClose variant="outline">Close</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      ))}
    </div>
  );
}
