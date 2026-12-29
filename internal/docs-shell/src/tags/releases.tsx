import { Badge } from "@codefast/ui/badge";
import { ArrowUpRightIcon } from "lucide-react";
import type { JSX } from "react";

import { useMessages } from "#messages/context";
import { githubBlobUrl } from "#site/github";
import { latestRelease, listOf, newestFirst } from "#site/package-facts";
import { allPackageFacts } from "#site/site-config";
import type { SectionParts } from "#tags/section";

/** The id of the heading over the `ReleaseList`: a page that shows the badge titles that section "Releases" in English. */
const RELEASES_ID = "releases";

/**
 * The hero's badge: the day of the newest release, linking to the page's "Releases" section.
 *
 * @since 0.0.1
 */
export function LatestRelease(): JSX.Element | null {
  const { day, releases } = useMessages();
  const latest = latestRelease(allPackageFacts());

  if (latest === undefined) {
    return null;
  }

  return (
    <Badge asChild className="hit-area self-start overflow-visible text-muted-foreground" variant="outline">
      <a href={`#${RELEASES_ID}`}>{releases.latest(day(latest.day))}</a>
    </Badge>
  );
}

function ReleaseIntro(): JSX.Element {
  const messages = useMessages();
  const { releases } = messages;
  const latest = latestRelease(allPackageFacts());

  return (
    <p>
      {latest === undefined ? null : `${releases.intro(messages.day(latest.day), listOf(latest.ids, messages))} `}
      {releases.opens}
    </p>
  );
}

/**
 * Every package's current version and the day it was released, newest first, each opening the package's changelog on
 * GitHub; a version whose changelog entry marks a breaking change says so. The site never renders a changelog.
 */
function ReleaseListBody(): JSX.Element {
  const { day, externalLink, releases } = useMessages();
  const packages = newestFirst(allPackageFacts());

  return (
    <div className="flex flex-col gap-3">
      <ul
        className="grid overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10 sm:grid-cols-2 lg:grid-cols-4"
        role="list"
      >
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
                  {facts.release.date === undefined ? releases.untagged : day(facts.release.date, true)}
                </span>
                {facts.release.breaking ? <Badge variant="destructive">{releases.breaking}</Badge> : null}
              </span>
              <span className="sr-only">{`${releases.changelog} ${externalLink}`}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="text-xs font-medium text-muted-foreground">{releases.source}</p>
    </div>
  );
}

/**
 * @since 0.0.1
 */
export const ReleaseList: (() => JSX.Element) & SectionParts = Object.assign(ReleaseListBody, { intro: ReleaseIntro });
