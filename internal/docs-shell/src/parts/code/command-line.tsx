import { cn } from "@codefast/ui/lib/utils";
import type { JSX } from "react";

import { CopyButton } from "#parts/code/copy-button";
import { ScrollRegion } from "#parts/scroll-region";

/** The line draws the focus ring of the command in it, whose own ring would fade out with its end. */
const LINE_CLASS =
  "flex min-w-0 flex-auto items-baseline gap-2 font-mono text-sm leading-6 has-[pre:focus-visible]:outline-2 has-[pre:focus-visible]:outline-ring";

/**
 * Props for {@link CommandLine}.
 *
 * @since 0.0.1
 */
export interface CommandLineProps {
  /** What a screen reader calls the command while it scrolls, such as "pnpm install command". */
  readonly "aria-label": string;
  /** The command, without the `$` before it. */
  readonly children: string;
}

/**
 * Props for {@link CommandRow}.
 *
 * @since 0.0.1
 */
export interface CommandRowProps extends CommandLineProps {
  /** The copy button's accessible name while idle, such as "Copy install command for ui". */
  readonly copyLabel: string;
}

/** Props for {@link Line}. */
interface LineProps extends CommandLineProps {
  /** The room around the line, and where its focus ring lies. */
  readonly className: string;
}

function Line({ "aria-label": label, children, className }: LineProps): JSX.Element {
  return (
    // A command reads from left to right in every language.
    <div className={cn(LINE_CLASS, className)} dir="ltr">
      <span aria-hidden className="text-muted-foreground select-none">
        $
      </span>
      <ScrollRegion aria-label={label} as="pre" className="line-fade-4 min-w-0 flex-auto focus-visible:outline-none">
        <code>{children}</code>
      </ScrollRegion>
    </div>
  );
}

/**
 * A command in a code panel, on one line: what does not fit fades out at the frame and scrolls sideways, with no
 * scrollbar. Code of several lines goes in a `CodePre`.
 *
 * @since 0.0.1
 */
export function CommandLine(props: CommandLineProps): JSX.Element {
  return (
    <Line
      {...props}
      className="rounded-b-[calc(var(--radius-xl)-1px)] py-4 ps-4 has-[pre:focus-visible]:-outline-offset-2"
    />
  );
}

/**
 * A command on a card: the line of {@link CommandLine} in a row of its own, with its copy button at the end.
 *
 * @since 0.0.1
 */
export function CommandRow({ children, copyLabel, ...props }: CommandRowProps): JSX.Element {
  return (
    // The row has the color a ghost button takes on hover, so the button in it takes a stronger one.
    <div className="flex min-h-8 items-center gap-1 rounded-lg bg-muted py-1 ps-2 pe-0.5 [&_button]:hover:bg-foreground/10">
      <Line {...props} className="rounded-sm has-[pre:focus-visible]:outline-offset-2">
        {children}
      </Line>
      <CopyButton label={copyLabel} text={children} />
    </div>
  );
}
