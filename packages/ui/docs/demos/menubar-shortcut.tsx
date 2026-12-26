import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarShortcut,
  MenubarTrigger,
} from "@codefast/ui/menubar";
import { useCallback, useEffect, useState } from "react";

export default function MenubarShortcutKey() {
  const [saves, setSaves] = useState(0);

  const save = useCallback(() => {
    setSaves((count) => count + 1);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const hasModifier = event.ctrlKey || event.metaKey;

      if (hasModifier && !event.shiftKey && event.key.toLowerCase() === "s") {
        // Keeps the browser from saving the page.
        event.preventDefault();
        save();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [save]);

  return (
    <div className="flex items-center gap-4">
      <Menubar defaultValue="file">
        <MenubarMenu value="file">
          <MenubarTrigger>File</MenubarTrigger>
          <MenubarContent>
            <MenubarItem onSelect={save}>
              Save <MenubarShortcut>Ctrl+S</MenubarShortcut>
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
      <output className="text-sm text-muted-foreground">Times saved: {saves}</output>
    </div>
  );
}
