import type { JSX } from "react";

import { BrandMark } from "#components/brand-mark";
import { ExternalLinkLabel } from "#components/external-link-label";
import { setPrivacyChoicesOpen } from "#privacy-choices-store";
import { DAU_URL, GITHUB_REPOSITORY, SITES, siteEntry, siteHref, siteOrigin } from "#site-config";
import { useSite } from "#site-context";

const LINK_CLASS = "inline-flex min-h-8 items-center gap-1 text-sm text-muted-foreground hover:text-foreground";

function FooterColumn({
  children,
  title,
}: {
  readonly children: ReadonlyArray<JSX.Element> | JSX.Element;
  readonly title: string;
}): JSX.Element {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      <ul className="flex flex-col">{children}</ul>
    </div>
  );
}

/**
 * The footer every site shares: the directory, resources, Codefast Labs links and Privacy choices.
 */
export function SiteFooter(): JSX.Element {
  const { config } = useSite();
  const site = siteEntry(config.id);
  const hub = siteOrigin("hub");
  const npmUrl =
    site.packageName === undefined
      ? "https://www.npmjs.com/org/codefast"
      : `https://www.npmjs.com/package/${site.packageName}`;

  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:px-6">
        <div className="flex flex-col gap-3">
          <a className="flex items-center gap-2 font-semibold" href={hub}>
            <BrandMark className="size-5" />
            codefast
          </a>
          <p className="max-w-xs text-sm text-muted-foreground">{siteEntry("hub").description}</p>
        </div>
        <FooterColumn title="Packages">
          {SITES.filter((entry) => entry.packageName !== undefined).map((entry) => (
            <li key={entry.id}>
              <a
                aria-current={entry.id === config.id ? "page" : undefined}
                className={`${LINK_CLASS} font-mono aria-[current=page]:text-foreground`}
                href={siteHref(entry.id)}
              >
                {entry.packageName}
              </a>
            </li>
          ))}
        </FooterColumn>
        <FooterColumn title="Resources">
          <li>
            <a className={LINK_CLASS} href={GITHUB_REPOSITORY}>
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
        </FooterColumn>
        <FooterColumn title="Codefast Labs">
          <li>
            <a className={LINK_CLASS} href={hub}>
              All packages
            </a>
          </li>
          <li>
            <a className={LINK_CLASS} href={DAU_URL}>
              <span lang="vi">Dấu</span>
              <ExternalLinkLabel />
            </a>
          </li>
          <li>
            <a className={LINK_CLASS} href={`${hub}/privacy`}>
              Privacy
            </a>
          </li>
        </FooterColumn>
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-4 text-sm text-muted-foreground lg:px-6">
        <p>Released under the MIT License.</p>
        <button
          className="min-h-11 cursor-pointer underline-offset-4 hover:text-foreground hover:underline sm:min-h-8"
          type="button"
          onClick={() => {
            setPrivacyChoicesOpen(true);
          }}
        >
          Privacy choices
        </button>
      </div>
    </footer>
  );
}
