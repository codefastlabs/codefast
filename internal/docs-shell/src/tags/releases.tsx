import { Badge } from "@codefast/ui/badge";
import { ArrowUpRightIcon } from "lucide-react";
import type { JSX } from "react";

import { EXTERNAL_LINK_NOTE } from "#components/external-link-label";
import { githubBlobUrl } from "#github";
import { formatDay, latestRelease, listOf, newestFirst } from "#package-facts";
import { allPackageFacts } from "#site-config";
import type { SectionParts } from "#tags/section";
import { sectionId } from "#tags/section";

/** The id of the heading over the `ReleaseList`: a page that shows the badge titles that section "Releases". */
const RELEASES_ID = sectionId("Releases");

/**
 * The hero's badge: the day of the newest release, linking to the page's "Releases" section.
 *
 * @since 0.0.1
 */
export function LatestRelease(): JSX.Element | null {
  const latest = latestRelease(allPackageFacts());

  if (latest === undefined) {
    return null;
  }

  return (
    <Badge asChild className="hit-area self-start overflow-visible text-muted-foreground" variant="outline">
      <a href={`#${RELEASES_ID}`}>Latest release · {formatDay(latest.day)}</a>
    </Badge>
  );
}

function ReleaseIntro(): JSX.Element {
  const latest = latestRelease(allPackageFacts());

  return (
    <p>
      {latest === undefined ? null : `The latest, on ${formatDay(latest.day)}, moved ${listOf(latest.ids)}. `}
      Each version opens that package’s changelog on GitHub.
    </p>
  );
}

/**
 * Every package's current version and the day it was released, newest first, each opening the package's changelog on
 * GitHub; a version whose changelog entry marks a breaking change says so. The site never renders a changelog.
 */
function ReleaseListBody(): JSX.Element {
  const packages = newestFirst(allPackageFacts());

  return (
    <div className="flex flex-col gap-3">
      <ul className="grid overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10 sm:grid-cols-2 lg:grid-cols-4">
        {packages.map((facts) => (
          <li key={facts.id} className="-ms-px -mt-px border-s border-t border-border">
            <a
              className="flex min-h-11 flex-col items-start gap-1 px-4 py-3 hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              href={githubBlobUrl("main", `packages/${facts.id}/CHANGELOG.md`)}
            >
              <span className="flex w-full items-center gap-2 font-mono text-sm font-medium">
                <span>{facts.id}</span>
                <span className="text-muted-foreground">{facts.version}</span>
                <ArrowUpRightIcon aria-hidden className="ms-auto size-3 text-muted-foreground rtl:-scale-x-100" />
              </span>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-xs text-muted-foreground">
                  {facts.release.date === undefined ? "Not yet tagged" : formatDay(facts.release.date, true)}
                </span>
                {facts.release.breaking ? <Badge variant="destructive">Breaking</Badge> : null}
              </span>
              <span className="sr-only">{`changelog on GitHub ${EXTERNAL_LINK_NOTE}`}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="text-xs font-medium text-muted-foreground">
        Version from package.json · release dates from the release tags
      </p>
    </div>
  );
}

/**
 * @since 0.0.1
 */
export const ReleaseList: (() => JSX.Element) & SectionParts = Object.assign(ReleaseListBody, { intro: ReleaseIntro });
