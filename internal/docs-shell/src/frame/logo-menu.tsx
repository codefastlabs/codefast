import { useAppearance } from "@codefast/theme";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@codefast/ui/context-menu";
import { CheckIcon, CopyIcon, PaletteIcon, XIcon } from "lucide-react";
import type { JSX, ReactElement } from "react";
import { useState } from "react";

import { useOverlay } from "#lib/overlay";
import { useMessages } from "#messages/context";
import { copyArriving, useCopy } from "#parts/code/use-copy";
import type { LogoPart } from "#site/brand-files";
import { sitePageUrl } from "#site/site-config";

const PARTS: ReadonlyArray<LogoPart> = ["mark", "lockup"];

const ICONS = { copied: CheckIcon, failed: XIcon, idle: CopyIcon } as const;

/**
 * Props for {@link LogoMenu}.
 *
 * @since 0.0.5
 */
export interface LogoMenuProps {
  /** The logo's link, which stays a link: the menu opens on a right-click, a long press or the menu key. */
  readonly children: ReactElement;
}

/**
 * The logo's own menu, in place of the browser's: it copies the mark or the lockup as SVG, on light or on dark after the
 * page's appearance, and leads to the brand page. It stays open after a copy, so the reader sees how it went.
 *
 * @since 0.0.5
 */
export function LogoMenu({ children }: LogoMenuProps): JSX.Element {
  const { language, logo } = useMessages();
  const { colorScheme } = useAppearance();
  const { copy, state } = useCopy();
  const [copiedPart, setCopiedPart] = useState<LogoPart>("mark");
  const overlay = useOverlay("logo");

  async function drawLogo(part: LogoPart): Promise<string> {
    // Few readers open this menu, so no page loads the outlines of the letters for it.
    const { logoSvg } = await import("#site/brand-files");

    return logoSvg(part, colorScheme);
  }

  return (
    <>
      <ContextMenu {...overlay}>
        <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
        <ContextMenuContent aria-label={logo.menu} className="w-64">
          {PARTS.map((part) => {
            const shown = part === copiedPart ? state : "idle";
            const Icon = ICONS[shown];

            return (
              <ContextMenuItem
                key={part}
                onSelect={(event) => {
                  event.preventDefault();
                  setCopiedPart(part);
                  copy(() => copyArriving(drawLogo(part)));
                }}
              >
                <Icon aria-hidden />
                {shown === "idle" ? logo.copy[part] : logo[shown]}
              </ContextMenuItem>
            );
          })}
          <ContextMenuSeparator />
          <ContextMenuItem asChild>
            <a href={sitePageUrl("hub", "/brand", language)}>
              <PaletteIcon aria-hidden />
              {logo.brand}
            </a>
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <output aria-live="polite" className="sr-only">
        {state === "copied" ? logo.copiedStatus[copiedPart] : state === "failed" ? logo.failedStatus : ""}
      </output>
    </>
  );
}
