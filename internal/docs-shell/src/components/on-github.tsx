import { cn } from "@codefast/ui/lib/utils";
import { ArrowUpRightIcon, FileTextIcon } from "lucide-react";
import type { JSX } from "react";

import { githubBlobUrl, githubTreeUrl } from "#github";
import { ownPackageFacts } from "#site-config";
import type { GithubFile, GithubFileKind } from "#site-config";
import { useSite } from "#site-context";

const ORDER: ReadonlyArray<GithubFileKind> = ["readme", "decisions", "architecture", "spec", "changelog"];

/**
 * Where `file` lives on GitHub at `ref`.
 *
 * @since 0.0.1
 */
export function githubFileUrl(ref: string, file: GithubFile): string {
  return file.kind === "spec" ? githubTreeUrl(ref, file.path) : githubBlobUrl(ref, file.path);
}

/**
 * The name a file is listed under: its file name as GitHub shows it (`README.md`), a folder with a trailing slash.
 *
 * @since 0.0.1
 */
export function githubFileLabel(file: GithubFile): string {
  const name = file.path.split("/").at(-1) ?? file.path;

  return file.kind === "spec" ? `${name}/` : name;
}

/**
 * The CHANGELOG on `main`, which the version badge links to; `undefined` when the site lists none.
 *
 * @since 0.0.1
 */
export function useChangelogUrl(): string | undefined {
  const { config } = useSite();
  const changelog = config.githubFiles.find((file) => file.kind === "changelog");

  return changelog === undefined ? undefined : githubBlobUrl("main", changelog.path);
}

/**
 * The ref a file's link points at: the site's ref, or `main` when the site is built from a release tag that lacks the
 * file, as a record added after that release does.
 *
 * @since 0.0.1
 */
export function githubFileRef(ref: string, file: GithubFile, tagged: ReadonlyArray<string> | undefined): string {
  return ref !== "main" && tagged !== undefined && !tagged.includes(file.path) ? "main" : ref;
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
 * Links to the package's own records on GitHub (README, decisions, architecture, spec, changelog), at the release tag
 * the site was built from, or at `main` for a record that tag lacks; the site lists only the ones its package has.
 *
 * @since 0.0.1
 */
export function OnGithub({ className, heading, variant }: OnGithubProps): JSX.Element | null {
  const { config } = useSite();
  const tagged = ownPackageFacts(config.id)?.release.paths;
  const files = ORDER.flatMap((kind) => config.githubFiles.filter((file) => file.kind === kind));

  if (files.length === 0) {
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
        On GitHub
      </Heading>
      <ul className={variant === "page" ? "grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col"}>
        {files.map((file) => (
          <li key={file.path}>
            <a
              className="flex min-h-8 items-center gap-2 rounded-md px-2 text-foreground hover:bg-muted max-md:min-h-11 dark:hover:bg-muted/50"
              href={githubFileUrl(githubFileRef(config.ref, file, tagged), file)}
            >
              <FileTextIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <span className="flex-1 font-mono text-xs">{githubFileLabel(file)}</span>
              <ArrowUpRightIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="sr-only">(opens another site)</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
