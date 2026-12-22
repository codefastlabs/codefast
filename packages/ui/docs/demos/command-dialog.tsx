import { Button } from "@codefast/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@codefast/ui/command";
import { FileTextIcon, FolderIcon, MoonIcon, SunIcon } from "lucide-react";
import { useState } from "react";

export default function CommandDialogDemo() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open command palette
      </Button>
      <CommandDialog
        description="Search for a page or an action."
        open={open}
        title="Command palette"
        onOpenChange={setOpen}
      >
        <Command label="Command palette">
          <CommandInput placeholder="Search pages and actions..." />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup heading="Pages">
              <CommandItem onSelect={() => setOpen(false)}>
                <FileTextIcon />
                <span>Release notes</span>
              </CommandItem>
              <CommandItem onSelect={() => setOpen(false)}>
                <FolderIcon />
                <span>Projects</span>
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Theme">
              <CommandItem onSelect={() => setOpen(false)}>
                <SunIcon />
                <span>Switch to light</span>
              </CommandItem>
              <CommandItem onSelect={() => setOpen(false)}>
                <MoonIcon />
                <span>Switch to dark</span>
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
