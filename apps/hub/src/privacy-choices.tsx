import { Switch } from "@codefast/ui/switch";
import { SHARED_COOKIE_DOMAIN } from "@internal/docs-shell/preferences";
import { useSiteConsent } from "@internal/docs-shell/use-site-consent";
import type { JSX } from "react";

/**
 * The privacy page's "Your choices" card: one switch over the shared analytics consent, and what it is set to.
 *
 * @remarks
 * The page is prerendered and the region default resolves only after hydration, so until it does the card shows an
 * empty, unavailable track in the switch's place and says why, never a position it may have to take back.
 */
export function PrivacyChoices(): JSX.Element {
  const { consent, isResolved, mode } = useSiteConsent();
  const allowed = consent.isAnalyticsAllowed;
  const status = isResolved
    ? `${allowed ? "On" : "Off"} · default for your region: ${mode}`
    : "Finding the default for your region…";

  return (
    <aside
      aria-labelledby="choices-title"
      className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-xl bg-card p-4 text-card-foreground shadow-xs ring-1 ring-foreground/10 md:order-1"
    >
      <h2 className="text-base leading-snug font-medium" id="choices-title">
        Your choices
      </h2>
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium" id="analytics-label">
            Allow analytics
          </span>
          <span className="text-sm text-muted-foreground" id="analytics-desc">
            Helps decide which docs to improve first.
          </span>
        </div>
        {isResolved ? (
          <Switch
            aria-describedby="analytics-desc analytics-status"
            aria-labelledby="analytics-label"
            checked={allowed}
            className="mt-0.5"
            onCheckedChange={(checked) => {
              if (checked) {
                consent.grantAll();
              } else {
                consent.denyAll();
              }
            }}
          />
        ) : (
          <span
            aria-hidden
            className="mt-0.5 inline-block h-4.5 w-8 shrink-0 rounded-full border border-transparent bg-control opacity-50 shadow-xs dark:bg-control/80"
          />
        )}
      </div>
      <div className="flex flex-col gap-1 border-t border-border pt-4 text-sm text-muted-foreground">
        <output className="block" id="analytics-status">
          {status}
        </output>
        <span>Applies to every {SHARED_COOKIE_DOMAIN} site.</span>
      </div>
    </aside>
  );
}
