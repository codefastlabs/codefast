import type { TagProps } from "@internal/docs-content/vocabulary";
import type { JSX, ReactNode } from "react";

import { useDocs } from "#data/docs-context";
import { exampleNumber } from "#data/page-kind";
import { SiteLink } from "#parts/site-link";
import type { SectionParts } from "#tags/section";

/**
 * Props for {@link Paths}.
 *
 * @since 0.0.1
 */
export interface PathsProps extends TagProps<"Paths"> {
  readonly children?: ReactNode;
}

function PathsBody({ children }: PathsProps): JSX.Element {
  return <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-6">{children}</div>;
}

function PathsIntro({ intro }: PathsProps): ReactNode {
  return intro;
}

/**
 * Ways into a site's pages, side by side: one column per `Path`, as many 260px-wide columns as fit. Its `intro` joins
 * the section's header, where a page names the counts it leads into as facts.
 *
 * @since 0.0.1
 */
export const Paths: ((props: PathsProps) => JSX.Element) & SectionParts<PathsProps> = Object.assign(PathsBody, {
  intro: PathsIntro,
});

/**
 * Props for {@link Path}.
 *
 * @since 0.0.1
 */
export interface PathProps extends TagProps<"Path"> {
  readonly children?: ReactNode;
}

/**
 * One way in: who it is for, then the pages to read in order.
 *
 * @since 0.0.1
 */
export function Path({ children, description, title }: PathProps): JSX.Element {
  return (
    <div className="flex flex-col gap-3 border-t-2 border-foreground/15 pt-4">
      <h3 className="text-base leading-snug font-medium">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
      <ol className="flex flex-col gap-0.5" role="list">
        {children}
      </ol>
    </div>
  );
}

/**
 * Props for {@link PathPage}.
 *
 * @since 0.0.1
 */
export type PathPageProps = TagProps<"PathPage">;

/**
 * One step of a `Path`: its label, or else the page's title from its front matter, after its example number when it is
 * an example.
 *
 * @since 0.0.1
 */
export function PathPage({ href, label }: PathPageProps): JSX.Element {
  const { manifest } = useDocs();
  const page = manifest.pages.find((candidate) => candidate.url === href);
  const number = exampleNumber(href);

  return (
    <li>
      <SiteLink
        className="flex min-h-8 items-center gap-2 rounded-md px-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring"
        to={href}
      >
        {number === undefined ? null : <span className="w-5 flex-none font-mono text-muted-foreground">{number}</span>}
        <span lang={label === undefined ? page?.lang : undefined}>{label ?? page?.title ?? href}</span>
      </SiteLink>
    </li>
  );
}
