import { cn } from "@codefast/ui/lib/utils";
import { buttonVariants } from "@codefast/ui/variants/button";
import type { JSX } from "react";

import { useMessages } from "#messages/context";

const ACTION_CLASS = cn(buttonVariants({ variant: "outline" }), "pointer-events-none min-w-24 max-md:flex-1");

/**
 * The consent banner as a visitor sees it before choosing, drawn as a picture: the shell's own question, with no
 * landmark, link or button, so the page never holds a second set of privacy choices.
 *
 * @since 0.0.1
 */
export function ConsentFigure(): JSX.Element {
  const { consent } = useMessages();

  return (
    <div className="flex justify-center rounded-xl bg-muted p-6">
      <figure
        aria-label={consent.figure}
        className="m-0 flex w-full max-w-[380px] flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-popover p-4 text-sm leading-5 text-popover-foreground shadow-lg ring-1 ring-foreground/10"
      >
        <p className="m-0 flex-[1_1_280px]">
          {consent.question}{" "}
          <span className="font-medium text-primary underline underline-offset-4">{consent.policy}</span>
        </p>
        <div aria-hidden className="flex flex-none gap-2 max-md:w-full">
          <span className={ACTION_CLASS}>{consent.decline}</span>
          <span className={ACTION_CLASS}>{consent.accept}</span>
        </div>
      </figure>
    </div>
  );
}
