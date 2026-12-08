import type { JSX } from "react";

import { ExternalLinkLabel } from "#components/external-link-label";
import { githubBlobUrl, githubTreeUrl } from "#github";
import type { GithubFile, GithubFileKind } from "#site-config";
import { useSite } from "#site-context";

const LABELS: Readonly<Record<GithubFileKind, string>> = {
  architecture: "Architecture",
  changelog: "Changelog",
  decisions: "Decisions",
  readme: "README",
  spec: "Spec",
};

const ORDER: ReadonlyArray<GithubFileKind> = ["readme", "decisions", "architecture", "spec", "changelog"];

/**
 * Where `file` lives on GitHub at `ref`.
 */
export function githubFileUrl(ref: string, file: GithubFile): string {
  return file.kind === "spec" ? githubTreeUrl(ref, file.path) : githubBlobUrl(ref, file.path);
}

/**
 * The CHANGELOG on `main`, which the version badge links to; `undefined` when the site lists none.
 */
export function useChangelogUrl(): string | undefined {
  const { config } = useSite();
  const changelog = config.githubFiles.find((file) => file.kind === "changelog");

  return changelog === undefined ? undefined : githubBlobUrl("main", changelog.path);
}

/**
 * Props for {@link OnGithub}.
 */
export interface OnGithubProps {
  /** `page` closes the home page; `rail` sits under the table of contents; `menu` ends the phone menu. */
  readonly variant: "menu" | "page" | "rail";
}

const VARIANTS = {
  menu: { heading: "px-3 text-xs font-semibold tracking-wide uppercase", link: "min-h-11 px-3", list: "flex flex-col" },
  page: { heading: "text-lg font-semibold", link: "min-h-8", list: "flex flex-wrap gap-x-6 gap-y-2" },
  rail: { heading: "text-xs font-semibold tracking-wide uppercase", link: "min-h-7", list: "flex flex-col" },
} as const;

/**
 * Links to the package's own records on GitHub (README, decisions, architecture, spec, changelog), at the release tag
 * the site was built from; the site lists only the ones its package has.
 */
export function OnGithub({ variant }: OnGithubProps): JSX.Element | null {
  const { config } = useSite();
  const classes = VARIANTS[variant];
  const files = ORDER.flatMap((kind) => config.githubFiles.filter((file) => file.kind === kind));

  if (files.length === 0) {
    return null;
  }

  const headingId = `on-github-${variant}`;
  const Heading = variant === "page" ? "h2" : "p";

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2" data-pagefind-ignore="">
      <Heading className={classes.heading} id={headingId}>
        On GitHub
      </Heading>
      <ul className={classes.list}>
        {files.map((file) => (
          <li key={file.path}>
            <a
              className={`inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline ${classes.link}`}
              href={githubFileUrl(config.ref, file)}
            >
              {LABELS[file.kind]}
              <ExternalLinkLabel />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
