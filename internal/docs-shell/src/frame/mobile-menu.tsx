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
import { useLocation } from "@tanstack/react-router";
import { MenuIcon, XIcon } from "lucide-react";
import type { JSX } from "react";
import { useRef, useState } from "react";

import { DocsNav } from "#frame/docs-nav";
import { LanguageList, LanguageRow } from "#frame/language-control";
import { SiteTabLink } from "#frame/site-tab-link";
import { useCurrentInView } from "#frame/use-current-in-view";
import { useOverlay } from "#lib/overlay";
import { useMessages } from "#messages/context";
import { ExternalLinkLabel } from "#parts/external-link-label";
import { setPrivacyChoicesOpen } from "#privacy/privacy-choices-store";
import { GITHUB_REPOSITORY } from "#site/github";
import { DAU_URL, PACKAGE_ENTRIES, siteEntry, siteHref } from "#site/site-config";
import { useSite } from "#site/site-context";

const LINK_CLASS =
  "flex min-h-8 items-center gap-2 rounded-md px-2 text-sm font-medium hover:bg-muted aria-[current]:bg-muted";

interface SheetMenuProps {
  /** Whether the reader comes back from the list of languages, whose row then takes the focus. */
  readonly returned: boolean;
  readonly onClose: () => void;
  readonly onLanguages: () => void;
  readonly onPrivacyChoices: () => void;
}

/** What the sheet opens on: the hub's packages, the links of the header, a docs page's tree, then the settings. */
function SheetMenu({ returned, onClose, onLanguages, onPrivacyChoices }: SheetMenuProps): JSX.Element {
  const { config } = useSite();
  const messages = useMessages();
  const { appearance, setAppearance } = useAppearance();
  const { pathname } = useLocation();
  const currentInView = useCurrentInView();
  const isHub = config.id === "hub";

  return (
    <>
      <SheetHeader className="h-14 flex-row items-center justify-between border-b border-border ps-4 pe-3">
        <SheetTitle className="text-sm font-medium">
          {isHub ? "Codefast" : (siteEntry(config.id).packageName ?? messages.menu.title)}
        </SheetTitle>
        <SheetClose aria-label={messages.menu.close} className="hit-area" size="icon" variant="ghost">
          <XIcon aria-hidden />
        </SheetClose>
      </SheetHeader>
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-2 py-3" ref={currentInView}>
        {isHub ? (
          <>
            <nav aria-labelledby="menu-packages" className="flex flex-col gap-1">
              <p className="px-2 pb-1 text-xs font-medium text-muted-foreground" id="menu-packages">
                {messages.packages.title}
              </p>
              {PACKAGE_ENTRIES.map((entry) => (
                <a key={entry.id} className={LINK_CLASS} href={siteHref(entry.id, messages.language)}>
                  <span
                    aria-hidden
                    className="inline-flex size-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold ring-1 ring-foreground/10"
                  >
                    {entry.monogram}
                  </span>
                  {entry.name}
                  <span className="ms-auto font-mono text-xs font-normal text-muted-foreground">v{entry.version}</span>
                </a>
              ))}
            </nav>
            <Separator />
          </>
        ) : null}
        <nav aria-label={messages.header.main} className="flex flex-col gap-1">
          {config.tabs.map((tab) => (
            <SiteTabLink key={tab.url} className={LINK_CLASS} tab={tab} onClick={onClose} />
          ))}
          {isHub ? (
            <a className={LINK_CLASS} href={DAU_URL}>
              <span lang="vi">Dấu</span>
              <ExternalLinkLabel />
            </a>
          ) : null}
        </nav>
        {isHub || pathname === "/" ? null : (
          <>
            <Separator />
            <DocsNav onNavigate={onClose} />
          </>
        )}
      </div>
      <SheetFooter className="gap-3 border-t border-border px-4 pt-3 pb-4">
        <LanguageRow focused={returned} onOpen={onLanguages} />
        <ToggleGroup
          aria-label={messages.appearance.title}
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
              {messages.appearance.names[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="flex flex-wrap gap-2">
          <Button asChild className="hit-area flex-1 [--hit-area-reach:0.25rem]" variant="outline">
            <a href={GITHUB_REPOSITORY}>GitHub</a>
          </Button>
          <Button className="hit-area flex-1 [--hit-area-reach:0.25rem]" variant="outline" onClick={onPrivacyChoices}>
            {messages.consent.title}
          </Button>
        </div>
      </SheetFooter>
    </>
  );
}

/** What the sheet shows: its menu, the languages of the page, or the menu again, on the way back from them. */
type SheetView = "languages" | "menu" | "returned";

/**
 * The menu sheet below 1024px, titled with the site: the hub's packages and Dấu, or a site's tabs and the tree of a docs
 * page, then the language, appearance, GitHub and Privacy choices. It opens with the current page in view; the list of languages takes
 * the menu's place in it.
 *
 * @since 0.0.1
 */
export function MobileMenu(): JSX.Element {
  const { menu } = useMessages();
  const { onOpenChange, open } = useOverlay("menu");
  const [view, setView] = useState<SheetView>("menu");
  const asksPrivacyChoices = useRef(false);
  const close = (): void => {
    onOpenChange(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(opens) => {
        onOpenChange(opens);

        // Set as the sheet opens: one that closes keeps what it shows while it slides away.
        if (opens) {
          setView("menu");
        }
      }}
    >
      <SheetTrigger asChild>
        <Button aria-label={menu.title} className="hit-area lg:hidden" size="icon-sm" variant="ghost">
          <MenuIcon aria-hidden />
        </Button>
      </SheetTrigger>
      {/* Named for what it is, not by its visible title, which names the site. */}
      <SheetContent
        aria-label={menu.title}
        aria-labelledby={undefined}
        className="w-[min(340px,88%)] gap-0 p-0"
        showCloseButton={false}
        side="right"
        onCloseAutoFocus={() => {
          // The menu's button takes the focus next. The banner would lose it to the button if it opened any sooner.
          if (asksPrivacyChoices.current) {
            asksPrivacyChoices.current = false;
            setPrivacyChoicesOpen(true);
          }
        }}
      >
        {view === "languages" ? (
          <LanguageList
            onBack={() => {
              setView("returned");
            }}
            onPick={close}
          />
        ) : (
          <SheetMenu
            returned={view === "returned"}
            onClose={close}
            onLanguages={() => {
              setView("languages");
            }}
            onPrivacyChoices={() => {
              asksPrivacyChoices.current = true;
              close();
            }}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
