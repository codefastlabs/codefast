import { Badge } from "@codefast/ui/badge";
import { Button } from "@codefast/ui/button";
import { ArrowUpRightIcon } from "lucide-react";
import type { JSX } from "react";

import { AppearanceMenu } from "#components/appearance-menu";
import { BrandMark } from "#components/brand-mark";
import { ExternalLinkLabel } from "#components/external-link-label";
import { GithubIcon } from "#components/github-icon";
import { LanguageMenu } from "#components/language-control";
import { MobileMenu } from "#components/mobile-menu";
import { useChangelogUrl } from "#components/on-github";
import { PackageSwitcher } from "#components/package-switcher";
import { SearchTrigger } from "#components/search-trigger";
import { SiteLink } from "#components/site-link";
import { SiteTabLink } from "#components/site-tab-link";
import { useMessages } from "#messages/context";
import { DAU_URL, GITHUB_REPOSITORY, searchLabel, siteEntry, siteHref } from "#site-config";
import { useSite } from "#site-context";

const TAB_CLASS =
  "-mb-px inline-flex shrink-0 items-center border-b-2 border-transparent px-2.5 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:-outline-offset-2 aria-[current]:border-foreground aria-[current]:text-foreground";

/**
 * The documented version as an outlined pill; links to the package's CHANGELOG on `main` when the site lists one.
 */
function VersionBadge({ version }: { readonly version: string }): JSX.Element {
  const changelogUrl = useChangelogUrl();
  const { externalLink, header } = useMessages();
  const label = `v${version}`;

  return changelogUrl === undefined ? (
    <Badge className="font-mono" variant="outline">
      {label}
    </Badge>
  ) : (
    <Badge asChild className="hit-area overflow-visible font-mono" variant="outline">
      <a aria-label={`${header.changelog(label)} ${externalLink}`} href={changelogUrl}>
        {label}
        <ArrowUpRightIcon aria-hidden data-icon="inline-end" />
      </a>
    </Badge>
  );
}

/**
 * The org bar every site shares, and on package sites the package bar beneath it.
 *
 * @since 0.0.1
 */
export function SiteHeader(): JSX.Element {
  const { config } = useSite();
  const messages = useMessages();
  const site = siteEntry(config.id);
  const isHub = config.id === "hub";

  return (
    <header
      data-site-header=""
      className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80"
    >
      <div className="flex h-11 items-center gap-1 px-3">
        <Button asChild className="hit-area gap-2 px-2" size="sm" variant="ghost">
          <a aria-label={messages.header.home} href={siteHref("hub", messages.language)}>
            <BrandMark className="size-4" />
            <span className="text-sm font-semibold tracking-tight">codefast</span>
          </a>
        </Button>
        <PackageSwitcher />
        {isHub ? (
          <nav aria-label={messages.header.main} className="flex items-center gap-0.5 max-md:hidden">
            {config.tabs.map((tab) => (
              <Button key={tab.url} asChild className="text-muted-foreground" size="sm" variant="ghost">
                <SiteTabLink className="aria-[current]:text-foreground" tab={tab} />
              </Button>
            ))}
            <Button asChild className="text-muted-foreground" size="sm" variant="ghost">
              <a href={DAU_URL}>
                <span lang="vi">Dấu</span>
                <ExternalLinkLabel />
              </a>
            </Button>
          </nav>
        ) : null}
        <div className="ms-auto flex items-center gap-1">
          <SearchTrigger label={searchLabel(config.id, messages)} />
          <Button asChild aria-label={messages.header.github} className="max-md:hidden" size="icon-sm" variant="ghost">
            <a href={GITHUB_REPOSITORY}>
              <GithubIcon className="size-4" />
            </a>
          </Button>
          <LanguageMenu />
          <AppearanceMenu />
          <MobileMenu />
        </div>
      </div>
      {isHub ? null : (
        <div className="border-t border-border">
          <div className="flex h-12 items-center gap-4 px-4 md:px-6">
            {/* The version always shows whole; a name with no room left fades out in the gap beside it and scrolls
                sideways. */}
            <span className="flex min-w-0 items-center gap-2 md:shrink-0">
              <SiteLink className="min-w-0 text-base font-semibold" to="/">
                <span
                  className="-me-2 block [scrollbar-width:none] overflow-x-auto [mask-image:linear-gradient(to_right,#000_calc(100%-8px),transparent)] pe-2 whitespace-nowrap rtl:[mask-image:linear-gradient(to_left,#000_calc(100%-8px),transparent)] [&::-webkit-scrollbar]:hidden"
                  // The link is the tab stop; a browser makes a scrolling box with none inside it one too.
                  tabIndex={-1}
                >
                  <span className="font-medium text-muted-foreground">@codefast/</span>
                  {site.name}
                </span>
              </SiteLink>
              {config.version === undefined ? null : <VersionBadge version={config.version} />}
            </span>
            <nav
              aria-label={messages.header.sections(site.name)}
              className="flex h-full min-w-0 flex-1 [scrollbar-width:thin] [scrollbar-color:color-mix(in_oklab,var(--foreground)_25%,transparent)_transparent] items-stretch gap-1 overflow-x-auto overflow-y-hidden max-md:hidden"
            >
              {config.tabs.map((tab) => (
                <SiteTabLink key={tab.url} className={TAB_CLASS} tab={tab} />
              ))}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
