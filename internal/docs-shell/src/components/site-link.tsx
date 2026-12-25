import { Link } from "@tanstack/react-router";
import type { ComponentProps, JSX } from "react";

const EXACT = { exact: true };

/**
 * Props for {@link SiteLink}: what an anchor takes, with the page it opens in `to`.
 *
 * @since 0.0.1
 */
export interface SiteLinkProps extends Omit<ComponentProps<"a">, "href" | "target"> {
  readonly hash?: string;
  readonly to: string;
}

/**
 * A link to a page of this site, marked `aria-current="page"` on that page alone. The router also marks a link on every
 * page under the one it opens, so a guide's link back to the list of guides would be read out as the page itself.
 *
 * @since 0.0.1
 */
export function SiteLink(props: SiteLinkProps): JSX.Element {
  return <Link activeOptions={EXACT} {...props} />;
}
