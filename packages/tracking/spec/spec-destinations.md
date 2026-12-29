# spec-destinations — Fan-Out Targets and Reference Destinations

## The destination interface

A destination is the tracker's only dependency for delivery — never a specific provider SDK:

- `name` — a stable identifier for logs/warnings.
- `consentRequirement` — `"required"` (default) or `"exempt"` ([exemption rules](#exemption-rules)).
- `isPermittedBy(decision)` — whether the visitor's [effective consent](spec-consent.md#effective-consent) permits this
  destination to receive identified envelopes. Optional; the default is `analytics` granted, the right purpose for a
  measurement sink. An advertising destination MUST declare its own, gated on `ads`
  ([ad destinations](spec-advertising.md#ad-destinations)).
- `send(envelope, decision)` — accepts a [`TrackedEvent`](spec-event-model.md#the-trackedevent-envelope) and the
  effective decision the gate admitted it under (absent when the tracker has no gate), and returns a deferred/awaitable
  result. A destination that restricts what it sends by consent MUST derive the restriction from that decision, never
  from a second read of its own, so the gate and the restriction can never disagree. Destinations own their transport:
  queueing, batching, and unload delivery are the destination's (or its underlying tag's) job — the tracker adds no
  queue in front.
- `onErasure(id)` — optional. Erases this destination's trace of the subject when the tracker's
  [erasure](spec-tracker.md#erasure) runs: clear the destination's cookies and stop sending, and — where the platform
  offers one — request per-visitor deletion. A sink with nothing to erase omits it. It MUST NOT imply a deletion the
  platform does not perform.

`send` SHOULD never throw synchronously; the tracker contains both failure shapes regardless
([delivery error handling](spec-tracker.md#delivery-error-handling)).

## Exemption rules

`consentRequirement: "exempt"` asserts the sink is cookieless and identifier-free: it may then receive
identifier-stripped envelopes while its own consent is not met ([the exempt lane](spec-tracker.md#the-exempt-lane)). The
default MUST be `"required"`, so pre-consent delivery is an explicit opt-in by the integrator.

A sink MAY be declared `"exempt"` only if it satisfies **all** of the following (the CNIL audience-measurement
exemption):

1. No client-side persistent storage or read-back of a stable device identifier — no cookies, no local-storage ids, no
   fingerprint. A daily-salted rotating hash qualifies; a stable hash does not.
2. Purpose strictly limited to first-party audience measurement — no ad or marketing use.
3. Single-site scope; no cross-site/cross-app linkage of the same user.
4. No cross-referencing with other datasets (CRM, other-site stats).
5. IP address truncated or discarded, never stored raw.
6. Output is aggregate/anonymous, not directly or indirectly re-identifiable.
7. Retention capped.
8. Transparency plus a free, simple opt-out even when banner-exempt.

Exemption waives the consent banner only, and only where the jurisdiction recognises it, so it MUST be withholdable per
jurisdiction through the tracker's `isExemptionAllowed`, never fixed at build time
([why](../DECISIONS.md#the-cookieless-exemption-is-gated-per-jurisdiction)).

## Property flattening

Analytics sinks accept flat scalar params only. Before handing properties to such a sink:

- `string`, `number`, `boolean` values pass through.
- `null` passes through only when the sink accepts it (a per-sink `allowNull` switch); otherwise it is dropped.
- `undefined`/absent values are dropped.
- Any other value (object, array, …) is JSON-serialized to a string — never silently dropped by the destination layer.

## Google Analytics 4 via gtag.js

Normative for any implementation targeting GA4 under Consent Mode v2. The tag loads in Advanced Consent Mode
([why](../DECISIONS.md#the-google-tag-loads-under-advanced-consent-mode)).

### Consent signal mapping

One decision drives four signals; the mapping MUST be defined once so runtime updates and the page-load bootstrap cannot
drift:

| Consent Mode v2 signal | Driven by category |
| ---------------------- | ------------------ |
| `analytics_storage`    | `analytics`        |
| `ad_storage`           | `ads`              |
| `ad_user_data`         | `ads`              |
| `ad_personalization`   | `ads`              |

`true` → `"granted"`, `false` → `"denied"`.

The mapping sets neither of Consent Mode's optional `region` (the region codes a `default` command is scoped to) nor
`wait_for_update` (milliseconds the tag waits for an `update` before firing). `GoogleConsentParams` types both, and a
caller that sets them in its own `gtag("consent", …)` call hands them to the tag unchanged.

### Page-load bootstrap

Runs before any tag, e.g. as an inline head script:

1. Ensure the command-queue stub exists (the `dataLayer` array + a `gtag()` that pushes into it). First stub wins —
   recreating would orphan already-queued commands; every helper on one page MUST use the same queue name (default
   `dataLayer`).
2. Read the [stored consent record](spec-consent.md#the-consent-record-and-storage) synchronously from `localStorage`
   under `storageKey`, validating policy version, decision shape and, when the configuration sets `maxDecisionAgeDays`,
   a numeric `timestamp` within that age ([reading rule](spec-consent.md#reading-the-stored-decision)); failures fall
   back to the baked-in default decision. Shared/cached HTML MUST bake the
   [strictest default](spec-consent.md#initial-consent) and upgrade after hydration
   ([spec-server-lane](spec-server-lane.md)). Then apply the [GPC rule](spec-consent.md#effective-consent): a live
   `navigator.globalPrivacyControl` forces `ads` denied, over a stored grant too.
3. Issue the consent **default** signal from that decision.
4. **Then always load the tag** — even when storage is denied. The default signal MUST precede tag load.
5. Queue the tag's own init commands (`js`, `config`) before injecting the script; the tag replays the queue in order
   once it boots. Script injection is idempotent — a second load call that finds the script already present is a no-op.
   A CSP nonce, when used, MUST reach both the inline bootstrap and the injected script element.

The bootstrap does not read a cookie-encoded record, so a site that keeps the record in a cookie does not mount it: it
runs the tag in basic Consent Mode, loading it only once analytics is effective
([why](../DECISIONS.md#the-consent-record-can-be-a-cookie-shared-across-subdomains)).

### Runtime updates

Whenever the visitor's decision changes (banner choice, preferences page, cross-tab sync), issue the consent **update**
signal with the same mapping so already-loaded tags pick up the change without a reload. Issue it too when the
[resolved region](spec-server-lane.md) allows a category before any decision: the page loaded under the strictest
default ([why](../DECISIONS.md#initial-consent-resolves-through-a-client-round-trip)), and only this signal tells the
tag otherwise. Implementations SHOULD also run an idempotent tag load when analytics becomes effective, for pages where
the bootstrap did not run.

### Event delivery

Forward catalog events as GA4 custom events with [flattened properties](#property-flattening) (null not allowed). GA4
event names must match `^[A-Za-z][A-Za-z0-9_]{0,39}$` — names failing this are accepted by the transport but dropped at
GA4 processing, so the destination MUST warn and skip instead of sending nowhere. Page views are not this destination's
job (the tag's own config/enhanced measurement handles them). If the tag/queue is absent, `send` is a silent no-op.

### Withdrawal

Consent Mode stops using Google's cookies once denied but never removes them. On analytics withdrawal the implementation
MUST expire `_ga` and every `_ga_*` cookie on `path=/`, host-only and at every domain level of the host up to its
top-level label: the tag writes on the registrable domain (`hub.example.com` → `example.com`), which only a
public-suffix list can name. Every write MUST be an expiry, so the levels the browser refuses — a public suffix, an IP
address's parents — never hold a cookie. Deleting the visitor's data held by GA4 is delegated to the platform
([GA4 deletion](spec-data-subject-rights.md#ga4-deletion-delegation)).

## Advertising platforms

Meta, TikTok and Microsoft UET destinations consume the same `{ ads, analytics }` decision under the rules in
[spec-advertising](spec-advertising.md).

## Cookieless counter (Vercel Analytics shape)

A sink that is cookieless and attaches no identifier from this system, hence exempt-eligible (`"exempt"` is still an
explicit opt-in, subject to the [exemption rules](#exemption-rules)). Delivery only pushes onto the provider's own
in-page queue; the provider script is loaded once elsewhere by the app. Properties [flatten](#property-flattening) with
null allowed.

## Conformance vectors

**V1 — flattening.** `{a:"x", b:2, c:true, d:null, e:undefined, f:{g:1}, h:[1]}` with null disallowed →
`{a:"x", b:2, c:true, f:"{\"g\":1}", h:"[1]"}`; with null allowed → same plus `d:null`.

**V2 — consent mapping.** `{ads:false, analytics:true}` →
`{ad_personalization:"denied", ad_storage:"denied", ad_user_data:"denied", analytics_storage:"granted"}`.

**V3 — bootstrap fallback.** Stored record valid under the current policy version → its decision drives the default
signal. Record under an old version, malformed, or absent → the baked default drives it. In every case the default
signal precedes tag load, and the tag loads even when all-denied. A stored `{ads:true, analytics:true}` with GPC present
drives `{ad_personalization:"denied", ad_storage:"denied", ad_user_data:"denied", analytics_storage:"granted"}`. The
[maximum-age vector](spec-consent.md#conformance-vectors) (V10) holds for the bootstrap too.

**V4 — GA4 name guard.** `"newsletter_signup"` sent; `"9lives"`, `"has-dash"`, and a 41-char name → warned and skipped,
nothing sent.

**V5 — cookie cleanup.** Cookies `_ga`, `_ga_ABC123`, `_gcl_au` present; withdrawal expires `_ga` and `_ga_ABC123`
(host-only and at every domain level, so on `hub.example.com` the `example.com` copies go too) and leaves `_gcl_au`
untouched.

**V6 — ad transmission** ([transmission rule](spec-advertising.md#transmission-and-limited-data-use)).
`{ads:false, analytics:true}` with LDU substitution off → no transmission (LDU on); with it on → transmits under LDU.
`{ads:false, analytics:false}` with it on → no transmission. `{ads:true, analytics:false}` → transmits, LDU off. LDU
follows the decision `send` receives, so a stored `ads` grant overridden by GPC transmits (with the substitution on)
under LDU; no decision → LDU on.

**V7 — the region's default.** Nothing stored and analytics requested. The region resolves to opt-out after load → one
update, `{ad_personalization:"denied", ad_storage:"denied", ad_user_data:"denied", analytics_storage:"granted"}`, before
a tag that loads late. The region is unresolved, or resolves to opt-in → no update.
