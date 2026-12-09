import { Button } from "@codefast/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@codefast/ui/dropdown-menu";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import type { JSX } from "react";

import { SITES, siteHref } from "#site-config";
import { useSite } from "#site-context";

/**
 * The org bar's "Packages" menu: every package site, the current one checked.
 */
export function PackageSwitcher(): JSX.Element {
  const { config } = useSite();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="text-muted-foreground" size="sm" variant="ghost">
          Packages
          <ChevronDownIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" aria-label="Codefast packages" className="w-[min(24rem,calc(100vw-1rem))]">
        <DropdownMenuLabel>Packages</DropdownMenuLabel>
        {SITES.filter((site) => site.packageName !== undefined).map((site) => (
          <DropdownMenuItem key={site.id} asChild>
            <a
              aria-current={site.id === config.id ? "page" : undefined}
              className="flex items-start gap-3 py-2"
              href={siteHref(site.id)}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-medium">{site.packageName}</span>
                <span className="text-xs text-muted-foreground">{site.description}</span>
              </span>
              {site.id === config.id ? <CheckIcon aria-hidden className="mt-0.5" /> : null}
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
