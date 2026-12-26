import type { JSX, ReactNode } from "react";

import { CodePre } from "#components/code/code-pre";
import { CODE_FRAME_CLASS } from "#components/code/code-styles";

/**
 * Props for {@link CodeSnippet}.
 *
 * @since 0.0.1
 */
export interface CodeSnippetProps {
  /** What a screen reader calls the box, such as "Example code, scrollable". */
  readonly "aria-label": string;
  readonly children: ReactNode;
}

/**
 * A code panel with neither a header nor a copy button, for code that something beside it already names, such as an
 * example in a comment.
 *
 * @since 0.0.1
 */
export function CodeSnippet({ "aria-label": label, children }: CodeSnippetProps): JSX.Element {
  return (
    <div className={CODE_FRAME_CLASS}>
      {/* With no header above it, the box has the frame's corners all round. */}
      <CodePre aria-label={label} className="rounded-[inherit]">
        <code>{children}</code>
      </CodePre>
    </div>
  );
}
