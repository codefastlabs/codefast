import { cn } from "@codefast/ui/lib/utils";
import { ArrowRightIcon } from "lucide-react";
import type { JSX } from "react";

import type { SiteLinkProps } from "#components/site-link";
import { SiteLink } from "#components/site-link";

/**
 * A link to a page of this site with an arrow after its text, for a link that stands on its own.
 *
 * @since 0.0.3
 */
export function ArrowLink({ children, className, ...props }: SiteLinkProps): JSX.Element {
  return (
    <SiteLink
      className={cn(
        "hit-area inline-flex items-center gap-1.5 font-medium text-primary hover:underline hover:underline-offset-4",
        className,
      )}
      {...props}
    >
      {children}
      <ArrowRightIcon aria-hidden className="size-3.5 rtl:-scale-x-100" />
    </SiteLink>
  );
}
