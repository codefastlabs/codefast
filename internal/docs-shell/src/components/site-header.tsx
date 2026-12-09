import { Badge } from "@codefast/ui/badge";
import { Button } from "@codefast/ui/button";
import { Link, useLocation } from "@tanstack/react-router";
import type { JSX } from "react";

import { AppearanceMenu } from "#components/appearance-menu";
import { BrandMark } from "#components/brand-mark";
import { ExternalLinkLabel } from "#components/external-link-label";
import { GithubIcon } from "#components/github-icon";
import { MobileMenu } from "#components/mobile-menu";
import { useChangelogUrl } from "#components/on-github";
import { PackageSwitcher } from "#components/package-switcher";
import { SearchTrigger } from "#components/search-trigger";
import { DAU_URL, GITHUB_REPOSITORY, isTabCurrent, siteEntry, siteOrigin } from "#site-config";
import { useSite } from "#site-context";

const TAB_CLASS =
  "relative flex h-12 items-center px-1 text-sm text-muted-foreground hover:text-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:bottom-0 aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-primary";

/**
 * The documented version; links to the package's CHANGELOG on `main` when the site lists one.
 */
function VersionBadge({ version }: { readonly version: string }): JSX.Element {
  const changelogUrl = useChangelogUrl();
  const label = `v${version}`;

  return changelogUrl === undefined ? (
    <Badge className="font-mono" variant="secondary">
      {label}
    </Badge>
  ) : (
    <Badge asChild className="font-mono hover:bg-secondary/80" variant="secondary">
      <a aria-label={`${label}, changelog on GitHub`} href={changelogUrl}>
        {label}
      </a>
    </Badge>
  );
}

/**
 * The org bar every site shares, and on package sites the package bar beneath it.
 */
export function SiteHeader(): JSX.Element {
  const { config } = useSite();
  const site = siteEntry(config.id);
  const isHub = config.id === "hub";
  const { pathname } = useLocation();

  return (
    <header
      data-site-header=""
      className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80"
    >
      <div className="mx-auto flex h-11 max-w-[1440px] items-center gap-2 px-4 lg:px-6">
        <a aria-label="Codefast home" className="flex items-center gap-2 font-semibold" href={siteOrigin("hub")}>
          <BrandMark className="size-5" />
          <span>codefast</span>
        </a>
        <nav aria-label="Codefast" className="ms-2 flex items-center gap-1 max-lg:hidden">
          <PackageSwitcher />
          {isHub
            ? config.tabs
                .filter((tab) => tab.url !== "/")
                .map((tab) => (
                  <Button key={tab.url} asChild className="text-muted-foreground" size="sm" variant="ghost">
                    <Link
                      aria-current={isTabCurrent(tab, pathname) ? "page" : undefined}
                      className="aria-[current=page]:text-foreground"
                      to={tab.url}
                    >
                      {tab.label}
                    </Link>
                  </Button>
                ))
            : null}
          <Button asChild className="text-muted-foreground" size="sm" variant="ghost">
            <a href={DAU_URL}>
              <span lang="vi">Dấu</span>
              <ExternalLinkLabel />
            </a>
          </Button>
        </nav>
        <div className="ms-auto flex items-center gap-1">
          <SearchTrigger label={isHub ? "Search Codefast" : `Search ${site.packageName ?? "docs"}`} />
          <Button asChild aria-label="GitHub repository" className="max-md:hidden" size="icon-sm" variant="ghost">
            <a href={GITHUB_REPOSITORY}>
              <GithubIcon className="size-4" />
            </a>
          </Button>
          <AppearanceMenu />
          <MobileMenu />
        </div>
      </div>
      {isHub ? null : (
        <div className="border-t border-border">
          <div className="mx-auto flex h-12 max-w-[1440px] items-center gap-6 px-4 lg:px-6">
            <Link className="flex items-center gap-2 font-mono text-sm font-medium" to="/">
              {site.packageName}
            </Link>
            {config.version === undefined ? null : <VersionBadge version={config.version} />}
            <nav
              aria-label={site.packageName ?? "Package"}
              className="flex items-center gap-5 overflow-x-auto max-sm:hidden"
            >
              {config.tabs.map((tab) => (
                <Link
                  key={tab.url}
                  aria-current={isTabCurrent(tab, pathname) ? "page" : undefined}
                  className={TAB_CLASS}
                  to={tab.url}
                >
                  {tab.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
