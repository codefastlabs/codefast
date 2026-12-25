import { cn } from "@codefast/ui/lib/utils";
import type { ApiBlock, ApiInline } from "@internal/docs-api/model";
import type { JSX } from "react";

import { apiHref } from "#api-anchors";
import { CODE_FRAME_CLASS, CODE_PRE_CLASS, INLINE_CODE_CLASS } from "#code-styles";
import { ExternalLinkLabel } from "#components/external-link-label";
import { ScrollRegion } from "#components/scroll-region";
import { SiteLink } from "#components/site-link";

/**
 * One run of comment text: plain, stressed, `code`, or a `{@link}` to an export's heading or to another site.
 *
 * @since 0.0.1
 */
export function ApiInlineContent({ inline }: { readonly inline: ApiInline }): JSX.Element | string {
  if (inline.kind === "text") {
    return inline.text;
  }

  if (inline.kind === "code") {
    return <code className={INLINE_CODE_CLASS}>{inline.text}</code>;
  }

  if (inline.kind === "strong") {
    return <strong>{inline.text}</strong>;
  }

  if (inline.kind === "emphasis") {
    return <em>{inline.text}</em>;
  }

  if (/^https?:\/\//.test(inline.target)) {
    return (
      <a
        // A bare URL is one long word, which a phone's column cannot hold.
        className={cn(
          "font-medium text-primary underline underline-offset-4",
          inline.text === inline.target && "wrap-anywhere",
        )}
        href={inline.target}
      >
        {inline.text}
        <ExternalLinkLabel />
      </a>
    );
  }

  const href = apiHref(inline.target);

  return href === undefined ? (
    <code className={INLINE_CODE_CLASS}>{inline.text}</code>
  ) : (
    <SiteLink className="font-medium text-primary underline underline-offset-4" to={href}>
      <code className="font-mono text-[0.875em]">{inline.text}</code>
    </SiteLink>
  );
}

/**
 * A run of comment prose, inside the element that holds it.
 *
 * @since 0.0.1
 */
export function ApiInlines({ inlines }: { readonly inlines: ReadonlyArray<ApiInline> }): JSX.Element {
  return (
    <>
      {inlines.map((inline, index) => (
        <ApiInlineContent key={index} inline={inline} />
      ))}
    </>
  );
}

/**
 * Comment prose: each paragraph and list, and fenced code from an `@example` as a plain block.
 *
 * @since 0.0.1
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
      {blocks.map((block, index) => {
        if (block.kind === "paragraph") {
          return (
            <p key={index} className={className}>
              <ApiInlines inlines={block.content} />
            </p>
          );
        }

        if (block.kind === "list") {
          const List = block.ordered ? "ol" : "ul";

          return (
            <List
              key={index}
              className={cn(className, "flex flex-col gap-1 ps-5", block.ordered ? "list-decimal" : "list-disc")}
            >
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  <ApiInlines inlines={item} />
                </li>
              ))}
            </List>
          );
        }

        return (
          <ScrollRegion
            as="pre"
            key={index}
            aria-label="Example code, scrollable"
            className={`${CODE_FRAME_CLASS} ${CODE_PRE_CLASS}`}
          >
            <code>{block.code}</code>
          </ScrollRegion>
        );
      })}
    </>
  );
}
