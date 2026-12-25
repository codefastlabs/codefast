import { useLocation } from "@tanstack/react-router";
import type { ComponentProps, JSX } from "react";

import { SiteLink } from "#components/site-link";
import type { SiteTab } from "#site-config";
import { tabCurrent } from "#site-config";

/**
 * Props for {@link SiteTabLink}: a tab, and what its anchor takes.
 *
 * @since 0.0.1
 */
export interface SiteTabLinkProps extends Omit<ComponentProps<"a">, "aria-current" | "children" | "href" | "target"> {
  readonly tab: SiteTab;
}

/**
 * A tab of the site as a link, which `aria-current` marks as the page or as its section.
 *
 * @since 0.0.1
 */
export function SiteTabLink({ tab, ...props }: SiteTabLinkProps): JSX.Element {
  const { pathname } = useLocation();

  return (
    <SiteLink {...props} aria-current={tabCurrent(tab, pathname)} to={tab.url}>
      {tab.label}
    </SiteLink>
  );
}
