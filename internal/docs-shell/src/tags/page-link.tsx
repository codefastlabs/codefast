import type { TagProps } from "@internal/docs-content/vocabulary";
import { ArrowRightIcon } from "lucide-react";
import type { JSX } from "react";

import { SiteLink } from "#components/site-link";

/**
 * Props for {@link PageLink}.
 *
 * @since 0.0.1
 */
export type PageLinkProps = TagProps<"PageLink">;

/**
 * A link to a page of this site on a line of its own, with an arrow.
 *
 * @since 0.0.1
 */
export function PageLink({ href, label }: PageLinkProps): JSX.Element {
  return (
    <SiteLink
      className="hit-area inline-flex items-center gap-1.5 self-start font-medium text-primary hover:underline hover:underline-offset-4"
      to={href}
    >
      {label}
      <ArrowRightIcon aria-hidden className="size-3.5 rtl:-scale-x-100" />
    </SiteLink>
  );
}
