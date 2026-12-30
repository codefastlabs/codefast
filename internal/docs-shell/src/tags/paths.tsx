import type { TagProps } from "@internal/docs-content/vocabulary";
import { ArrowRightIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";

import { useDocs } from "#data/docs-context";
import { exampleNumber } from "#data/page-kind";
import { useMessages } from "#messages/context";
import { SiteLink } from "#parts/site-link";
import { PACKAGE_IDS } from "#site/package-ids";
import { siteAt, translatedUrl } from "#site/site-config";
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
  return <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16.25rem),1fr))] gap-6">{children}</div>;
}

function PathsIntro({ intro }: PathsProps): ReactNode {
  return intro === undefined ? null : withWholeNames(intro);
}

/**
 * Ways into a site's pages, side by side: one column per `Path`, as many as fit. Its `intro` joins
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

/** A package's name with a hyphen in it, after which a browser would break the line. */
const HYPHENATED_NAME = new RegExp(`(${PACKAGE_IDS.filter((id) => id.includes("-")).join("|")})`);

function withWholeNames(text: string): ReactNode {
  // The parts between the names stand at the even places.
  return text.split(HYPHENATED_NAME).map((part, place) =>
    place % 2 === 0 ? (
      part
    ) : (
      <span className="whitespace-nowrap" key={place}>
        {part}
      </span>
    ),
  );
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
      <p className="text-sm text-muted-foreground">{withWholeNames(description)}</p>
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

const PAGE_LINK =
  "flex min-h-8 items-center gap-2 rounded-md px-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring";

/** A page of another of the sites. This one knows no title of it, and says at the end of the row which site it opens. */
function OtherSitePage({ href, label }: PathPageProps): JSX.Element {
  const { language } = useMessages();

  return (
    <a className={PAGE_LINK} href={translatedUrl(href, language)}>
      {label ?? href}{" "}
      <span className="ms-auto inline-flex flex-none items-center gap-1.5 font-mono text-xs text-muted-foreground">
        {siteAt(href).name}
        <ArrowRightIcon aria-hidden className="size-3.5 rtl:-scale-x-100" />
      </span>
    </a>
  );
}

/**
 * One step of a `Path`. A page of this site has its label, or else its title from its front matter, after its number
 * when it is an example; a page of another of the sites opens in the reader's language.
 *
 * @since 0.0.1
 */
export function PathPage({ href, label }: PathPageProps): JSX.Element {
  const { manifest } = useDocs();
  const page = manifest.pages.find((candidate) => candidate.url === href);
  const number = exampleNumber(href);

  return (
    <li>
      {href.startsWith("/") ? (
        <SiteLink className={PAGE_LINK} to={href}>
          {number === undefined ? null : (
            <span className="w-5 flex-none font-mono text-muted-foreground">{number}</span>
          )}
          <span lang={label === undefined ? page?.lang : undefined}>{label ?? page?.title ?? href}</span>
        </SiteLink>
      ) : (
        <OtherSitePage href={href} label={label} />
      )}
    </li>
  );
}
