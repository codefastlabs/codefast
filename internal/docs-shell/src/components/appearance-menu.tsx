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
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import type { JSX } from "react";

/**
 * The label and icon of each appearance, in the order and with the names `@codefast/theme` uses.
 */
export const APPEARANCE_OPTIONS: Readonly<Record<Appearance, { icon: typeof SunIcon; label: string }>> = {
  automatic: { icon: MonitorIcon, label: "Automatic" },
  dark: { icon: MoonIcon, label: "Dark" },
  light: { icon: SunIcon, label: "Light" },
};

const ICON_VISIBILITY: Readonly<Record<Appearance, string>> = {
  automatic: "hidden in-data-[appearance=automatic]:block",
  dark: "hidden in-data-[appearance=dark]:block",
  light: "hidden in-data-[appearance=light]:block",
};

/**
 * The org bar's appearance menu: one icon per preference, so Automatic never reads as Light or Dark.
 */
export function AppearanceMenu(): JSX.Element {
  const { appearance, isPending, setAppearance } = useAppearance();
  // Hydration never patches a mismatched attribute, so the label keeps the server's default until hydration is done.
  const hydrated = useHasHydrated();
  const current = APPEARANCE_OPTIONS[hydrated ? appearance : DEFAULT_APPEARANCE];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button aria-label={`Appearance: ${current.label}`} className="max-md:hidden" size="icon-sm" variant="ghost">
          {/* All three icons render; `<html data-appearance>`, set before first paint, shows the stored one. */}
          {appearances.map((option) => {
            const Icon = APPEARANCE_OPTIONS[option].icon;

            return <Icon key={option} aria-hidden className={ICON_VISIBILITY[option]} />;
          })}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-busy={isPending} className="w-48">
        <DropdownMenuLabel>Appearance</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={appearance}
          onValueChange={(value) => {
            if (isAppearance(value)) {
              void setAppearance(value);
            }
          }}
        >
          {appearances.map((option) => {
            const Icon = APPEARANCE_OPTIONS[option].icon;

            return (
              <DropdownMenuRadioItem key={option} value={option}>
                <Icon aria-hidden />
                {APPEARANCE_OPTIONS[option].label}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
