import { Switch } from "@codefast/ui/switch";
import type { JSX } from "react";

import { useMessages } from "#messages/context";
import { SHARED_COOKIE_DOMAIN } from "#privacy/preferences";
import { useSiteConsent } from "#privacy/use-site-consent";

/**
 * The visitor's own choice: one switch over the analytics consent every site shares, and what it is set to.
 *
 * @remarks
 * The page is prerendered and the region default resolves only after hydration, so until it does the card shows an
 * empty, unavailable track in the switch's place and says why, never a position it may have to take back.
 *
 * @since 0.0.3
 */
export function PrivacyChoices(): JSX.Element {
  const { privacyChoices } = useMessages();
  const { consent, isResolved, mode } = useSiteConsent();
  const allowed = consent.isAnalyticsAllowed;
  const status = isResolved ? privacyChoices.status(allowed, mode) : privacyChoices.finding;

  return (
    <aside
      aria-labelledby="choices-title"
      className="flex flex-col gap-4 rounded-xl bg-card p-4 text-card-foreground shadow-xs ring-1 ring-foreground/10"
    >
      <h2 className="text-base leading-snug font-medium" id="choices-title">
        {privacyChoices.title}
      </h2>
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium" id="analytics-label">
            {privacyChoices.allow}
          </span>
          <span className="text-sm text-muted-foreground" id="analytics-desc">
            {privacyChoices.helps}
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
        <span>{privacyChoices.applies(SHARED_COOKIE_DOMAIN)}</span>
      </div>
    </aside>
  );
}
