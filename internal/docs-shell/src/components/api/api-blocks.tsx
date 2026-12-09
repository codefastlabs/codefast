import type { ApiBlock, ApiInline } from "@internal/docs-api/model";
import { Link } from "@tanstack/react-router";
import type { JSX } from "react";

import { apiHref } from "#api-anchors";
import { ExternalLinkLabel } from "#components/external-link-label";

const CODE_CLASS = "rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.875em]";

/**
 * One run of comment text: plain, `code`, or a `{@link}` to an export's heading or to another site.
 */
export function ApiInlineContent({ inline }: { readonly inline: ApiInline }): JSX.Element | string {
  if (inline.kind === "text") {
    return inline.text;
  }

  if (inline.kind === "code") {
    return <code className={CODE_CLASS}>{inline.text}</code>;
  }

  if (/^https?:\/\//.test(inline.target)) {
    return (
      <a className="font-medium text-primary underline underline-offset-4" href={inline.target}>
        {inline.text}
        <ExternalLinkLabel />
      </a>
    );
  }

  const href = apiHref(inline.target);

  return href === undefined ? (
    <code className={CODE_CLASS}>{inline.text}</code>
  ) : (
    <Link className="font-medium text-primary underline underline-offset-4" to={href}>
      <code className="font-mono text-[0.875em]">{inline.text}</code>
    </Link>
  );
}

/**
 * Comment prose: each paragraph, and fenced code from an `@example` as a plain block.
 */
export function ApiBlocks({
  blocks,
  className = "text-pretty",
}: {
  readonly blocks: ReadonlyArray<ApiBlock>;
  readonly className?: string | undefined;
}): JSX.Element {
  return (
    <>
      {blocks.map((block, index) =>
        block.kind === "paragraph" ? (
          <p key={index} className={className}>
            {block.content.map((inline, inlineIndex) => (
              <ApiInlineContent key={inlineIndex} inline={inline} />
            ))}
          </p>
        ) : (
          <pre
            key={index}
            aria-label="Example code, scrollable"
            className="overflow-x-auto rounded-xl border border-border bg-card p-4 font-mono text-[13px] leading-6"
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be reachable by keyboard
            tabIndex={0}
          >
            <code>{block.code}</code>
          </pre>
        ),
      )}
    </>
  );
}
