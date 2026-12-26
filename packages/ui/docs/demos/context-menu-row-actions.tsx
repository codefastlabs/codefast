import { Button } from "@codefast/ui/button";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@codefast/ui/context-menu";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@codefast/ui/dropdown-menu";
import { ClipboardPasteIcon, CopyIcon, EllipsisIcon, ScissorsIcon, TrashIcon } from "lucide-react";
import { useState } from "react";

const FOLDERS = ["Contracts", "Invoices", "Photos"];

const ACTIONS = [
  { icon: CopyIcon, name: "Copy", variant: "default" },
  { icon: ScissorsIcon, name: "Cut", variant: "default" },
  { icon: ClipboardPasteIcon, name: "Paste", variant: "default" },
  { icon: TrashIcon, name: "Delete", variant: "destructive" },
] as const;

export default function ContextMenuRowActions() {
  const [lastAction, setLastAction] = useState("none yet");

  return (
    <div className="grid w-72 max-w-full gap-3 text-sm">
      <ul className="grid gap-1">
        {FOLDERS.map((folder) => (
          <li className="flex rounded-md border has-data-open:bg-muted" key={folder}>
            <ContextMenu>
              <ContextMenuTrigger className="flex-1 py-1.5 ps-3">{folder}</ContextMenuTrigger>
              <ContextMenuContent>
                {ACTIONS.map(({ icon: Icon, name, variant }) => (
                  <ContextMenuItem
                    key={name}
                    variant={variant}
                    onSelect={() => {
                      setLastAction(`${name} ${folder}`);
                    }}
                  >
                    <Icon />
                    {name}
                  </ContextMenuItem>
                ))}
              </ContextMenuContent>
            </ContextMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button aria-label={`Actions for ${folder}`} size="icon" variant="ghost">
                  <EllipsisIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {ACTIONS.map(({ icon: Icon, name, variant }) => (
                  <DropdownMenuItem
                    key={name}
                    variant={variant}
                    onSelect={() => {
                      setLastAction(`${name} ${folder}`);
                    }}
                  >
                    <Icon />
                    {name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        ))}
      </ul>
      <output className="text-muted-foreground">Last action: {lastAction}</output>
    </div>
  );
}
