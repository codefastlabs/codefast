import { cn } from "@codefast/ui/lib/utils";
import { FileCodeIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";

import { ExternalLinkLabel } from "#parts/external-link-label";
import { githubBlobUrl } from "#site/github";
import { useSite } from "#site/site-context";

/**
 * A section heading on a generated reference page, such as a command's or a preset's.
 *
 * @since 0.0.1
 */
export const REFERENCE_H2_CLASS = "mt-3 scroll-mt-[calc(var(--header-height)+1.5rem)] text-xl font-semibold";

/**
 * Props for {@link SourceCaption}.
 *
 * @since 0.0.1
 */
export interface SourceCaptionProps {
  readonly children: ReactNode;
  readonly className?: string | undefined;
}

/**
 * The line that says what a block or a page is generated from, kept out of the search. It sits 8px under what it names
 * in a page's column, whose gap is 20px; `mt-0` takes that pull away where the gap is 8px already.
 *
 * @since 0.0.1
 */
export function SourceCaption({ children, className }: SourceCaptionProps): JSX.Element {
  return (
    <p
      className={cn("-mt-3 flex items-start gap-1.5 text-xs text-muted-foreground", className)}
      data-pagefind-ignore=""
    >
      <FileCodeIcon aria-hidden className="mt-0.5 size-3 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/**
 * A file on GitHub by its path. The file's name stays on one line with its arrow, and breaks only when it is longer than
 * the row.
 */
function SourceLink({ source }: { readonly source: string }): JSX.Element {
  const { config } = useSite();
  const slash = source.lastIndexOf("/") + 1;

  return (
    <a
      className="hit-area ms-auto font-mono text-xs wrap-anywhere text-muted-foreground [--hit-area-reach:0.25rem] hover:text-foreground"
      href={githubBlobUrl(config.ref, source)}
    >
      {source.slice(0, slash)}
      <span className="inline-block max-w-full">
        {source.slice(slash)}
        <ExternalLinkLabel />
      </span>
    </a>
  );
}

/**
 * Props for {@link SourceFileRow}.
 *
 * @since 0.0.1
 */
export interface SourceFileRowProps {
  /** What stands before the file, such as the page's actions. */
  readonly children?: ReactNode;
  /** The file's path in the repository; a page made from no single file has none. */
  readonly source: string | undefined;
}

/**
 * The row under a page's title: what the page offers, then the file it is written in or generated from, linked on
 * GitHub.
 *
 * @since 0.0.1
 */
export function SourceFileRow({ children, source }: SourceFileRowProps): JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border pb-5" data-pagefind-ignore="">
      {children}
      {source === undefined ? null : <SourceLink source={source} />}
    </div>
  );
}
