import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@codefast/ui/breadcrumb";
import type { ManifestPage } from "@internal/docs-content/manifest";
import { Link } from "@tanstack/react-router";
import type { JSX } from "react";
import { Fragment } from "react";

import { siteEntry } from "#site-config";
import { useSite } from "#site-context";

/** Keeps the router from marking every folder above the page as the current page too. */
const EXACT = { exact: true };

/**
 * Props for {@link DocsBreadcrumb}.
 *
 * @since 0.0.1
 */
export interface DocsBreadcrumbProps {
  readonly className?: string | undefined;
  /** Where each folder of `page.section` leads, in the same order; a folder without one is plain text. */
  readonly folderUrls?: ReadonlyArray<string | undefined> | undefined;
  /** The page's folder titles and its own title; an API page passes its category under "API". */
  readonly page: Pick<ManifestPage, "section" | "title">;
  /** Leaves out the site's short name, as the phone bar does under the package bar that already names it. */
  readonly withoutRoot?: boolean | undefined;
}

/**
 * The site's short name, then the page's folders, then the page itself, joined by slashes.
 *
 * @since 0.0.1
 */
export function DocsBreadcrumb({ className, folderUrls, page, withoutRoot = false }: DocsBreadcrumbProps): JSX.Element {
  const { config } = useSite();
  const site = siteEntry(config.id);
  const separator = <BreadcrumbSeparator>/</BreadcrumbSeparator>;

  return (
    <Breadcrumb className={className}>
      <BreadcrumbList>
        {withoutRoot ? null : (
          <>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link activeOptions={EXACT} to="/">
                  {config.id === "hub" ? "Home" : site.name}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            {separator}
          </>
        )}
        {page.section.map((title, index) => {
          const url = folderUrls?.[index];

          return (
            <Fragment key={title}>
              <BreadcrumbItem>
                {url === undefined ? (
                  title
                ) : (
                  <BreadcrumbLink asChild>
                    <Link activeOptions={EXACT} to={url}>
                      {title}
                    </Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {separator}
            </Fragment>
          );
        })}
        <BreadcrumbItem>
          <BreadcrumbPage>{page.title}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
