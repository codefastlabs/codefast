import { Button } from "@codefast/ui/button";
import { cn } from "@codefast/ui/lib/utils";
import type { LucideIcon } from "lucide-react";
import { CheckIcon, CopyIcon, XIcon } from "lucide-react";
import type { JSX } from "react";

import type { CopyState } from "#components/code/use-copy";
import { useCopy } from "#components/code/use-copy";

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
  /** The accessible name while the outcome shows. */
  readonly name?: string;
  /** What the live region says; nothing between copies, so that the next one is a change. */
  readonly status: string;
}

const OUTCOMES: Record<CopyState, Outcome> = {
  copied: {
    className: "text-success hover:text-success",
    Icon: CheckIcon,
    name: "Copied",
    status: "Copied to clipboard",
  },
  failed: {
    className: "text-destructive hover:text-destructive",
    Icon: XIcon,
    name: "Copy failed",
    status: "Copy failed. Select the code and copy it.",
  },
  idle: { className: "text-foreground", Icon: CopyIcon, status: "" },
};

/**
 * Copies text and shows the outcome for two seconds, with a phone hit area: the button swaps its icon and name, and the
 * live region beside it says the outcome of every copy.
 *
 * @since 0.0.1
 */
export function CopyButton({ label = "Copy code", text }: CopyButtonProps): JSX.Element {
  const { copy, state } = useCopy();
  const { className, Icon, name = label, status } = OUTCOMES[state];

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
