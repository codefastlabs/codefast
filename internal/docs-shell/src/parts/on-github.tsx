import { cn } from "@codefast/ui/lib/utils";
import { ArrowUpRightIcon, FileTextIcon } from "lucide-react";
import type { JSX } from "react";

import { useMessages } from "#messages/context";
import { ExternalLinkNote } from "#parts/external-link-label";
import { githubBlobUrl, githubTreeUrl } from "#site/github";
import { useSite } from "#site/site-context";

/** Where a record lives on GitHub at `ref`; a folder's path ends in `/`. */
function recordUrl(ref: string, path: string): string {
  return path.endsWith("/") ? githubTreeUrl(ref, path.slice(0, -1)) : githubBlobUrl(ref, path);
}

/**
 * The CHANGELOG on `main`, which the version badge links to; `undefined` when the site lists none.
 *
 * @since 0.0.1
 */
export function useChangelogUrl(): string | undefined {
  const { config } = useSite();
  const changelog = config.githubFiles.find((path) => path.endsWith("/CHANGELOG.md"));

  return changelog === undefined ? undefined : githubBlobUrl("main", changelog);
}

/**
 * Props for {@link OnGithub}.
 *
 * @since 0.0.1
 */
export interface OnGithubProps {
  readonly className?: string | undefined;
  /** The element the "On GitHub" title is: `h2` for `page`, a `p` otherwise unless a page's outline needs a heading. */
  readonly heading?: "h2" | "h3" | "p" | undefined;
  /** `page` closes the home page; `rail` sits under the table of contents; `popover` ends the outline popover. */
  readonly variant: "page" | "popover" | "rail";
}

/**
 * Links to the records the package keeps beside its code (README, decisions, architecture, spec, changelog), on GitHub
 * at the commit the site was built from.
 *
 * @since 0.0.1
 */
export function OnGithub({ className, heading, variant }: OnGithubProps): JSX.Element | null {
  const { config } = useSite();
  const { page } = useMessages();

  if (config.githubFiles.length === 0) {
    return null;
  }

  const headingId = `on-github-${variant}`;
  const Heading = heading ?? (variant === "page" ? "h2" : "p");

  return (
    <section aria-labelledby={headingId} className={cn("flex flex-col gap-2", className)} data-pagefind-ignore="">
      <Heading
        className={variant === "page" ? "text-lg font-semibold" : "text-xs font-medium text-muted-foreground"}
        id={headingId}
      >
        {page.onGithub}
      </Heading>
      <ul className={variant === "page" ? "grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col"} role="list">
        {config.githubFiles.map((path) => (
          <li key={path}>
            <a
              className="flex min-h-8 items-center gap-2 rounded-md px-2 text-foreground hover:bg-muted dark:hover:bg-muted/50"
              href={recordUrl(config.ref, path)}
            >
              <FileTextIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <span className="flex-1 font-mono text-xs">{/[^/]+\/?$/.exec(path)?.[0]}</span>
              <ArrowUpRightIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
              <ExternalLinkNote />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
