import { readStoredDecision } from "@codefast/tracking";
import type { ConsentRuntime } from "@codefast/tracking/client/consent-runtime";
import {
  clearGoogleAnalyticsCookies,
  loadGtagScript,
  updateGoogleConsent,
} from "@codefast/tracking/destinations/google-analytics";
import type { BeforeSendEvent } from "@vercel/analytics/react";
import { Analytics as VercelAnalytics } from "@vercel/analytics/react";
import type { JSX } from "react";
import { useEffect, useState } from "react";

import { useSiteConsent } from "#privacy/use-site-consent";
import { useSite } from "#site/site-context";

const ENV_MEASUREMENT_ID: unknown = import.meta.env.VITE_GA4_MEASUREMENT_ID;

/**
 * Props for {@link Analytics}.
 *
 * @since 0.0.1
 */
export interface AnalyticsProps {
  /** The GA4 Measurement ID; defaults to `VITE_GA4_MEASUREMENT_ID`. GA4 stays off without one. */
  readonly gaMeasurementId?: string | undefined;
}

/**
 * Page-view counting, mounted once: nothing is sent unless the current effective consent allows analytics.
 *
 * @remarks
 * GA4 runs in basic Consent Mode: no tag, no cookieless ping, until the effective consent allows analytics; then the
 * consent update is queued before gtag.js loads, so the tag boots already granted. A withdrawal (here or on another
 * site, through the shared cookie) tells a loaded tag `denied`, sets `window['ga-disable-<id>']` so it sends nothing
 * more this page view, and clears `_ga` cookies; a later grant lifts the flag.
 *
 * Vercel Web Analytics injects its script once and never removes it, so it stays mounted from the first grant and its
 * `beforeSend` drops every event the effective consent read at send time does not allow.
 *
 * @since 0.0.1
 */
export function Analytics({ gaMeasurementId = envMeasurementId() }: AnalyticsProps): JSX.Element | null {
  const { consent: runtime } = useSite();
  const { consent, isResolved } = useSiteConsent();
  const allowed = isResolved && consent.isAnalyticsAllowed;
  const [beforeSend] = useState(() => createConsentGate(runtime));
  const [everAllowed, setEverAllowed] = useState(false);

  if (allowed && !everAllowed) {
    setEverAllowed(true);
  }

  useEffect(() => {
    if (!isResolved) {
      return;
    }

    if (consent.decision !== undefined || allowed) {
      updateGoogleConsent(consent.effectiveConsent);
    }

    if (gaMeasurementId === undefined) {
      return;
    }

    setGoogleAnalyticsDisabled(gaMeasurementId, !allowed);

    if (allowed) {
      loadGtagScript({ gaMeasurementId });
    }
  }, [allowed, consent.decision, consent.effectiveConsent, gaMeasurementId, isResolved]);

  useEffect(() => {
    const clearOnWithdrawal = (): void => {
      const decision = readStoredDecision(
        runtime.storage,
        runtime.config.policyVersion,
        runtime.config.maxDecisionAgeDays,
      );

      if (decision !== undefined && !decision.analytics) {
        clearGoogleAnalyticsCookies();
      }
    };

    clearOnWithdrawal();

    return runtime.storage.subscribe(clearOnWithdrawal);
  }, [runtime]);

  return everAllowed ? <VercelAnalytics beforeSend={beforeSend} /> : null;
}

/**
 * A Vercel Analytics `beforeSend` that passes an event only while the runtime's effective consent allows analytics.
 *
 * @since 0.0.1
 */
export function createConsentGate(runtime: ConsentRuntime): (event: BeforeSendEvent) => BeforeSendEvent | null {
  return (event) => (runtime.getEffectiveConsent().analytics ? event : null);
}

function setGoogleAnalyticsDisabled(gaMeasurementId: string, disabled: boolean): void {
  Reflect.set(globalThis, `ga-disable-${gaMeasurementId}`, disabled);
}

function envMeasurementId(): string | undefined {
  return typeof ENV_MEASUREMENT_ID === "string" && ENV_MEASUREMENT_ID !== "" ? ENV_MEASUREMENT_ID : undefined;
}
