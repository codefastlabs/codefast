import type { ConsentCategory, ConsentDecision, Destination, InitialConsent } from "@codefast/tracking";
import {
  createClientTracker,
  createConsentDecision,
  createGoogleAnalyticsDestination,
  createMetaDestination,
  defineEventCatalog,
  resolveConsentMode,
  resolveDefaultConsent,
  resolveEffectiveConsent,
  STRICTEST_INITIAL_CONSENT,
} from "@codefast/tracking";
import { createVercelAnalyticsDestination } from "@codefast/tracking/destinations/vercel-analytics";
import * as z from "zod/mini";

/**
 * What the sample app asks for: both purposes, so every destination has something to wait on.
 */
const REQUESTED: ReadonlyArray<ConsentCategory> = ["ads", "analytics"];

const catalog = defineEventCatalog({ copy_code: { schema: z.object({ name: z.string() }) } });

export type Visitor = "Germany" | "No header" | "United States" | "Vietnam";
export type Saved = "Accept all" | "None yet" | "Reject all";
export type Receipt = "limited" | "no" | "yes";

const REGIONS = { Germany: "eu", "United States": "us", Vietnam: "vn" } as const;

const DECISIONS: Readonly<Record<Saved, ConsentDecision | undefined>> = {
  "Accept all": createConsentDecision(REQUESTED),
  "None yet": undefined,
  "Reject all": createConsentDecision([]),
};

/**
 * One visitor's `copy_code`: the consent it was gated on, and what each destination got.
 */
export interface GateResult {
  readonly effectiveConsent: ConsentDecision;
  readonly initialConsent: InitialConsent;
  readonly isPromptNeeded: boolean;
  /** Whether Global Privacy Control denied ads the visitor would otherwise allow. */
  readonly isRevokedBySignal: boolean;
  readonly receipts: { readonly google: Receipt; readonly meta: Receipt; readonly vercel: Receipt };
}

/** What the server function answers for the visitor; without a country header it fails closed. */
function initialConsentOf(visitor: Visitor, hasGlobalPrivacyControlSignal: boolean): InitialConsent {
  if (visitor === "No header") {
    return STRICTEST_INITIAL_CONSENT;
  }

  const region = REGIONS[visitor];
  const mode = resolveConsentMode(region);

  return {
    defaultConsent: resolveDefaultConsent({ hasGlobalPrivacyControlSignal, mode, requestedCategories: REQUESTED }),
    mode,
    region,
  };
}

/**
 * Sends `copy_code` through the package's own tracker and destinations, with each destination's delivery replaced by a
 * note of what it got, so nothing leaves the page.
 */
export function sendCopyCode(visitor: Visitor, saved: Saved, hasGlobalPrivacyControlSignal: boolean): GateResult {
  const initialConsent = initialConsentOf(visitor, hasGlobalPrivacyControlSignal);
  const storedDecision = DECISIONS[saved];
  const effectiveConsentUnder = (signal: boolean): ConsentDecision =>
    resolveEffectiveConsent({
      hasGlobalPrivacyControlSignal: signal,
      mode: initialConsent.mode,
      requestedCategories: REQUESTED,
      storedDecision,
    });
  const effectiveConsent = effectiveConsentUnder(hasGlobalPrivacyControlSignal);
  const receipts: { google: Receipt; meta: Receipt; vercel: Receipt } = { google: "no", meta: "no", vercel: "no" };

  const noted = (destination: Destination, name: "google" | "vercel"): Destination => ({
    ...destination,
    async send() {
      receipts[name] = "yes";
    },
  });

  const tracker = createClientTracker({
    anonymousId: () => "sample-visitor",
    catalog,
    destinations: [
      noted(createVercelAnalyticsDestination({ consentRequirement: "exempt" }), "vercel"),
      noted(createGoogleAnalyticsDestination(), "google"),
      createMetaDestination({
        isLimitedDataUseAllowed: () => initialConsent.mode === "opt-out",
        transport: ({ dataProcessingOptions }) => {
          receipts.meta = dataProcessingOptions.options.includes("LDU") ? "limited" : "yes";
        },
      }),
    ],
    getConsent: () => effectiveConsent,
    // Not every opt-in jurisdiction recognises the audience-measurement exemption, so there it is not claimed.
    isExemptionAllowed: () => initialConsent.mode === "opt-out",
  });

  tracker.track("copy_code", { name: "button" });

  return {
    effectiveConsent,
    initialConsent,
    isPromptNeeded: initialConsent.mode === "opt-in" && storedDecision === undefined,
    isRevokedBySignal: effectiveConsentUnder(false).ads && !effectiveConsent.ads,
    receipts,
  };
}
