import type { ConsentCategory, ConsentDecision } from "#core/consent";
import { CONSENT_CATEGORIES } from "#core/consent";

/**
 * gtag.js's default queue-array name — shared so the bootstrap and the runtime sync cannot disagree.
 *
 * @since 0.5.0-canary.6
 */
export const DEFAULT_DATA_LAYER_NAME = "dataLayer";

type GoogleConsentState = "denied" | "granted";

const MILLISECONDS_PER_DAY = 86_400_000;

/**
 * Consent Mode v2 params issued via `gtag('consent', …)` — shared by the bootstrap and the runtime
 * so signal mapping cannot drift between them.
 *
 * @since 0.5.0-canary.6
 */
export interface GoogleConsentParams {
  ad_personalization: GoogleConsentState;
  ad_storage: GoogleConsentState;
  ad_user_data: GoogleConsentState;
  analytics_storage: GoogleConsentState;
  region?: ReadonlyArray<string> | undefined;
  wait_for_update?: number | undefined;
}

/**
 * Which per-category decision each Consent Mode v2 signal follows: `analytics` drives
 * `analytics_storage`; `ads` drives all three ads signals together.
 */
const GOOGLE_CONSENT_SIGNAL_CATEGORIES = {
  ad_personalization: "ads",
  ad_storage: "ads",
  ad_user_data: "ads",
  analytics_storage: "analytics",
} as const satisfies Record<
  "ad_personalization" | "ad_storage" | "ad_user_data" | "analytics_storage",
  ConsentCategory
>;

type GoogleConsentSignal = keyof typeof GOOGLE_CONSENT_SIGNAL_CATEGORIES;

/**
 * Maps a package `ConsentDecision` onto Consent Mode v2's four storage signals.
 *
 * @since 0.5.0-canary.6
 */
export function toGoogleConsentParams(decision: ConsentDecision): GoogleConsentParams {
  // Derived from the signal map (not hand-written per signal) so the runtime params and
  // the bootstrap fragment below can never disagree.
  return {
    ad_personalization: decision[GOOGLE_CONSENT_SIGNAL_CATEGORIES.ad_personalization] ? "granted" : "denied",
    ad_storage: decision[GOOGLE_CONSENT_SIGNAL_CATEGORIES.ad_storage] ? "granted" : "denied",
    ad_user_data: decision[GOOGLE_CONSENT_SIGNAL_CATEGORIES.ad_user_data] ? "granted" : "denied",
    analytics_storage: decision[GOOGLE_CONSENT_SIGNAL_CATEGORIES.analytics_storage] ? "granted" : "denied",
  };
}

/** JS fragment that validates a stored `ConsentRecord.decision` shape inside a bootstrap. */
function consentDecisionShapeCheckExpression(): string {
  return CONSENT_CATEGORIES.map((category) => `typeof record.decision[${JSON.stringify(category)}] === "boolean"`).join(
    " && ",
  );
}

/** JS object-literal fragment copying `consent` with `ads` denied — the GPC step of `resolveEffectiveConsent`. */
function consentWithAdsDeniedExpression(): string {
  return `{ ${CONSENT_CATEGORIES.map((category) => `${category}: ${category === "ads" ? "false" : `consent.${category}`}`).join(", ")} }`;
}

/**
 * JS object-literal fragment for `gtag("consent", "default", { … })` — generated from
 * {@link GOOGLE_CONSENT_SIGNAL_CATEGORIES} so runtime and bootstrap stay aligned.
 */
function consentSignalAssignmentsExpression(): string {
  return (Object.keys(GOOGLE_CONSENT_SIGNAL_CATEGORIES) as Array<GoogleConsentSignal>)
    .map((signal) => {
      const category = GOOGLE_CONSENT_SIGNAL_CATEGORIES[signal];

      return `${signal}: consent.${category} ? "granted" : "denied"`;
    })
    .join(",\n      ");
}

/**
 * Options for `buildGoogleConsentBootstrapPreamble`.
 *
 * @since 0.5.0-canary.6
 */
export interface GoogleConsentBootstrapPreambleOptions {
  /** localStorage key holding the package's `ConsentRecord`. */
  consentStorageKey: string;
  dataLayerName: string;
  /** Literal fallback when nothing valid is stored — baked into the script as JSON. */
  defaultConsent: ConsentDecision;
  /** The configuration's `maxDecisionAgeDays`: an older record is ignored, as `readStoredDecision` ignores it. */
  maxDecisionAgeDays?: number | undefined;
  policyVersion: string;
}

/**
 * Shared head of the gtag consent bootstrap: dataLayer init, `gtag()` stub,
 * stored-decision read (policy version, shape and age checked), the GPC tightening, and the
 * Consent Mode v2 "default" signal. A builder appends only its tag-specific tail, so the consent
 * logic is written once.
 *
 * @since 0.5.0-canary.6
 */
export function buildGoogleConsentBootstrapPreamble(options: GoogleConsentBootstrapPreambleOptions): string {
  const dataLayerAccess = `window[${JSON.stringify(options.dataLayerName)}]`;
  const ageCheck =
    options.maxDecisionAgeDays === undefined
      ? ""
      : ` && typeof record.timestamp === "number" && Date.now() - record.timestamp <= ${JSON.stringify(options.maxDecisionAgeDays * MILLISECONDS_PER_DAY)}`;

  return `
    ${dataLayerAccess} = ${dataLayerAccess} || [];
    function gtag(){${dataLayerAccess}.push(arguments);}
    var storedConsent = null;
    try {
      var record = JSON.parse(window.localStorage.getItem(${JSON.stringify(options.consentStorageKey)}));
      if (record && record.policyVersion === ${JSON.stringify(options.policyVersion)} && record.decision && ${consentDecisionShapeCheckExpression()}${ageCheck}) {
        storedConsent = record.decision;
      }
    } catch (e) {}
    var consent = storedConsent || (${JSON.stringify(options.defaultConsent)});
    if (consent.ads && window.navigator && window.navigator.globalPrivacyControl === true) {
      consent = ${consentWithAdsDeniedExpression()};
    }
    gtag("consent", "default", {
      ${consentSignalAssignmentsExpression()}
    });`;
}

/**
 * Reads or creates a named `window[dataLayerName]` queue array.
 *
 * @since 0.5.0-canary.6
 */
export function ensureDataLayer(dataLayerName: string): Array<unknown> | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }

  const existing = Reflect.get(window, dataLayerName);
  const layer: Array<unknown> = Array.isArray(existing) ? existing : [];

  Reflect.set(window, dataLayerName, layer);

  return layer;
}

/**
 * GA4's event-name rules (letter start, letters/digits/underscores only, ≤40 chars).
 * Catalog `track` names that fail this are accepted by gtag/MP HTTP but dropped at GA4
 * processing with no client error — destinations warn and skip instead of sending nowhere.
 */
const GA4_EVENT_NAME_PATTERN = /^[A-Za-z][\w]{0,39}$/;

function isGa4EventName(name: string): boolean {
  return GA4_EVENT_NAME_PATTERN.test(name);
}

/**
 * Warns and returns `false` when `eventName` would be rejected by GA4.
 *
 * @since 0.5.0-canary.6
 */
export function warnUnlessGa4EventName(destinationName: string, eventName: string): boolean {
  if (isGa4EventName(eventName)) {
    return true;
  }

  console.warn(
    `[tracking] "${destinationName}" dropped event "${eventName}" — GA4 event names must start with a letter and contain only letters, digits, or underscores (max 40 chars)`,
  );

  return false;
}
