import { Button } from "@codefast/ui/button";
import { cn } from "@codefast/ui/lib/utils";
import { languagePath } from "@internal/docs-content/paths";
import { useLocation } from "@tanstack/react-router";
import { ShieldIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";

import { useMessages } from "#messages/context";
import { BrandMark, Wordmark } from "#parts/brand-mark";
import { ExternalLinkLabel } from "#parts/external-link-label";
import { setPrivacyChoicesOpen } from "#privacy/privacy-choices-store";
import { GITHUB_REPOSITORY, packageGithubUrl, SPONSOR_URL } from "#site/github";
import type { PackageGroup } from "#site/package-facts";
import { allPackageFacts, DAU_URL, PACKAGE_ENTRIES, siteEntry, siteHref, sitePageUrl } from "#site/site-config";
import { useSite } from "#site/site-context";

const LINK_CLASS =
  "inline-flex min-h-7 items-center gap-1 text-sm whitespace-nowrap text-muted-foreground underline-offset-4 hover:text-foreground hover:underline aria-[current]:font-medium aria-[current]:text-foreground";

/**
 * How many packages the first of the two columns holds: at least half, then on to the end of the group it stops in, so
 * packages of one group stay together.
 */
function firstColumnLength(groups: ReadonlyArray<PackageGroup>): number {
  let length = Math.ceil(groups.length / 2);

  while (length < groups.length && groups[length] === groups[length - 1]) {
    length += 1;
  }

  return length;
}

const PACKAGE_ROWS = firstColumnLength(allPackageFacts().map((facts) => facts.group));

function FooterColumn({
  children,
  className,
  title,
}: {
  readonly children: ReactNode;
  readonly className?: string | undefined;
  readonly title: string;
}): JSX.Element {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <h2 className="text-xs font-medium">{title}</h2>
      {children}
    </div>
  );
}

/**
 * The footer every site shares: the packages by short name, each without a live site marked as opening GitHub, this
 * package's (or the hub's) resources, Codefast Labs links and Privacy choices. The 404 page draws none.
 *
 * @remarks
 * The package a site documents is the current page on the site's home and the current site (`aria-current="true"`)
 * everywhere else, since its link leads to the home.
 *
 * @since 0.0.1
 */
export function SiteFooter(): JSX.Element {
  const { config } = useSite();
  const { pathname } = useLocation();
  const messages = useMessages();
  const isHub = config.id === "hub";
  const { language } = messages;
  const hub = siteHref("hub", language);
  const githubUrl = config.id === "hub" ? GITHUB_REPOSITORY : packageGithubUrl(config.id);
  const npmUrl = isHub
    ? "https://www.npmjs.com/org/codefast"
    : `https://www.npmjs.com/package/${siteEntry(config.id).packageName ?? ""}`;

  return (
    <footer className="border-t border-border [body:has([data-not-found])_&]:hidden">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 pt-10 pb-6 md:px-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))] lg:grid-cols-[minmax(0,1fr)_minmax(216px,auto)_minmax(112px,auto)_minmax(104px,auto)] lg:gap-x-16">
          <div className="col-span-full flex flex-col gap-3 lg:col-span-1 lg:max-w-[300px]">
            <a className="hit-area inline-flex items-center gap-2 self-start" href={hub}>
              <BrandMark className="size-5" />
              <Wordmark />
            </a>
            <p className="text-sm text-balance text-muted-foreground">{messages.footer.tagline}</p>
          </div>
          <FooterColumn className="max-md:col-span-full" title={messages.packages.title}>
            <ul
              className="grid grid-flow-col grid-cols-2 gap-x-6 *:flex md:grid-cols-[repeat(2,max-content)]"
              role="list"
              style={{ gridTemplateRows: `repeat(${String(PACKAGE_ROWS)}, auto)` }}
            >
              {PACKAGE_ENTRIES.map((entry) => (
                <li key={entry.id}>
                  <a
                    aria-current={entry.id === config.id ? (pathname === "/" ? "page" : "true") : undefined}
                    className={cn(LINK_CLASS, "flex-1")}
                    href={siteHref(entry.id, language)}
                  >
                    {entry.name}
                    {entry.live ? null : <ExternalLinkLabel />}
                  </a>
                </li>
              ))}
            </ul>
          </FooterColumn>
          <FooterColumn title={isHub ? messages.footer.resources : messages.footer.thisPackage}>
            <ul className="flex flex-col *:flex" role="list">
              <li>
                <a className={LINK_CLASS} href={githubUrl}>
                  GitHub
                  <ExternalLinkLabel />
                </a>
              </li>
              <li>
                <a className={LINK_CLASS} href={npmUrl}>
                  npm
                  <ExternalLinkLabel />
                </a>
              </li>
              <li>
                <a className={LINK_CLASS} href={languagePath(language, "/llms.txt")}>
                  llms.txt
                </a>
              </li>
            </ul>
          </FooterColumn>
          <FooterColumn title="Codefast Labs">
            <ul className="flex flex-col *:flex" role="list">
              {isHub ? null : (
                <li>
                  <a className={LINK_CLASS} href={hub}>
                    {messages.packages.every}
                  </a>
                </li>
              )}
              <li>
                <a className={LINK_CLASS} href={DAU_URL}>
                  <span lang="vi">Dấu</span>
                  <ExternalLinkLabel />
                </a>
              </li>
              <li>
                <a className={LINK_CLASS} href={SPONSOR_URL}>
                  {messages.footer.sponsor}
                  <ExternalLinkLabel />
                </a>
              </li>
              <li>
                <a
                  aria-current={isHub && pathname === "/brand" ? "page" : undefined}
                  className={LINK_CLASS}
                  href={sitePageUrl("hub", "/brand", language)}
                >
                  {messages.footer.brand}
                </a>
              </li>
              <li>
                <a
                  aria-current={isHub && pathname === "/privacy" ? "page" : undefined}
                  className={LINK_CLASS}
                  href={sitePageUrl("hub", "/privacy", language)}
                >
                  {messages.footer.privacy}
                </a>
              </li>
            </ul>
          </FooterColumn>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border pt-4">
          <p className="text-sm text-muted-foreground">{messages.footer.license}</p>
          <Button
            className="hit-area -mx-2.5 text-muted-foreground"
            size="sm"
            variant="ghost"
            onClick={() => {
              setPrivacyChoicesOpen(true);
            }}
          >
            <ShieldIcon aria-hidden />
            {messages.consent.title}
          </Button>
        </div>
      </div>
    </footer>
  );
}
