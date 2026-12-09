---
"@codefast/tracking": minor
---

Add `createCookieConsentStorage` (`@codefast/tracking/client/cookie-consent-storage`), which keeps the consent record in
a cookie shared across subdomains, plus `encodeConsentCookieValue` and `parseConsentCookieValue`. `createConsentRuntime`
accepts a `storage` option, and `ConsentConfig.maxDecisionAgeDays` asks again, in the gtag bootstrap too, once a stored
decision is older.
