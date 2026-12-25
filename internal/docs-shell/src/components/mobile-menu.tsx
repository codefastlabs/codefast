import { appearances, isAppearance, useAppearance } from "@codefast/theme";
import { Button } from "@codefast/ui/button";
import { Separator } from "@codefast/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@codefast/ui/sheet";
import { ToggleGroup, ToggleGroupItem } from "@codefast/ui/toggle-group";
import { Link, useLocation } from "@tanstack/react-router";
import { MenuIcon, XIcon } from "lucide-react";
import type { JSX } from "react";
import { useState } from "react";

import { APPEARANCE_OPTIONS } from "#components/appearance-menu";
import { DocsNav } from "#components/docs-nav";
import { ExternalLinkLabel } from "#components/external-link-label";
import { setPrivacyChoicesOpen } from "#privacy-choices-store";
import { DAU_URL, GITHUB_REPOSITORY, isTabCurrent, PACKAGE_ENTRIES, siteEntry, siteHref } from "#site-config";
import { useSite } from "#site-context";
import { useCurrentInView } from "#use-current-in-view";

const LINK_CLASS =
  "flex min-h-8 items-center gap-2 rounded-md px-2 text-sm font-medium hover:bg-muted aria-[current=page]:bg-muted";

/**
 * The menu sheet below 1024px, titled with the site: its tabs, then the hub's packages or a docs page's tree, then
 * appearance, GitHub and Privacy choices. It opens with the current page in view.
 *
 * @since 0.0.1
 */
export function MobileMenu(): JSX.Element {
  const { config } = useSite();
  const { appearance, setAppearance } = useAppearance();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const currentInView = useCurrentInView();
  const isHub = config.id === "hub";
  const close = (): void => {
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button aria-label="Menu" className="hit-area lg:hidden" size="icon-sm" variant="ghost">
          <MenuIcon aria-hidden />
        </Button>
      </SheetTrigger>
      {/* Named for what it is, not by its visible title, which names the site. */}
      <SheetContent
        aria-label="Menu"
        aria-labelledby={undefined}
        className="w-[min(340px,88%)] gap-0 p-0"
        showCloseButton={false}
        side="right"
      >
        <SheetHeader className="h-14 flex-row items-center justify-between border-b border-border ps-4 pe-3">
          <SheetTitle className="text-sm font-medium">
            {isHub ? "Codefast" : (siteEntry(config.id).packageName ?? "Menu")}
          </SheetTitle>
          <SheetClose aria-label="Close menu" className="hit-area" size="icon" variant="ghost">
            <XIcon aria-hidden />
          </SheetClose>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-2 py-3" ref={currentInView}>
          <nav aria-label="Main" className="flex flex-col gap-1">
            {config.tabs.map((tab) => (
              <Link
                key={tab.url}
                aria-current={isTabCurrent(tab, pathname) ? "page" : undefined}
                className={LINK_CLASS}
                to={tab.url}
                onClick={close}
              >
                {tab.label}
              </Link>
            ))}
            {isHub ? (
              <a className={LINK_CLASS} href={DAU_URL}>
                <span lang="vi">Dấu</span>
                <ExternalLinkLabel />
              </a>
            ) : null}
          </nav>
          {isHub ? (
            <>
              <Separator />
              <nav aria-labelledby="menu-packages" className="flex flex-col gap-1">
                <p className="px-2 pb-1 text-xs font-medium text-muted-foreground" id="menu-packages">
                  Packages
                </p>
                {PACKAGE_ENTRIES.map((entry) => (
                  <a key={entry.id} className={LINK_CLASS} href={siteHref(entry.id)}>
                    <span
                      aria-hidden
                      className="inline-flex size-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold ring-1 ring-foreground/10"
                    >
                      {entry.monogram}
                    </span>
                    {entry.name}
                    <span className="ms-auto font-mono text-xs font-normal text-muted-foreground">
                      v{entry.version}
                    </span>
                  </a>
                ))}
              </nav>
            </>
          ) : pathname === "/" ? null : (
            <>
              <Separator />
              <DocsNav onNavigate={close} />
            </>
          )}
        </div>
        <SheetFooter className="gap-3 border-t border-border px-4 pt-3 pb-4">
          <ToggleGroup
            aria-label="Appearance"
            className="w-full"
            type="single"
            value={appearance}
            onValueChange={(value) => {
              if (isAppearance(value)) {
                void setAppearance(value);
              }
            }}
          >
            {appearances.map((option) => (
              <ToggleGroupItem key={option} className="hit-area flex-1" value={option}>
                {APPEARANCE_OPTIONS[option].label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <div className="flex gap-2">
            <Button asChild className="hit-area flex-1" variant="outline">
              <a href={GITHUB_REPOSITORY}>GitHub</a>
            </Button>
            <Button
              className="hit-area flex-1"
              variant="outline"
              onClick={() => {
                close();
                setPrivacyChoicesOpen(true);
              }}
            >
              Privacy choices
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
