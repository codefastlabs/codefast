import { Button } from "@codefast/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@codefast/ui/dropdown-menu";
import { useLocation } from "@tanstack/react-router";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";

import { useOverlay } from "#lib/overlay";
import { useEnglishLang, useMessages } from "#messages/context";
import { BrandMark } from "#parts/brand-mark";
import { ExternalLinkLabel } from "#parts/external-link-label";
import { DAU_URL, PACKAGE_ENTRIES, siteHref } from "#site/site-config";
import { useSite } from "#site/site-context";

const ITEM_CLASS = "items-center gap-3";

function Tile({ children, lang }: { readonly children: ReactNode; readonly lang?: string | undefined }): JSX.Element {
  return (
    <span
      aria-hidden
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold text-muted-foreground ring-1 ring-foreground/10"
      lang={lang}
    >
      {children}
    </span>
  );
}

function ItemText({ description, name }: { readonly description: ReactNode; readonly name: ReactNode }): JSX.Element {
  return (
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="text-sm font-medium">{name}</span>
      <span className="text-xs wrap-anywhere text-muted-foreground">{description}</span>
    </span>
  );
}

/**
 * The org bar's "Packages" menu: the hub, every package site with its `package.json` description (the current one
 * checked), and Dấu.
 *
 * @since 0.0.1
 */
export function PackageSwitcher(): JSX.Element {
  const { config } = useSite();
  const { language, packages } = useMessages();
  const englishLang = useEnglishLang();
  const { pathname } = useLocation();
  const hub = siteHref("hub", language);
  const overlay = useOverlay("packages");

  return (
    <DropdownMenu {...overlay}>
      <DropdownMenuTrigger asChild>
        <Button className="hit-area text-muted-foreground" size="sm" variant="ghost">
          {packages.title}
          <ChevronDownIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[calc(100vw-1rem)] md:w-96" collisionPadding={8}>
        <DropdownMenuItem asChild className={ITEM_CLASS}>
          <a href={hub}>
            <BrandMark className="size-7 shrink-0" />
            <ItemText description={new URL(hub).host} name={packages.every} />
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{packages.title}</DropdownMenuLabel>
          {PACKAGE_ENTRIES.map((site) => (
            <DropdownMenuItem key={site.id} asChild className={ITEM_CLASS}>
              <a
                aria-current={site.id === config.id ? (pathname === "/" ? "page" : "true") : undefined}
                href={siteHref(site.id, language)}
              >
                <Tile>{site.monogram}</Tile>
                <ItemText description={<span lang={englishLang}>{site.description}</span>} name={site.name} />
                {site.id === config.id ? <CheckIcon aria-hidden /> : null}
              </a>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{packages.apps}</DropdownMenuLabel>
          <DropdownMenuItem asChild className={ITEM_CLASS}>
            <a href={DAU_URL}>
              <Tile lang="vi">Đ</Tile>
              <ItemText description={`${packages.dau} · ${new URL(DAU_URL).host}`} name={<span lang="vi">Dấu</span>} />
              <ExternalLinkLabel />
            </a>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
