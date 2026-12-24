import { cn } from "@codefast/ui/lib/utils";
import { buttonVariants } from "@codefast/ui/variants/button";
import type { JSX } from "react";

import { CONSENT_QUESTION } from "#components/consent-banner";

const ACTION_CLASS = cn(buttonVariants({ variant: "outline" }), "pointer-events-none min-w-24");

/**
 * The consent banner as a visitor sees it before choosing, drawn as a picture: the shell's own question, with no
 * landmark, link or button, so the page never holds a second set of privacy choices.
 *
 * @since 0.0.1
 */
export function ConsentFigure(): JSX.Element {
  return (
    <div className="flex justify-center rounded-xl bg-muted p-6">
      <figure
        aria-label="The consent banner, as a visitor sees it"
        className="m-0 flex w-full max-w-[380px] flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-popover p-4 text-sm leading-5 text-popover-foreground shadow-lg ring-1 ring-foreground/10"
      >
        <p className="m-0 flex-[1_1_280px]">
          {CONSENT_QUESTION}{" "}
          <span className="font-medium text-primary underline underline-offset-4">Privacy policy</span>
        </p>
        <div aria-hidden className="flex flex-none gap-2">
          <span className={ACTION_CLASS}>Decline</span>
          <span className={ACTION_CLASS}>Accept</span>
        </div>
      </figure>
    </div>
  );
}
