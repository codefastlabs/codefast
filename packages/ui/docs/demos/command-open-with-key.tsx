import { Button } from "@codefast/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@codefast/ui/command";
import { Kbd, KbdGroup } from "@codefast/ui/kbd";
import { FilePlusIcon, SettingsIcon, UserPlusIcon } from "lucide-react";
import { useEffect, useState } from "react";

const COMMANDS = [
  { icon: FilePlusIcon, name: "New file" },
  { icon: UserPlusIcon, name: "Invite a teammate" },
  { icon: SettingsIcon, name: "Open settings" },
];

export default function CommandOpenWithKey() {
  const [open, setOpen] = useState(false);
  const [lastCommand, setLastCommand] = useState("none yet");

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "j" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((isOpen) => !isOpen);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div className="flex flex-col items-center gap-3 text-sm">
      <Button
        variant="outline"
        onClick={() => {
          setOpen(true);
        }}
      >
        Run a command
        <KbdGroup>
          <Kbd>⌘</Kbd>
          <Kbd>J</Kbd>
        </KbdGroup>
      </Button>
      <output className="text-muted-foreground">Last command: {lastCommand}</output>
      <CommandDialog description="Search for a command to run." open={open} title="Commands" onOpenChange={setOpen}>
        <Command label="Commands" vimBindings={false}>
          <CommandInput placeholder="Search commands" />
          <CommandList>
            <CommandEmpty>No command found.</CommandEmpty>
            <CommandGroup>
              {COMMANDS.map(({ icon: Icon, name }) => (
                <CommandItem
                  key={name}
                  onSelect={() => {
                    setLastCommand(name);
                    setOpen(false);
                  }}
                >
                  <Icon />
                  {name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </div>
  );
}
