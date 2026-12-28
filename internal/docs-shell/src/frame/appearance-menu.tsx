import type { Appearance } from "@codefast/theme";
import { appearances, DEFAULT_APPEARANCE, isAppearance, useAppearance } from "@codefast/theme";
import { Button } from "@codefast/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@codefast/ui/dropdown-menu";
import { useHasHydrated } from "@codefast/ui/hooks/use-has-hydrated";
import { Spinner } from "@codefast/ui/spinner";
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import type { JSX } from "react";

import { useOverlay } from "#lib/overlay";
import { useMessages } from "#messages/context";

const ICONS: Readonly<Record<Appearance, typeof SunIcon>> = {
  automatic: MonitorIcon,
  dark: MoonIcon,
  light: SunIcon,
};

const ICON_VISIBILITY: Readonly<Record<Appearance, string>> = {
  automatic: "hidden in-data-[appearance=automatic]:block",
  dark: "hidden in-data-[appearance=dark]:block",
  light: "hidden in-data-[appearance=light]:block",
};

/**
 * The org bar's appearance menu: one icon per preference, so Automatic never reads as Light or Dark.
 *
 * @since 0.0.1
 */
export function AppearanceMenu(): JSX.Element {
  const { appearance: messages } = useMessages();
  const { appearance, isPending, setAppearance } = useAppearance();
  const overlay = useOverlay("appearance");
  // Hydration never patches a mismatched attribute, so the label keeps the server's default until hydration is done.
  const hydrated = useHasHydrated();
  const current = messages.names[hydrated ? appearance : DEFAULT_APPEARANCE];

  return (
    <DropdownMenu {...overlay}>
      <DropdownMenuTrigger asChild>
        <Button aria-label={messages.current(current)} className="max-md:hidden" size="icon-sm" variant="ghost">
          {/* All three icons render; `<html data-appearance>`, set before first paint, shows the stored one. */}
          {appearances.map((option) => {
            const Icon = ICONS[option];

            return <Icon key={option} aria-hidden className={ICON_VISIBILITY[option]} />;
          })}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-busy={isPending} className="w-50">
        <DropdownMenuLabel>{messages.title}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={appearance}
          onValueChange={(value) => {
            if (isAppearance(value)) {
              void setAppearance(value);
            }
          }}
        >
          {appearances.map((option) => {
            const Icon = ICONS[option];
            // While the change is saved, the checked item swaps its check for a spinner; nothing is disabled.
            const saving = isPending && option === appearance;

            return (
              <DropdownMenuRadioItem
                key={option}
                className={saving ? "[&>[data-slot=dropdown-menu-radio-item-indicator]]:hidden" : undefined}
                value={option}
              >
                <Icon aria-hidden />
                {messages.names[option]}
                {saving ? <Spinner aria-hidden className="absolute inset-e-2" /> : null}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
        <output aria-live="polite" className="sr-only">
          {isPending ? messages.saving : ""}
        </output>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
