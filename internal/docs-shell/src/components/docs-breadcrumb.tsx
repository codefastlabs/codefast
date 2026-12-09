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

/**
 * Site home, then the page's folders, then the page itself.
 */
export function DocsBreadcrumb({ page }: { readonly page: ManifestPage }): JSX.Element {
  const { config } = useSite();
  const site = siteEntry(config.id);

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link to="/">{site.packageName ?? "Home"}</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {page.section.map((title) => (
          <Fragment key={title}>
            <BreadcrumbSeparator />
            <BreadcrumbItem>{title}</BreadcrumbItem>
          </Fragment>
        ))}
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>{page.title}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
