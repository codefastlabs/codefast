---
"@codefast/tracking": minor
---

**Breaking:** consent is enforced per destination, and Global Privacy Control revokes a stored `ads` grant.

- `resolveEffectiveConsent`, `useConsent`, `useGoogleConsentSync` and the gtag bootstrap apply GPC over the stored
  decision. `resolveEffectiveConsent` takes `storedDecision` (from `readStoredDecision`) instead of `storage` and
  `policyVersion`.
- `createClientTracker` takes `getConsent: () => ConsentDecision` instead of `isAnalyticsAllowed` and gates each
  destination on it. A destination declares its need with `isPermittedBy(consent)`, defaulting to `analytics`; Meta,
  TikTok and Microsoft UET need `ads`.
- `Destination.send` receives the admitted consent as its second argument. Ad destinations read it and drop
  `getDecision`; with no `getConsent` they send under Limited Data Use. They gain `isLimitedDataUseAllowed`: return
  `true` only under `"opt-out"` mode, and they keep sending under Limited Data Use while `ads` is denied.
- `createIsAnalyticsAllowed`, `IsAnalyticsAllowedOptions` and `client/is-analytics-allowed` become
  `createEffectiveConsentReader`, `EffectiveConsentReaderOptions` and `client/effective-consent-reader`, returning the
  whole decision. `ConsentRuntime.isAnalyticsAllowed` becomes `getEffectiveConsent`. Pass either as `getConsent`.
