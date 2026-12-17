# Sharing the appearance preference and the consent decision across `*.codefastlabs.com`

Question: the docs hub (`codefastlabs.com`) and one subdomain per package are prerendered/ISR on Vercel, so served HTML
is shared by every visitor. How should the appearance preference (`@codefast/theme`) and the consent decision
(`@codefast/tracking`) carry across every subdomain, without a flash of the wrong colors and without breaking either
package's published contract? Three follow-ups: when a stored consent decision must be asked again, what lifetime each
cookie gets, and whether a server may re-issue the consent cookie. The sites ask consent for first-party analytics only;
GPC denies ads only.

**Status:** Adopt (reviewed 2026-12-10)

- The mechanism is ready to adopt: one first-party cookie per value with
  `Domain=codefastlabs.com; Path=/; Secure; SameSite=Lax`, never `HttpOnly`, read synchronously by the existing inline
  `<head>` scripts before paint. All subdomains are same-site, so no third-party cookie rule applies, and the values are
  far below every size limit [docs] [inference].
- It waited on the owner, not on the platform, and the owner has decided: `@codefast/theme`'s "The preference may live
  in a shared first-party cookie" and `@codefast/tracking`'s "The consent record can be a cookie shared across
  subdomains" record it, and `ui.codefastlabs.com` and `di.codefastlabs.com` run it live
  ([rollout](https://github.com/codefastlabs/codefast/issues/1374)) [source].
- Re-asking: a wording-only change bumps `noticeVersion` and re-asks nobody; a new purpose, controller or recipient, or
  a scope wider than the banner states, bumps `policyVersion` and re-asks everyone; time expiry re-asks after six
  months, on the same clock for acceptance and refusal. A new subdomain re-asks nobody if the banner names the domain,
  not the sites [docs: EDPB 05/2020, CNIL, ICO] [inference].
- Lifetimes: the consent cookie gets `Max-Age` of 180 days from the decision, accept and refuse alike, with the record's
  `timestamp` as the authority; the appearance cookie gets 400 days, the Chrome cap, and needs no consent under the
  CNIL's and the ICO's exemptions, provided the privacy notice lists it [docs] [inference].
- Server re-issue: recommended, from a same-origin, uncached route on each site that echoes the cookies the request
  already carries, called once per session and after each change. It is not a "consent-cookie mirror" on this note's
  reading, but whether `@codefast/tracking` ships it is the owner's call; the docs shell can own it meanwhile [source]
  [inference].

## Current storage model of the two packages

- `@codefast/theme` 0.12.0 (catalog and npm agree) stores the appearance under `localStorage["ui-appearance"]`. The
  provider reads it in its `useState` initializer, writes it in the default `persist`, and syncs tabs over a
  `BroadcastChannel` named `appearance-sync` plus the `storage` event. `<AppearanceScript>` inlines a script that reads
  the same key before paint. `persistAppearance` replaces only the write, and the README states that the pre-paint
  script then has nothing to read. [source]
- Its [Charter](../../packages/theme/DECISIONS.md#charter) goal is to "work on prerendered, CDN-served pages, with no
  cookies, loaders or server functions"; its Non-goal is server-side persistence; its decision
  [The preference lives in `localStorage`](../../packages/theme/DECISIONS.md#the-preference-lives-in-localstorage) names
  the backend. [docs]
- `@codefast/tracking` 0.11.0 (local and npm agree) defines `ConsentStorage` (`load`, `save`, `clear`, `subscribe`) as
  public API, matching the
  [storage contract](../../packages/tracking/spec/spec-consent.md#the-consent-record-and-storage) whose wording is "the
  implementation supplies the backend". `useConsent` and `createEffectiveConsentReader` accept any `ConsentStorage`;
  `createConsentRuntime` always builds `createLocalStorageConsentStorage(config.storageKey)`. [source]
- The record carries `decision`, `policyVersion` and `timestamp`;
  [reading the stored decision](../../packages/tracking/spec/spec-consent.md#reading-the-stored-decision) rejects only a
  superseded `policyVersion` or a malformed decision, never an old `timestamp`. `noticeVersion` lives only on the
  [server receipt](../../packages/tracking/spec/spec-consent-receipts.md#the-receipt). `isConsentRecord` is exported.
  [source]
- The [page-load bootstrap](../../packages/tracking/spec/spec-destinations.md#page-load-bootstrap) built by
  `buildGoogleConsentBootstrapPreamble` runs `JSON.parse(window.localStorage.getItem(storageKey))`, and
  `ConsentConfig.storageKey` is documented as a `localStorage` key. [source]
- The anonymous id already lives in a cookie written by `writeBrowserCookie` with `path=/`, `samesite=lax`, `secure` on
  HTTPS, and no `Domain`, so it is host-only and differs per subdomain. Its
  [server persistence](../../packages/tracking/spec/spec-identity.md#server-persistence) re-issues the client's id via
  `Set-Cookie`, at most once per page load, because Safari limits script-written cookies. [source]
- The region default comes from a per-visitor, `private, no-store` server function the client calls once per session
  ([initial consent](../../packages/tracking/DECISIONS.md#initial-consent-resolves-through-a-client-round-trip)), cached
  per origin in `sessionStorage`. Every site therefore already runs one uncached function call per session. [source]

## Cookie mechanics

### Domain and same-site

- A `Domain` attribute makes the cookie available to that domain and all its subdomains; a leading dot is ignored; an
  omitted `Domain` makes a host-only cookie. [docs: MDN Set-Cookie]
- `document.cookie` can set a `Domain` only if it matches the document's domain; a foreign domain is silently ignored.
  So a script on `ui.codefastlabs.com` can write `Domain=codefastlabs.com`. [docs: MDN Document.cookie]
- Two origins with the same scheme and registrable domain are same-site (`www.example.com` and `login.example.com`).
  Every `https://*.codefastlabs.com` page is same-site with every other, so the cookie is first-party everywhere and
  `SameSite=Lax` sends it on every request between them. `SameSite=None` is unnecessary. [docs: web.dev same-site]
- `vercel.app` is on the Public Suffix List, so preview deployments on `*.vercel.app` cannot share a cookie and must
  fall back to host-only; `codefastlabs.com` is not on the list. [docs: PSL] The same fallback covers `localhost`.
  [inference]
- `__Host-` cookies must not carry a `Domain`, so that prefix is unusable here; `__Secure-` only requires `Secure`.
  [docs: MDN Set-Cookie]

### Size

- A user agent ignores a cookie whose name plus value exceeds 4096 octets, and ignores any attribute value over 1024
  octets. [docs: RFC 6265bis draft 22] An appearance value is a handful of bytes and a URL-encoded consent record is on
  the order of a hundred, so size is not a constraint; each cookie does ride every request to every subdomain, static
  assets included. [inference]
- A cookie value may not contain a double quote, comma, semicolon, backslash or whitespace, so the JSON consent record
  must be URL-encoded (or otherwise re-encoded) to live in a cookie. [docs: RFC 6265bis draft 22 `cookie-octet`]

### Lifetime caps

- RFC 6265bis: the user agent MUST limit a cookie's maximum age, the limit SHOULD NOT exceed 400 days, and a longer
  `Expires`/`Max-Age` MUST be reduced to the limit. The draft sits in the RFC Editor queue, not yet an RFC. [docs: RFC
  6265bis draft 22, IETF datatracker]
- Chrome (from 104) caps a cookie's expiry at 400 days from the time it was set; a longer value is clamped, not
  rejected, and setting the cookie again on a later visit extends it. [docs: Chrome blog]
- Safari does not cap the expiry of a first-party `document.cookie` write in current WebKit. On Apple platforms
  (`ENABLE_JS_COOKIE_CHECKING`), `clientSideCookieCap` returns a cap only for a script under Script Tracking Privacy and
  for the landing page of a link-decorated navigation from a classified tracker domain (24 hours); otherwise none.
  [source: WebKit `NetworkStorageSession.cpp`, `ResourceLoadStatisticsStore.h`] The ITP 2.1 seven-day expiry cap
  describes an older build. [docs: ITP 2.1 post; consistent with the Ahava secondary]
- What applies instead is deletion: "ITP deletes all cookies created in JavaScript and all other script-writeable
  storage after 7 days of no user interaction with the website", `LocalStorage` included. WebKit tags script-written
  cookies (`SetInJavaScript`) and the removal pass deletes them with `ScriptWrittenCookiesOnly::Yes`, leaving server-set
  cookies alone. The window is counted in operating dates, the days the browser was in use. [docs: WebKit Tracking
  Prevention; source: `CookieStorageSessionCocoa.mm`, `NetworkProcess.cpp`, `ResourceLoadStatisticsStore.cpp`]
- "A website is a registrable domain including all of its subdomains", and interaction is a click, tap or keyboard
  entry, not a scroll. A click on any `*.codefastlabs.com` site resets the clock for the shared cookies. [docs: WebKit
  Tracking Prevention]
- Moving from `localStorage` to a script-written cookie therefore keeps the Safari lifetime the same; only a server-set
  cookie escapes the deletion. [inference from the sources above]

## When a stored consent decision is asked again

The law sets no fixed term; the regulators tie a fresh request to a material change and to a reasonable interval.

- EDPB 05/2020, paragraph 110: "There is no specific time limit in the GDPR for how long consent will last", it depends
  on "the context, the scope of the original consent and the expectations of the data subject", and "If the processing
  operations change or evolve considerably then the original consent is no longer valid." Paragraph 111 recommends
  refreshing "at appropriate intervals". Example 11: a new purpose needs new consent. Paragraphs 64–65: informed consent
  names the controller, each purpose and every controller relying on it. [docs: EDPB]
- CNIL recommendation (consolidated 16 January 2026): store the choice "qu'il s'agisse d'un consentement ou d'un refus"
  so the visitor is not asked again "pendant un certain laps de temps"; renew collection "à des intervalles appropriés";
  and "conserver ces choix (tant le consentement que le refus) pendant une durée de 6 mois constitue une bonne
  pratique". For proof it suggests keeping each version of the collection code and a timestamped screenshot "pour chaque
  version du site". [docs: CNIL recommendation; FAQ question 21 repeats the six months]
- CNIL guidelines, paragraph 25: the visitor must be able to identify every controller and joint controller before
  choosing, through an exhaustive, current list. [docs: CNIL guidelines]
- ICO: "You must request fresh consent if your purposes or activities change or evolve"; you "should not repeatedly ask
  or prompt people to specify their preferences as a matter of course"; after a refusal, ask again only after a
  reasonable time, "six months is a suitable timeframe"; new technologies, a new purpose or new third parties each need
  reassessment and possibly fresh consent. [docs: ICO consent in practice]

Applied to the four cases:

| Change                                                                                                   | Re-ask?                                                          | Version bumped                        |
| -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------- |
| Banner or notice wording, translation, layout; purposes, controller, recipients and scope unchanged      | No                                                               | `noticeVersion`                       |
| A new purpose or category, a new controller, a new recipient (an analytics vendor added or swapped)      | Yes, everyone, refusers included                                 | `policyVersion` (and `noticeVersion`) |
| A purpose or recipient removed                                                                           | No; update the notice                                            | `noticeVersion`                       |
| A new subdomain site, same controller, purposes and vendors, banner naming "every codefastlabs.com site" | No: inside the stated scope                                      | none, unless the text changes         |
| A new site outside the stated scope (another registrable domain, or a banner that listed sites)          | Yes                                                              | `policyVersion`                       |
| Time                                                                                                     | Yes, six months after the decision, acceptance and refusal alike | none: enforced by the record's age    |

- Basis for the subdomain row: the CNIL FAQ's "one site" answer (see [below](#is-one-consent-valid-on-every-subdomain))
  holds when the visitor understands the scope, so the scope must be worded by domain; a banner that enumerates sites
  makes every new site a scope change. [docs: CNIL FAQ; inference]
- Basis for the vendor row: the EDPB and the CNIL require every controller to be named, and the ICO lists new third
  parties as a trigger; a processor swap under the same controller may not strictly need consent, but re-asking is the
  defensible default and the event is rare. [docs; inference]
- GPC never re-asks: it overrides `ads` at evaluation time and never rewrites the record
  ([effective consent](../../packages/tracking/spec/spec-consent.md#effective-consent)), and the sites do not request
  `ads`. [source]

Recommended `noticeVersion` policy [inference from the sources above]:

1. `noticeVersion` identifies the exact text shown: the banner plus the privacy-notice section it links, per language
   (`noticeLanguage` already carries the language). Bump it on any change to that text, however small; it re-asks
   nobody, and it is what the receipt and a timestamped screenshot per version prove.
2. `policyVersion` bumps only on a material change (the re-ask rows above); every `policyVersion` bump ships a new
   `noticeVersion`. It already re-prompts by construction (V6 in spec-consent).
3. Expiry runs on one clock: a decision older than 180 days reads as no decision, whether it granted or denied. The CNIL
   text treats "tant le consentement que le refus" alike, and the ICO's six months is the interval before re-asking a
   refuser; a shorter clock for refusals would read as nagging, a longer one would keep a stale consent no longer than a
   stale refusal. 180 days stays within "6 mois" for every month length.
4. Enforce expiry on the record's `timestamp`, not only on the cookie's `Max-Age`: a re-issue, a Safari deletion or a
   manual cookie edit would otherwise move the clock. The spec has no such rule today, so this is a spec change: an
   optional `maxDecisionAgeMs` on the consent configuration, applied in `readStoredDecision` before the shape guard.
   Saving a changed decision restarts the clock, because it is a new decision.

## Lifetimes

| Cookie         | Name (example)        | Value                   | Attributes                                              | `Max-Age`                                                      |
| -------------- | --------------------- | ----------------------- | ------------------------------------------------------- | -------------------------------------------------------------- |
| Consent record | `codefast-ui-consent` | URL-encoded record JSON | `Domain=codefastlabs.com; Path=/; Secure; SameSite=Lax` | 180 days from `timestamp` (15552000 at save), accept or refuse |
| Appearance     | `ui-appearance`       | `light` or `dark`       | `Domain=codefastlabs.com; Path=/; Secure; SameSite=Lax` | 400 days (34560000), the Chrome and RFC 6265bis ceiling        |

- Consent: the cookie expires with the decision, so a browser that never runs the reader's age check still drops it on
  time. A re-issue sets `Max-Age` to the time left (`timestamp` plus 180 days minus now), never a fresh 180 days. Both
  values sit far under Chrome's 400-day cap. [inference]
- The consent cookie needs no consent: the CNIL exempts "les traceurs conservant le choix exprimé par les utilisateurs
  sur le dépôt de traceurs", and the ICO exempts consent-mechanism cookies that remember the choice "over a period of
  time (eg 90 days)" when the user gets sufficient information in a prominent location. The ICO's 90 days is an example,
  not a limit; the CNIL's six months governs the EU-facing choice. [docs: CNIL guidelines paragraph 49; ICO exceptions]
- Appearance: no consent needed. The CNIL exempts user-interface personalisation trackers "(par exemple, pour le choix
  de la langue ou de la présentation d'un service), lorsqu'une telle personnalisation constitue un élément intrinsèque
  et attendu du service"; the CNIL recommendation still advises naming such trackers in the privacy notice. The UK's
  "appearance" exception covers adapting how a service "appears or functions in line with the subscriber's or user's
  preference", with clear information and "a simple and free means to object", and lists colour schemes. [docs: CNIL
  guidelines paragraph 49, CNIL recommendation section 5, ICO exceptions]
- The older WP29 Opinion 04/2012 reads the exemption narrowly: a UI customisation cookie is exempt for a session "or
  slightly more" unless information in a prominent location tells the user the preference is remembered. A short line
  next to the appearance control ("Saved for all codefastlabs.com sites") satisfies that reading too. [docs: WP194
  section 3.6; inference]
- Store only an explicit choice: write `light` or `dark`, and delete the cookie when the visitor picks `automatic`. That
  is the ICO's "simple and free means to object" in one control, keeps the stored data to what the choice needs, and
  leaves visitors who never choose with no appearance cookie. [inference]
- Why the cookie, unlike `localStorage`, enters ePrivacy scope at all: EDPB 2/2023 paragraph 44 says information used
  strictly inside the browser is not "gaining of access" "as long as the information does not leave the device", while a
  cookie is sent on every HTTP request to every subdomain (paragraph 32). The exemption covers it either way, but the
  move is what brings the appearance value into Art. 5(3). [docs: EDPB 2/2023; inference]
- On Safari both cookies, written by script, disappear after seven days of browser use without a click on any
  `codefastlabs.com` site, whatever `Max-Age` says; the next section is the fix. [docs; source]

## Server re-issue of the consent cookie

### What WebKit caps

- A `Set-Cookie` from a top-level navigation response is never capped: `applyCookiePolicyForThirdPartyCloaking` clears
  the transform for a top-site request. [source: WebKit `NetworkTaskCocoa.mm`]
- A same-site subresource response is capped to the CNAME-cloaking age (seven days) when its last CNAME's registrable
  domain differs from the first party and from the top host's own CNAME, or, when it has no CNAME, when its IP address
  shares fewer than 16 (IPv4) or 64 (IPv6) leading bits with the top host's address. [source: WebKit
  `NetworkTaskCocoa.mm`, commit `b0305b173106` for the IP rule; docs: WebKit Tracking Prevention table]
- So a `fetch` to the page's own origin is safe: same host, same CNAME, same address. A `fetch` from one subdomain to
  another, or to the apex, is not reliably safe, because Vercel may resolve them through different records (a CNAME for
  a subdomain, an address record for an apex); that DNS layout was not checked. [source; inference]
- A server-set cookie is not tagged `SetInJavaScript`, so the seven-day removal of script-written storage skips it. A
  later `document.cookie` write of the same name makes it script-written again until the next re-issue. [source:
  `CookieStorageSessionCocoa.mm`, `NetworkProcess.cpp`; inference for the overwrite]

### Is it a "consent-cookie mirror"?

- The [Charter](../../packages/tracking/DECISIONS.md#charter) Non-goal reads "A server-side tracker: no beacon relay or
  ingest endpoint, no consent-cookie mirror." It sits under the server-side tracker: a mirror there is a second, server
  copy of the consent state kept so a server can gate tracking. [docs; inference]
- A re-issue keeps one cookie, written with the bytes the request already carried, and no server reads it to gate
  anything; it is the pattern the package already accepts for the anonymous id
  ([decision](../../packages/tracking/DECISIONS.md#the-anonymous-id-is-minted-by-the-client-and-persisted-by-the-server)).
  On that reading it is not a mirror. [inference]
- It is still a new server surface touching the consent record, and the Non-goal's wording is short enough to read
  either way, so shipping it inside `@codefast/tracking` needs the owner's decision. Hosting it in `docs-shell` does not
  touch the package's Non-goal. [inference]

### Options and cost

| Option                                                                       | Safari outcome                    | Cost                                                                                     |
| ---------------------------------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------- |
| A. No re-issue; script-written cookies only                                  | Lost after 7 days without a click | None; opt-in Safari visitors who return after a quiet week see the banner again          |
| B. Same-origin route per site, called once per session and after each change | Survives to its `Max-Age`         | One uncached function call per visitor session per site, beside the initial-consent call |
| C. Middleware re-issuing on every response                                   | Survives                          | `Set-Cookie` on every response; Vercel stops caching those responses, which defeats ISR  |

- Recommend B. The route (for example `POST /_prefs/refresh`) reads the consent and appearance cookies from the request,
  validates the record with `isConsentRecord` and the appearance against its three values, drops anything else, and
  answers `204` with `Cache-Control: private, no-store` and one `Set-Cookie` per valid cookie: same name, same `Domain`,
  consent `Max-Age` set to the time left, appearance 400 days. No body, so nothing from the client is echoed except a
  value already in its own cookie, and a refusal is re-issued like a grant. [inference from the WebKit source, Vercel
  CDN docs and the identity spec's re-issue shape]
- It never runs on a prerendered response, so ISR is untouched; the session cadence mirrors the anonymous id's "at most
  one persist request per page load", only rarer. [inference]
- Option C fails on cost and caching: Vercel's CDN does not cache a response carrying `set-cookie`. [docs: Vercel CDN
  cache]

## No flash on shared HTML

- Vercel's CDN does not cache a response whose `Vary` names `Cookie`, and does not cache a response carrying
  `set-cookie`. [docs: Vercel CDN cache, Vercel changelog] So a server that reads the appearance cookie to render the
  right class either loses ISR on every page or bakes one visitor's value for everyone. Splitting pages per appearance
  behind routing middleware would multiply every ISR page by three. [inference]
- The flash-free path is unchanged from today's design: the server renders defaults, and an inline `<head>` script reads
  the cookie synchronously through `document.cookie` and corrects `<html>` before paint. `document.cookie` is
  synchronous and blocking, which is exactly what a pre-paint script needs. [docs: MDN Document.cookie; source:
  `appearance-script.tsx`]
- The consent bootstrap has the same shape: it must read the shared cookie synchronously before
  `gtag("consent", "default", …)`, so the Cookie Store API cannot serve it. [inference]

## Cross-subdomain live sync

- `BroadcastChannel` works only between browsing contexts of the same origin and storage partition, and the `storage`
  event is origin-scoped too, so neither reaches a tab on another subdomain. [docs: MDN Broadcast Channel API]
- The Cookie Store API fires `change` on `CookieStore` in window contexts for script-visible cookie changes. [docs: MDN
  Cookie Store API] Its support per MDN browser-compat-data: Chrome 87, Firefox 140, Safari 18.4; Baseline newly
  available since June 2025; secure contexts only; promise-based. [docs: MDN BCD]
- The repo's browser floor is Chrome/Edge 136, Firefox 136 and Safari 18.4 ([SUPPORT.md](../../SUPPORT.md#browsers)), so
  Firefox 136–139 lacks it: feature-detect `cookieStore` for change events and fall back to re-reading the cookie on
  `visibilitychange`/`focus`. [inference]
- Verdict on the Cookie Store API: an optional enhancement for live cross-subdomain sync, not a storage backend; it is
  asynchronous, so it can never drive the pre-paint read. Whether a `Domain` cookie written on one subdomain fires
  `change` in a tab on another was not tested. [inference]

## Is one consent valid on every subdomain?

- CNIL FAQ, question 35 (page of 29 April 2026): "Oui, c'est possible dans certaines conditions" — when publishing on
  several domains or subdomains "relève uniquement d'un choix technique et que l'utilisateur perçoit l'ensemble commun
  un seul site en comprenant la portée de son consentement, alors celui-ci peut être recueilli une seule fois". The
  example spans a main site, a `sport.` subdomain and a separate domain of the same publisher. It distinguishes this
  from multi-property ("cross-domain") consent across a group's distinct sites, on which the CNIL has announced work.
  [docs: CNIL FAQ]
- A docs hub plus one subdomain per package of the same product, one controller and one privacy notice fits the CNIL's
  "one site" case, provided the banner says the choice applies to all of `codefastlabs.com`. [inference]
- CNIL multi-device recommendation (16 January 2026), by analogy: if one action consents for every device, refusal and
  withdrawal must have "la même simplicité et la même portée". The shared cookie must therefore carry deny and withdraw
  as well as grant, and a withdrawal must clear tracking state on every subdomain. [docs: CNIL multi-device; inference
  for subdomains]
- The ICO does not address subdomains; the EDPB's paragraphs 64–65 are met as long as every site shares the controller,
  the `analytics` purpose and the vendors. [docs; inference]
- A shared decision is still recorded per event by the
  [server receipt](../../packages/tracking/DECISIONS.md#a-server-receipt-not-the-client-record-is-the-proof-of-consent);
  its `noticeVersion` identifies a banner text that states the cross-subdomain scope. [inference from
  [spec-consent-receipts](../../packages/tracking/spec/spec-consent-receipts.md)]

## Minimal API changes

### `@codefast/tracking` (fits its contract; needs a spec amendment)

1. Add `createCookieConsentStorage({ name, domain?, maxAgeSeconds? })` implementing `ConsentStorage`: URL-encoded JSON
   of the same record, `Domain` only when `location.hostname` is the domain or under it, `Secure` on HTTPS,
   `SameSite=Lax`, `Max-Age` counted from the record's `timestamp`, the same record guard, in-memory degradation and
   cache rule as the `localStorage` storage, and `subscribe` driven by `cookieStore` `change` where present plus a
   `visibilitychange` re-read. Additive. [inference]
2. Add an optional `storage?: ConsentStorage` to `ConsentRuntimeOptions`, defaulting to today's
   `createLocalStorageConsentStorage(config.storageKey)`. Additive; existing callers keep their behaviour. [inference]
3. Give `GtagConsentBootstrapOptions` (and the preamble options) an optional
   `consentStorage?: "local-storage" | { cookie: string }` descriptor that switches the inline read to a
   `document.cookie` lookup plus `decodeURIComponent`. Default stays `localStorage`. [inference]
4. Add an optional decision age (`maxDecisionAgeMs`) to the consent configuration, applied by `readStoredDecision` and
   by the bootstrap's inline read alike, so every surface expires the same record at the same moment. Additive when
   absent. [inference]
5. Read the cookie first and fall back to the legacy `localStorage` record during migration, then write only the cookie;
   otherwise every returning visitor is re-prompted once. [inference]
6. Withdrawal must clear on the shared domain: the record cookie with the same `Domain`, and Google's cookies. The tag
   sets cookies "on the highest level of domain possible" (`blog.example.com` → `example.com`) [docs: Google tag cookie
   guide], while `clearGoogleAnalyticsCookies` expires `domain=.${hostname}`, the host itself, so on
   `ui.codefastlabs.com` it misses a `_ga` set on `codefastlabs.com`. [source] This is a gap today on any subdomain,
   independent of this question.

Spec impact: the [storage contract](../../packages/tracking/spec/spec-consent.md#the-consent-record-and-storage) already
allows any backend, but "Persisted as plain JSON with exactly this shape" and the bootstrap's synchronous-read rationale
need wording for an encoded cookie lane, `ConsentConfig.storageKey`'s doc names `localStorage`, and
[reading the stored decision](../../packages/tracking/spec/spec-consent.md#reading-the-stored-decision) needs the age
step. A server re-issue route is outside the package until the owner reads the Non-goal (see
[above](#is-it-a-consent-cookie-mirror)). [docs; inference]

### `@codefast/theme` (needs a Charter decision first)

1. A declarative `storage` prop shared by `<AppearanceProvider>` and `<AppearanceScript>`:
   `storage?: "local-storage" | { cookie: { name: string; domain?: string | undefined; maxAgeSeconds?: number | undefined } } | undefined`,
   default `"local-storage"`. It must be data, not a function, because the script is serialised into inline source;
   `toScriptSafe` already escapes injected strings. Additive. [inference from source]
2. With a cookie descriptor: the script reads the cookie (falling back to `localStorage[storageKey]` for migration), the
   provider's initializer reads the same, the default `persist` writes `light` or `dark` and deletes the cookie on
   `automatic` (and may keep writing `localStorage` so same-origin tab sync keeps working), and cross-subdomain sync
   uses `cookieStore` `change` where present plus a `visibilitychange` re-read. [inference]
3. `persistAppearance` keeps its meaning; the app's re-issue route covers Safari lifetime without a package change. The
   README's "nothing to read" caveat then applies only when no cookie descriptor is given. [inference]
4. `STORAGE_KEY` (`"ui-appearance"`) is already a valid cookie name token and can stay the default cookie name.
   [inference]

Both changes are additive at the type level; on `0.x` they ship as minor versions either way. [docs: theme README]

## Sources

- `packages/theme` at `main` commit `8a1441ef5`: `README.md`, `DECISIONS.md`, `src/*.ts(x)`; `@codefast/theme` 0.12.0
  (`npm view @codefast/theme version` → 0.12.0, `package.json` agrees).
- `packages/tracking` at the same commit: `DECISIONS.md`, `spec/README.md`, `spec/spec-consent.md`,
  `spec/spec-destinations.md`, `spec/spec-identity.md`, `spec/spec-consent-receipts.md`,
  `src/client/{consent-storage,consent-runtime,browser-cookie}.ts`, `src/core/{consent,consent-config}.ts`,
  `src/destinations/{google-analytics,google-consent}.ts`, `src/react/gtag-consent-bootstrap.tsx`; `@codefast/tracking`
  0.11.0 (`npm view` → 0.11.0, `package.json` agrees). `SUPPORT.md#browsers` at the same commit.
- Directive 2002/58/EC as amended by 2009/136/EC, Article 5(3) (consolidated 19 December 2009) —
  https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02002L0058-20091219, read 2026-12-08.
- EDPB Guidelines 05/2020 on consent, version 1.1 (adopted 4 May 2020), paragraphs 64–65, 82, 110–111, example 11 —
  https://www.edpb.europa.eu/system/files/documents/files/file1/edpb_guidelines_202005_consent_en.pdf, text extracted
  with `pypdf` 2026-12-08.
- EDPB Guidelines 2/2023 on the technical scope of Art. 5(3) ePrivacy, version 2.0 (adopted 7 October 2024), paragraphs
  32, 43–44 —
  https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf.
- Article 29 Working Party, Opinion 04/2012 on cookie consent exemption (WP194, 7 June 2012), sections 3.6 and 5 —
  https://ec.europa.eu/justice/article-29/documentation/opinion-recommendation/files/2012/wp194_en.pdf.
- CNIL, recommandation « cookies et autres traceurs », consolidated version of 16 January 2026 (deliberations 2020-092
  and 2025-131), sections on "conservation des choix", "preuve du consentement" and exempt trackers —
  https://cnil.fr/sites/default/files/2026-01/recommandation_cookies_consolidee.pdf.
- CNIL, lignes directrices, délibération n° 2020-091 (17 September 2020), paragraphs 25 and 49 —
  https://www.cnil.fr/sites/cnil/files/atoms/files/lignes_directrices_de_la_cnil_sur_les_cookies_et_autres_traceurs.pdf.
  The amended guidelines (multi-device) were not read.
- CNIL, Questions-réponses cookies et autres traceurs (page of 29 April 2026), questions 21, 28 and 35 —
  https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/FAQ.
- CNIL, recommandations finales sur le consentement multi-terminaux (16 January 2026) —
  https://www.cnil.fr/fr/cookies-et-autres-traceurs-recommandations-finales-sur-le-consentement-multi-terminaux.
- ICO, Guidance on the use of storage and access technologies: "How do we manage consent in practice?" and "What are the
  exceptions?" (Welsh-site mirror, no page date shown; the English pages returned 403), read 2026-12-08 —
  https://cy.ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/how-do-we-manage-consent-in-practice/,
  https://cy.ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/.
- Secondary, for the UK exceptions' statutory origin (Data (Use and Access) Act 2025, PECR Schedule A1) only: GOV.UK DUA
  Act PECR factsheet (27 June 2025) —
  https://www.gov.uk/government/publications/data-use-and-access-act-2025-factsheets/data-use-and-access-act-factsheet-pec-regulations.
- WebKit source at `main` commit `5d77ea9c3dc7` (2026-12-08): `Source/WebKit/NetworkProcess/cocoa/NetworkTaskCocoa.mm`,
  `Source/WebKit/NetworkProcess/cocoa/NetworkDataTaskCocoa.mm`, `Source/WebKit/Shared/NetworkStorageSession.cpp`,
  `Source/WebKit/NetworkProcess/cocoa/NetworkStorageSessionCocoa.mm`,
  `Source/WebCore/platform/network/cocoa/CookieStorageSessionCocoa.mm`,
  `Source/WebKit/NetworkProcess/NetworkProcess.cpp`,
  `Source/WebKit/NetworkProcess/Classifier/ResourceLoadStatisticsStore.{h,cpp}`, `Source/WTF/wtf/PlatformEnableCocoa.h`
  — https://github.com/WebKit/WebKit.
- WebKit commit `b0305b173106`, "Cap cookie lifetimes to 7 days for responses from third party IP addresses"
  (bug 246477) — https://github.com/WebKit/WebKit/commit/b0305b173106, https://bugs.webkit.org/show_bug.cgi?id=246477.
- WebKit, Tracking Prevention in WebKit (no page date shown), read 2026-12-08 — https://webkit.org/tracking-prevention/.
- WebKit, Intelligent Tracking Prevention 2.1 (2019-02-21) —
  https://webkit.org/blog/8613/intelligent-tracking-prevention-2-1/.
- WebKit, CNAME Cloaking and Bounce Tracking Defense (2020-11-12) —
  https://webkit.org/blog/11338/cname-cloaking-and-web-privacy/.
- Secondary: Simo Ahava, Expiration Cap Removed From JavaScript Cookies In WebKit Browsers (2022-11-14) —
  https://www.simoahava.com/privacy/first-party-cookies-webkit-revisited/.
- Chrome, Cookie Expires and Max-Age attributes now have upper limit (Chrome 104) —
  https://developer.chrome.com/blog/cookie-max-age-expires, read 2026-12-08.
- RFC 6265bis, draft-ietf-httpbis-rfc6265bis-22 (2025-12-01): limits, lifetime, `cookie-octet` —
  https://www.ietf.org/archive/id/draft-ietf-httpbis-rfc6265bis-22.txt; status (RFC Ed Queue) —
  https://datatracker.ietf.org/doc/draft-ietf-httpbis-rfc6265bis/, read 2026-12-08.
- MDN Set-Cookie — https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie, read 2026-12-08.
- MDN Document.cookie — https://developer.mozilla.org/en-US/docs/Web/API/Document/cookie, read 2026-12-08.
- MDN Cookie Store API — https://developer.mozilla.org/en-US/docs/Web/API/Cookie_Store_API; support from
  mdn/browser-compat-data `api/CookieStore.json` at commit `d33c9d1`.
- MDN Broadcast Channel API — https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API, read 2026-12-08.
- web.dev, Understanding same-site and same-origin — https://web.dev/articles/same-site-same-origin.
- Public Suffix List, version 2026-12-07_11-29-04_UTC, commit `f28627a` — https://publicsuffix.org/list/.
- Vercel CDN Cache (page modified 2026-09-14) — https://vercel.com/docs/caching/cdn-cache; changelog "Vary: Cookie
  responses no longer cached" (2026-09-30) — https://vercel.com/changelog/vary-cookie-responses-no-longer-cached.
- Google tag, Customize cookies (`cookie_domain: auto`) —
  https://developers.google.com/tag-platform/security/guides/customize-cookies.

## Revisit when

- The owner records a decision in `packages/theme/DECISIONS.md` on cookie storage (the Charter's "no cookies" goal) or
  in `packages/tracking` on the cookie lane, the decision age, or a server re-issue against the "no consent-cookie
  mirror" Non-goal: the Status then moves to Adopt for that package.
- The sites start requesting `ads` or add an analytics vendor: that is a `policyVersion` bump and a new banner.
- WebKit changes `clientSideCookieCap`, the script-written removal pass, or the cloaking rules in `NetworkTaskCocoa.mm`;
  or a test shows Vercel serving the apex and subdomains through records that trip the cloaking cap for same-origin
  requests.
- The CNIL changes its six-month good practice or publishes its multi-property ("cross-domain") recommendation; the ICO
  changes its six-month or exception guidance; the EDPB revises Guidelines 05/2020.
- RFC 6265bis is published as an RFC with a lifetime limit other than 400 days.
- The browser floor in `SUPPORT.md` reaches Firefox 140, making Cookie Store `change` events available on every
  supported browser.
- Vercel changes how its CDN or ISR treats `Vary: Cookie` or `Set-Cookie` responses.
