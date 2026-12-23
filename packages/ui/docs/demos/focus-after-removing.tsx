import { Button } from "@codefast/ui/button";
import { XIcon } from "lucide-react";
import { useRef, useState } from "react";

const FILES = ["report.pdf", "budget.xlsx", "photo.jpg"];

export default function FocusAfterRemoving() {
  const [files, setFiles] = useState(FILES);
  const listRef = useRef<HTMLUListElement>(null);
  const restoreRef = useRef<HTMLButtonElement>(null);

  // #region remove
  function remove(index: number) {
    const buttons = listRef.current?.querySelectorAll("button") ?? [];
    const next = buttons[index + 1] ?? buttons[index - 1] ?? restoreRef.current;

    next?.focus();
    setFiles(files.filter((_, position) => position !== index));
  }
  // #endregion

  return (
    <div className="grid w-72 max-w-full gap-3">
      <ul className="grid gap-1" ref={listRef}>
        {files.map((file, index) => (
          <li className="flex items-center justify-between rounded-md border ps-3 text-sm" key={file}>
            {file}
            <Button
              aria-label={`Remove ${file}`}
              size="icon"
              variant="ghost"
              onClick={() => {
                remove(index);
              }}
            >
              <XIcon />
            </Button>
          </li>
        ))}
      </ul>
      <Button
        ref={restoreRef}
        variant="outline"
        onClick={() => {
          setFiles(FILES);
        }}
      >
        Restore all files
      </Button>
    </div>
  );
}
