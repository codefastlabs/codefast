import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@codefast/ui/collapsible";
import { FileIcon, FolderIcon, FolderOpenIcon } from "lucide-react";

interface Entry {
  readonly entries?: ReadonlyArray<Entry>;
  readonly name: string;
  readonly open?: boolean;
}

const PROJECT: ReadonlyArray<Entry> = [
  {
    entries: [
      { entries: [{ name: "button.tsx" }, { name: "card.tsx" }], name: "components", open: true },
      { entries: [{ name: "format-date.ts" }], name: "lib" },
      { name: "app.tsx" },
    ],
    name: "src",
    open: true,
  },
  { name: "package.json" },
];

function TreeEntry({ entries, name, open = false }: Entry) {
  if (entries === undefined) {
    return (
      <li className="flex h-7 items-center gap-1.5 px-2.5 text-sm">
        <FileIcon className="size-3.5 text-muted-foreground" />
        {name}
      </li>
    );
  }

  return (
    <Collapsible asChild defaultOpen={open}>
      <li>
        <CollapsibleTrigger className="group flex h-7 w-full items-center gap-1.5 rounded-md px-2.5 text-sm hover:bg-muted">
          <FolderIcon className="size-3.5 text-muted-foreground group-data-open:hidden" />
          <FolderOpenIcon className="hidden size-3.5 text-muted-foreground group-data-open:block" />
          {name}
        </CollapsibleTrigger>
        <CollapsibleContent asChild>
          <ul className="ms-4 border-s ps-1.5">
            {entries.map((entry) => (
              <TreeEntry key={entry.name} {...entry} />
            ))}
          </ul>
        </CollapsibleContent>
      </li>
    </Collapsible>
  );
}

export default function CollapsibleFileTree() {
  return (
    <ul className="w-64 rounded-lg border p-2">
      {PROJECT.map((entry) => (
        <TreeEntry key={entry.name} {...entry} />
      ))}
    </ul>
  );
}
