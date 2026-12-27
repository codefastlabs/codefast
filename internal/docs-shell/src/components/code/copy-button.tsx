import { Button } from "@codefast/ui/button";
import { cn } from "@codefast/ui/lib/utils";
import type { LucideIcon } from "lucide-react";
import { CheckIcon, CopyIcon, XIcon } from "lucide-react";
import type { JSX } from "react";

import type { CopyState } from "#components/code/use-copy";
import { useCopy } from "#components/code/use-copy";
import { useMessages } from "#messages/context";

/**
 * Props for {@link CopyButton}.
 *
 * @since 0.0.1
 */
export interface CopyButtonProps {
  /** The accessible name while idle, such as "Copy output"; "Copy code" by default. */
  readonly label?: string | undefined;
  readonly text: string;
}

interface Outcome {
  /** The outcome colors the icon, which a panel's header row would mute. */
  readonly className: string;
  readonly Icon: LucideIcon;
}

const OUTCOMES: Record<CopyState, Outcome> = {
  copied: { className: "text-success hover:text-success", Icon: CheckIcon },
  failed: { className: "text-destructive hover:text-destructive", Icon: XIcon },
  idle: { className: "text-foreground", Icon: CopyIcon },
};

/**
 * Copies text and shows the outcome for two seconds, with a phone hit area: the button swaps its icon and name, and the
 * live region beside it says the outcome of every copy.
 *
 * @since 0.0.1
 */
export function CopyButton({ label, text }: CopyButtonProps): JSX.Element {
  const { code } = useMessages();
  const { copy, state } = useCopy();
  const { className, Icon } = OUTCOMES[state];
  const { name, status } = {
    copied: { name: code.copied, status: code.copiedStatus },
    failed: { name: code.failed, status: code.failedStatus },
    // Nothing to say between copies, so that the next one is a change.
    idle: { name: label ?? code.copy, status: "" },
  }[state];

  return (
    <>
      <Button
        aria-label={name}
        className={cn("hit-area", className)}
        data-state={state}
        size="icon-sm"
        variant="ghost"
        onClick={() => {
          copy(() => navigator.clipboard.writeText(text));
        }}
      >
        <Icon aria-hidden />
      </Button>
      <output aria-live="polite" className="sr-only">
        {status}
      </output>
    </>
  );
}
