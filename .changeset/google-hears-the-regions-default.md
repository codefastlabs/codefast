---
"@codefast/tracking": patch
---

`useGoogleConsentSync` also tells Google what the visitor's region allows before they choose. In an opt-out region, a
tag loaded with the page stayed at `denied` while the tracker was already sending, and a tag loaded late started without
any consent state.
