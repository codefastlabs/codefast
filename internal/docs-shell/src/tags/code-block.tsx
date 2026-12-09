import { cn } from "@codefast/ui/lib/utils";
import type { ComponentProps, Context, JSX, ReactNode } from "react";
import { createContext, isValidElement, use, useState } from "react";

import { CopyButton } from "#tags/copy-button";

/**
 * What a tag puts in the header of the code blocks inside it.
 */
export interface CodeBlockHeader {
  readonly code?: string | undefined;
  readonly label?: ReactNode;
}

/**
 * The header a tag gives the code blocks inside it, such as a demo's file path; MDX's own fences use their language.
 */
export const CodeBlockHeaderContext: Context<CodeBlockHeader | undefined> = createContext<CodeBlockHeader | undefined>(
  undefined,
);

/**
 * Set by a tag that frames its own code, such as `Example`'s tabs, so MDX's `<pre>` inside it renders without a block.
 */
export const BareCodeContext: Context<boolean> = createContext(false);

/**
 * Props for {@link CodeBlock}.
 */
export interface CodeBlockProps extends ComponentProps<"figure"> {
  /** The raw code, for copying; read from the highlighted `<pre>` when omitted. */
  readonly code?: string | undefined;
  /** What the header shows: a file name or the language. */
  readonly label?: ReactNode;
}

/**
 * A highlighted code block with a header, a copy button and one live region for the copy outcome.
 */
export function CodeBlock({ children, className, code, label, ...props }: CodeBlockProps): JSX.Element {
  const [status, setStatus] = useState("");
  const text = code ?? textOf(children);

  return (
    <figure
      className={cn("not-prose my-6 overflow-hidden rounded-xl border border-border bg-card", className)}
      data-slot="code-block"
      {...props}
    >
      <figcaption className="flex min-h-11 items-center justify-between gap-2 border-b border-border ps-4 pe-1.5">
        <span className="truncate font-mono text-xs text-muted-foreground">{label}</span>
        <CopyButton text={text} onStatus={setStatus} />
      </figcaption>
      {children}
      <output aria-live="polite" className="sr-only">
        {status}
      </output>
    </figure>
  );
}

/**
 * Renders MDX's `<pre>`: Shiki's highlighted markup inside a {@link CodeBlock}, scrolling in its own focusable region.
 */
export function Pre({ children, className, ...props }: ComponentProps<"pre">): JSX.Element {
  const language = (props as Record<string, unknown>)["data-language"];
  const header = use(CodeBlockHeaderContext);
  const bare = use(BareCodeContext);
  const pre = (
    <pre
      aria-label="Code, scrollable"
      className={cn(
        "overflow-x-auto p-4 font-mono text-[13px] leading-6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        className,
      )}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be reachable by keyboard
      tabIndex={0}
      {...props}
    >
      {children}
    </pre>
  );

  if (bare) {
    return pre;
  }

  return (
    <CodeBlock code={header?.code} label={header?.label ?? (typeof language === "string" ? language : undefined)}>
      {pre}
    </CodeBlock>
  );
}

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map((child: ReactNode) => textOf(child)).join("");
  }

  if (isValidElement<{ children?: ReactNode }>(node)) {
    return textOf(node.props.children);
  }

  return "";
}
