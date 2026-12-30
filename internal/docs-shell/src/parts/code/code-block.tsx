import { cn } from "@codefast/ui/lib/utils";
import type { ComponentProps, Context, JSX, ReactNode } from "react";
import { createContext, isValidElement, use } from "react";

import { useMessages } from "#messages/context";
import { CodePre } from "#parts/code/code-pre";
import { CODE_FRAME_CLASS, CODE_HEAD_CLASS } from "#parts/code/code-styles";
import { CopyButton } from "#parts/code/copy-button";

/**
 * What a tag puts in the header of the code blocks inside it.
 *
 * @since 0.0.1
 */
export interface CodeBlockHeader {
  readonly code?: string | undefined;
  readonly label?: ReactNode;
  /** What the code is, for the scrolling region's accessible name; the label by default. */
  readonly name?: string | undefined;
}

/**
 * The header a tag gives the code blocks inside it, such as a demo's file path; MDX's own fences use their language.
 *
 * @since 0.0.1
 */
export const CodeBlockHeaderContext: Context<CodeBlockHeader | undefined> = createContext<CodeBlockHeader | undefined>(
  undefined,
);

/**
 * Set by a tag that frames its own code, such as `Example`'s tabs, so MDX's `<pre>` inside it renders without a block.
 *
 * @since 0.0.1
 */
export const BareCodeContext: Context<boolean> = createContext(false);

/**
 * Props for {@link CodeBlock}.
 *
 * @since 0.0.1
 */
export interface CodeBlockProps extends ComponentProps<"figure"> {
  /** The raw code, for copying; read from the highlighted `<pre>` when omitted. */
  readonly code?: string | undefined;
  /** What the header shows: a file name or the language. */
  readonly label?: ReactNode;
  /** The copy button's accessible name while idle; "Copy code" by default. */
  readonly copyLabel?: string | undefined;
}

/**
 * A code panel with one view: a header that names it, a copy button, and the code in a `CodePre` or a command in a
 * `CommandLine`.
 *
 * @since 0.0.1
 */
export function CodeBlock({ children, className, code, copyLabel, label, ...props }: CodeBlockProps): JSX.Element {
  return (
    <figure className={cn(CODE_FRAME_CLASS, className)} data-slot="code-block" {...props}>
      <figcaption className={cn(CODE_HEAD_CLASS, "ps-3")}>
        <span className="truncate font-mono">{label}</span>
        <CopyButton label={copyLabel} text={code ?? textOf(children)} />
      </figcaption>
      {children}
    </figure>
  );
}

/**
 * Renders MDX's `<pre>`: Shiki's highlighted markup in a `CodePre` inside a {@link CodeBlock}.
 *
 * @since 0.0.1
 */
export function Pre({ children, className, ...props }: ComponentProps<"pre">): JSX.Element {
  const language = (props as Record<string, unknown>)["data-language"];
  const header = use(CodeBlockHeaderContext);
  const bare = use(BareCodeContext);
  const messages = useMessages();
  const name = header?.name ?? (typeof header?.label === "string" ? header.label : undefined);
  const pre = (
    <CodePre {...props} aria-label={messages.code.scrolls(name)} className={className}>
      {children}
    </CodePre>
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
