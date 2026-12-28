import { cn } from "@codefast/ui/lib/utils";
import type { ApiBlock, ApiInline } from "@internal/docs-api/model";
import type { JSX } from "react";

import { apiHref } from "#data/api-anchors";
import { CodeSnippet } from "#parts/code/code-snippet";
import { INLINE_CODE_CLASS } from "#parts/code/code-styles";
import { ExternalLinkLabel } from "#parts/external-link-label";
import { SiteLink } from "#parts/site-link";

/**
 * A name from the package, as a link to its section, or as code when it is no export.
 *
 * @since 0.0.0
 */
export function ApiReference({
  label,
  name,
}: {
  /** What to show for the name, which it is without one. */
  readonly label?: string | undefined;
  readonly name: string;
}): JSX.Element {
  const href = apiHref(name);

  return href === undefined ? (
    <code className={INLINE_CODE_CLASS}>{label ?? name}</code>
  ) : (
    <SiteLink className="font-medium text-primary underline underline-offset-4" to={href}>
      <code className="font-mono text-[0.875em]">{label ?? name}</code>
    </SiteLink>
  );
}

/** One run of comment text: plain, stressed, `code`, or a `{@link}` to an export's heading or to another site. */
function ApiInlineContent({ inline }: { readonly inline: ApiInline }): JSX.Element | string {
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

  return <ApiReference label={inline.text} name={inline.target} />;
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
          <CodeSnippet key={index} aria-label="Example code, scrollable">
            {block.code}
          </CodeSnippet>
        );
      })}
    </>
  );
}
