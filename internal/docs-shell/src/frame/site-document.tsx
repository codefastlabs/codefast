import { AppearanceProvider, AppearanceScript, DEFAULT_APPEARANCE, DEFAULT_COLOR_SCHEME } from "@codefast/theme";
import type { ConsentRuntime } from "@codefast/tracking/client/consent-runtime";
import { cn } from "@codefast/ui/lib/utils";
import { TooltipProvider } from "@codefast/ui/tooltip";
import { HeadContent, Scripts, useRouterState } from "@tanstack/react-router";
import type { JSX, ReactNode } from "react";

import { isDemoFramePath } from "#data/demo-frame";
import { Analytics } from "#frame/analytics";
import { CommandPalette } from "#frame/command-palette";
import { ConsentBanner } from "#frame/consent-banner";
import { NavigationStatus } from "#frame/navigation-status";
import { MAIN_ID } from "#frame/page-main";
import { SiteFooter } from "#frame/site-footer";
import { SiteHeader } from "#frame/site-header";
import { useMessages } from "#messages/context";
import { APPEARANCE_STORAGE } from "#privacy/preferences";
import { usePreferenceReissue } from "#privacy/use-preference-reissue";
import type { SiteConfig } from "#site/site-config";
import { SiteProvider } from "#site/site-context";

function PreferenceReissue(): null {
  usePreferenceReissue();

  return null;
}

/**
 * Props for {@link SiteDocument}.
 *
 * @since 0.0.1
 */
export interface SiteDocumentProps {
  readonly children: ReactNode;
  readonly config: SiteConfig;
  /** The site's one consent runtime, from `createSiteConsent`. */
  readonly consent: ConsentRuntime;
}

/**
 * The whole HTML document every site renders: a root route's `shellComponent`.
 *
 * @remarks
 * Prerendered HTML cannot know the visitor's appearance, so it renders the defaults; `AppearanceScript` reads the
 * shared cookie and applies the color scheme before first paint, and `suppressHydrationWarning` absorbs the difference.
 *
 * The page a framed demo runs in takes the same styles, providers and appearance, and none of the chrome: no header,
 * footer, search, consent banner or analytics, which the page around the frame already has.
 *
 * @since 0.0.1
 */
export function SiteDocument({ children, config, consent }: SiteDocumentProps): JSX.Element {
  const isDemoFrame = useRouterState({ select: (state) => isDemoFramePath(state.location.pathname) });
  const messages = useMessages();

  return (
    <html
      suppressHydrationWarning
      className={cn(
        DEFAULT_COLOR_SCHEME,
        config.id === "hub" ? "[--header-height:2.75rem]" : "[--header-height:5.75rem]",
      )}
      data-appearance={DEFAULT_APPEARANCE}
      lang={messages.language}
      style={{ colorScheme: "light dark" }}
    >
      <head>
        <AppearanceScript storage={APPEARANCE_STORAGE} />
        <HeadContent />
      </head>
      <body className="flex min-h-dvh flex-col bg-background font-sans text-foreground antialiased">
        {isDemoFrame ? null : (
          <a
            className="sr-only z-[60] rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:start-2 focus:top-2"
            href={`#${MAIN_ID}`}
          >
            {messages.page.skip}
          </a>
        )}
        <SiteProvider config={config} consent={consent}>
          <AppearanceProvider storage={APPEARANCE_STORAGE}>
            <TooltipProvider>
              {isDemoFrame ? (
                children
              ) : (
                <>
                  <SiteHeader />
                  {/* Each page frame renders its own <main>, so its navigation stays outside the landmark. */}
                  <div className="flex flex-1 flex-col">{children}</div>
                  <SiteFooter />
                  <NavigationStatus />
                  <CommandPalette />
                  <ConsentBanner />
                  <Analytics />
                  <PreferenceReissue />
                </>
              )}
            </TooltipProvider>
          </AppearanceProvider>
        </SiteProvider>
        <Scripts />
      </body>
    </html>
  );
}
