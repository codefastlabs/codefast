import { Button } from "@codefast/ui/button";
import { cn } from "@codefast/ui/lib/utils";
import { CheckIcon, CopyIcon, XIcon } from "lucide-react";
import type { ComponentProps, JSX } from "react";
import { useEffect, useState } from "react";

type CopyState = "copied" | "failed" | "idle";

/**
 * Props for {@link CopyButton}.
 *
 * @since 0.0.1
 */
export interface CopyButtonProps extends Omit<ComponentProps<typeof Button>, "children" | "onClick"> {
  /** Accessible name while idle, such as "Copy code". */
  readonly label?: string | undefined;
  /** Writes the result into the code block's live region. */
  readonly onStatus?: ((message: string) => void) | undefined;
  readonly text: string;
}

/** The outcome colors the icon, which the block's header row would mute. */
const COLOR: Record<CopyState, string> = {
  copied: "text-success hover:text-success",
  failed: "text-destructive hover:text-destructive",
  idle: "text-foreground",
};

const STATUS: Record<Exclude<CopyState, "idle">, string> = {
  copied: "Copied to clipboard",
  failed: "Copy failed. Select the code and copy it.",
};

/**
 * Copies text and shows the outcome for two seconds, with a phone hit area; the block's live region announces it, the
 * button only swaps its icon and name.
 *
 * @since 0.0.1
 */
export function CopyButton({ className, label = "Copy code", onStatus, text, ...props }: CopyButtonProps): JSX.Element {
  const [state, setState] = useState<CopyState>("idle");

  useEffect(() => {
    if (state === "idle") {
      return;
    }

    const timer = setTimeout(() => {
      setState("idle");
    }, 2000);

    return () => {
      clearTimeout(timer);
    };
  }, [state]);

  const ariaLabel = state === "idle" ? label : state === "copied" ? "Copied" : "Copy failed";

  return (
    <Button
      aria-label={ariaLabel}
      className={cn("hit-area", COLOR[state], className)}
      data-state={state}
      size="icon-sm"
      variant="ghost"
      {...props}
      onClick={() => {
        navigator.clipboard.writeText(text).then(
          () => {
            setState("copied");
            onStatus?.(STATUS.copied);
          },
          () => {
            setState("failed");
            onStatus?.(STATUS.failed);
          },
        );
      }}
    >
      {state === "copied" ? (
        <CheckIcon aria-hidden />
      ) : state === "failed" ? (
        <XIcon aria-hidden />
      ) : (
        <CopyIcon aria-hidden />
      )}
    </Button>
  );
}
