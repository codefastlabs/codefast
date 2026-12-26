import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@codefast/ui/attachment";
import { Button } from "@codefast/ui/button";
import { Spinner } from "@codefast/ui/spinner";
import { FileTextIcon, PaperclipIcon, XIcon } from "lucide-react";
import { useRef, useState } from "react";

interface Upload {
  readonly id: string;
  readonly name: string;
  readonly size: number;
  readonly state: "idle" | "uploading" | "done";
}

const UPLOADS: ReadonlyArray<Upload> = [
  { id: "contract", name: "contract.pdf", size: 240_000, state: "done" },
  { id: "photos", name: "site-photos.zip", size: 5_800_000, state: "uploading" },
];

const STEPS = { done: "Uploaded", idle: "Ready to upload", uploading: "Uploading" } as const;

function formatSize(bytes: number): string {
  return bytes < 1_000_000 ? `${Math.round(bytes / 1000)} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`;
}

export default function AttachmentUpload() {
  const [uploads, setUploads] = useState(UPLOADS);
  const addRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  function add(files: ReadonlyArray<File>) {
    // Your app starts sending the files here, and sets the state of each as it goes.
    const added = files.map(({ name, size }) => ({ id: crypto.randomUUID(), name, size, state: "idle" }) as const);

    setUploads([...uploads, ...added]);
  }

  // The button that has the focus goes with its card, so the focus moves to the next one first.
  function remove(index: number) {
    const buttons = listRef.current?.querySelectorAll("button") ?? [];
    const next = buttons[index + 1] ?? buttons[index - 1] ?? addRef.current;

    next?.focus();
    setUploads(uploads.filter((_, position) => position !== index));
  }

  return (
    <div className="flex w-80 flex-col items-start gap-3">
      <ul ref={listRef} className="flex w-full flex-col gap-2">
        {uploads.map(({ id, name, size, state }, index) => (
          <li key={id}>
            <Attachment className="w-full" state={state}>
              <AttachmentMedia>{state === "uploading" ? <Spinner /> : <FileTextIcon />}</AttachmentMedia>
              <AttachmentContent>
                <AttachmentTitle>{name}</AttachmentTitle>
                <AttachmentDescription>
                  {formatSize(size)} · {STEPS[state]}
                </AttachmentDescription>
              </AttachmentContent>
              <AttachmentActions>
                <AttachmentAction
                  aria-label={`Remove ${name}`}
                  onClick={() => {
                    remove(index);
                  }}
                >
                  <XIcon />
                </AttachmentAction>
              </AttachmentActions>
            </Attachment>
          </li>
        ))}
      </ul>
      <input
        ref={inputRef}
        hidden
        multiple
        type="file"
        onChange={(event) => {
          add([...(event.target.files ?? [])]);
          // The same file can then be chosen again after it was removed.
          event.target.value = "";
        }}
      />
      <Button ref={addRef} variant="outline" onClick={() => inputRef.current?.click()}>
        <PaperclipIcon data-icon="inline-start" />
        Add files
      </Button>
    </div>
  );
}
