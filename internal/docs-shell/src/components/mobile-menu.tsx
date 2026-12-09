import { appearances, isAppearance, useAppearance } from "@codefast/theme";
import { Button } from "@codefast/ui/button";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@codefast/ui/sheet";
import { ToggleGroup, ToggleGroupItem } from "@codefast/ui/toggle-group";
import { Link, useLocation } from "@tanstack/react-router";
import { MenuIcon } from "lucide-react";
import type { JSX } from "react";
import { useState } from "react";

import { APPEARANCE_OPTIONS } from "#components/appearance-menu";
import { DocsNav } from "#components/docs-nav";
import { ExternalLinkLabel } from "#components/external-link-label";
import { OnGithub } from "#components/on-github";
import { setPrivacyChoicesOpen } from "#privacy-choices-store";
import { DAU_URL, GITHUB_REPOSITORY, isTabCurrent } from "#site-config";
import { useSite } from "#site-context";

/**
 * The menu sheet below 1024px: this site's tabs, the docs tree and the On GitHub links, then appearance and privacy.
 */
export function MobileMenu(): JSX.Element {
  const { config } = useSite();
  const { appearance, setAppearance } = useAppearance();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button aria-label="Menu" className="lg:hidden" size="icon-sm" variant="ghost">
          <MenuIcon aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[min(340px,88%)] gap-0 p-0" side="right">
        <SheetHeader className="h-14 justify-center border-b border-border px-4">
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-2 py-3">
          <nav aria-label="Main" className="flex flex-col">
            {config.tabs.map((tab) => (
              <Link
                key={tab.url}
                aria-current={isTabCurrent(tab, pathname) ? "page" : undefined}
                className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium hover:bg-muted aria-[current=page]:bg-muted"
                to={tab.url}
                onClick={() => {
                  setOpen(false);
                }}
              >
                {tab.label}
              </Link>
            ))}
            {config.id === "hub" ? (
              <a
                className="flex min-h-11 items-center gap-1 rounded-md px-3 text-sm font-medium hover:bg-muted"
                href={DAU_URL}
              >
                <span lang="vi">Dấu</span>
                <ExternalLinkLabel />
              </a>
            ) : null}
          </nav>
          <DocsNav
            onNavigate={() => {
              setOpen(false);
            }}
          />
          <OnGithub variant="menu" />
        </div>
        <SheetFooter className="gap-3 border-t border-border px-4 pt-3 pb-4">
          <ToggleGroup
            aria-label="Appearance"
            className="w-full"
            type="single"
            value={appearance}
            variant="outline"
            onValueChange={(value) => {
              if (isAppearance(value)) {
                void setAppearance(value);
              }
            }}
          >
            {appearances.map((option) => (
              <ToggleGroupItem key={option} className="min-h-11 flex-1" value={option}>
                {APPEARANCE_OPTIONS[option].label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <div className="flex gap-2">
            <Button asChild className="min-h-11 flex-1" variant="outline">
              <a href={GITHUB_REPOSITORY}>GitHub</a>
            </Button>
            <Button
              className="min-h-11 flex-1"
              variant="outline"
              onClick={() => {
                setOpen(false);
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
