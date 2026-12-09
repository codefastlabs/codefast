---
"@codefast/tracking": patch
---

`clearGoogleAnalyticsCookies` now also expires the `_ga` and `_ga_*` cookies GA4 writes on the registrable domain, so
withdrawing consent on a subdomain such as `hub.example.com` removes the cookies set on `example.com`.
