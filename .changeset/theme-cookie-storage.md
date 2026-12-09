---
"@codefast/theme": minor
---

`AppearanceProvider` and `AppearanceScript` accept a `storage` option that can keep the appearance in a cookie shared
across subdomains.

- The cookie holds only `light` or `dark`; choosing `automatic` deletes it.
- A `legacyLocalStorageKey` is read until the first write, so visitors keep an earlier choice.
- `storageKey` keeps working unchanged.
