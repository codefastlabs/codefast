import { FileCodeIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";

import { ExternalLinkLabel } from "#components/external-link-label";
import { githubBlobUrl } from "#github";
import { useSite } from "#site-context";

/**
 * A section heading on a generated reference page, such as a command's or a preset's.
 *
 * @since 0.0.1
 */
export const REFERENCE_H2_CLASS = "mt-3 scroll-mt-[calc(var(--header-height)+1.5rem)] text-xl font-semibold";

/**
 * The line under a generated block, or under a generated page's header, that says what it comes from.
 *
 * @since 0.0.1
 */
export function SourceCaption({ children }: { readonly children: ReactNode }): JSX.Element {
  return (
    <p className="-mt-3 flex items-start gap-1.5 text-xs text-muted-foreground" data-pagefind-ignore="">
      <FileCodeIcon aria-hidden className="mt-0.5 size-3 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/**
 * A file on GitHub by its path. The file's name stays on one line with its arrow, and breaks only when it is longer than
 * the row.
 *
 * @since 0.0.1
 */
export function SourceLink({ source }: { readonly source: string }): JSX.Element {
  const { config } = useSite();
  const slash = source.lastIndexOf("/") + 1;

  return (
    <a
      className="relative ms-auto font-mono text-xs wrap-anywhere text-muted-foreground before:absolute before:-inset-x-1 before:-inset-y-3.5 hover:text-foreground"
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
 * The row under a generated page's header: the file the page is generated from, linked on GitHub.
 *
 * @since 0.0.1
 */
export function SourceFileRow({ source }: { readonly source: string }): JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border pb-5" data-pagefind-ignore="">
      <SourceLink source={source} />
    </div>
  );
}
