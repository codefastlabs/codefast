import { Button } from "@codefast/ui/button";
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

const RULES = [
  [
    "Arriving",
    "Come any time after 3 pm. The key is in the box beside the door, and we send you the code that morning.",
  ],
  ["Quiet hours", "The neighbors sleep early. Please keep music and voices down from 10 pm to 8 am."],
  ["Kitchen", "Use anything you find in the cupboards. Wash up before you leave, or start the dishwasher."],
  ["Smoking", "Smoke on the balcony, never inside. The ashtray is under the bench."],
  ["Pets", "One small dog is welcome. Tell us first, so that we can put away the rugs."],
  ["Leaving", "Be out by 11 am, close the windows and put the key back in the box."],
] as const;

export default function DrawerLongContent() {
  return (
    <Drawer defaultOpen>
      <DrawerTrigger asChild>
        <Button variant="outline">House rules</Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>House rules</DrawerTitle>
          <DrawerDescription>Read them before you book.</DrawerDescription>
        </DrawerHeader>
        <DrawerBody className="flex flex-col gap-4">
          {RULES.map(([title, text]) => (
            <section key={title}>
              <h3 className="font-medium">{title}</h3>
              <p className="text-muted-foreground">{text}</p>
            </section>
          ))}
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose>Accept the rules</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
