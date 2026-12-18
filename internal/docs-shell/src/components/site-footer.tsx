import { Button } from "@codefast/ui/button";
import { ShieldIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";

import { BrandMark } from "#components/brand-mark";
import { ExternalLinkLabel } from "#components/external-link-label";
import { setPrivacyChoicesOpen } from "#privacy-choices-store";
import {
  DAU_URL,
  GITHUB_REPOSITORY,
  PACKAGE_ENTRIES,
  packageGithubUrl,
  siteEntry,
  siteHref,
  siteOrigin,
} from "#site-config";
import { useSite } from "#site-context";

const LINK_CLASS =
  "inline-flex min-h-7 items-center gap-1 text-sm whitespace-nowrap text-muted-foreground underline-offset-4 hover:text-foreground hover:underline max-md:min-h-11";

function FooterColumn({
  children,
  className,
  title,
}: {
  readonly children: ReactNode;
  readonly className: string;
  readonly title: string;
}): JSX.Element {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <h2 className="text-xs font-medium text-muted-foreground">{title}</h2>
      {children}
    </div>
  );
}

/**
 * The footer every site shares: the packages by short name, each without a live site marked as opening GitHub, this
 * package's (or the hub's) resources, Codefast Labs links and Privacy choices. The 404 page draws none.
 *
 * @since 0.0.1
 */
export function SiteFooter(): JSX.Element {
  const { config } = useSite();
  const isHub = config.id === "hub";
  const hub = siteOrigin("hub");
  const githubUrl = config.id === "hub" ? GITHUB_REPOSITORY : packageGithubUrl(config.id);
  const npmUrl = isHub
    ? "https://www.npmjs.com/org/codefast"
    : `https://www.npmjs.com/package/${siteEntry(config.id).packageName ?? ""}`;

  return (
    <footer className="border-t border-border [body:has([data-not-found])_&]:hidden">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 pt-10 pb-6 md:px-6">
        <div className="flex flex-wrap gap-x-12 gap-y-8">
          <div className="flex flex-[1_1_260px] flex-col gap-3">
            <a className="inline-flex items-center gap-2 self-start max-md:min-h-11" href={hub}>
              <BrandMark className="size-5" />
              <span className="font-semibold tracking-tight">codefast</span>
            </a>
            <p className="max-w-[300px] text-sm text-muted-foreground">{siteEntry("hub").description}</p>
          </div>
          <FooterColumn className="flex-[0_1_260px]" title="Packages">
            <ul className="grid grid-cols-[repeat(2,max-content)] gap-x-6 gap-y-2">
              {PACKAGE_ENTRIES.map((entry) => (
                <li key={entry.id}>
                  <a
                    aria-current={entry.id === config.id ? "page" : undefined}
                    className={`${LINK_CLASS} aria-[current=page]:text-foreground`}
                    href={siteHref(entry.id)}
                  >
                    {entry.name}
                    {entry.live ? null : <ExternalLinkLabel />}
                  </a>
                </li>
              ))}
            </ul>
          </FooterColumn>
          <FooterColumn className="flex-[0_1_160px]" title={isHub ? "Resources" : "This package"}>
            <ul className="flex flex-col gap-2">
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
                <a className={LINK_CLASS} href="/llms.txt">
                  llms.txt
                </a>
              </li>
            </ul>
          </FooterColumn>
          <FooterColumn className="flex-[0_1_160px]" title="Codefast Labs">
            <ul className="flex flex-col gap-2">
              {isHub ? null : (
                <li>
                  <a className={LINK_CLASS} href={hub}>
                    All packages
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
                <a className={LINK_CLASS} href={`${hub}/brand`}>
                  Brand
                </a>
              </li>
              <li>
                <a className={LINK_CLASS} href={`${hub}/privacy`}>
                  Privacy
                </a>
              </li>
            </ul>
          </FooterColumn>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border pt-4">
          <p className="text-sm text-muted-foreground">Released under the MIT License.</p>
          <Button
            className="text-muted-foreground max-md:min-h-11"
            size="sm"
            variant="ghost"
            onClick={() => {
              setPrivacyChoicesOpen(true);
            }}
          >
            <ShieldIcon aria-hidden />
            Privacy choices
          </Button>
        </div>
      </div>
    </footer>
  );
}
