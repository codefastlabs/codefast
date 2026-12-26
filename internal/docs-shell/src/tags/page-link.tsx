import type { TagProps } from "@internal/docs-content/vocabulary";
import type { JSX } from "react";

import { ArrowLink } from "#components/arrow-link";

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
    <ArrowLink className="self-start" to={href}>
      {label}
    </ArrowLink>
  );
}
