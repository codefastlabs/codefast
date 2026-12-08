# spec-consent — Categories, Regions, Records, Effective Consent

## Categories and decisions

Consent is **per category**, mirroring Google Consent Mode v2's split:

- `analytics` — gates measurement (maps to `analytics_storage`).
- `ads` — gates advertising storage and data sharing (maps to `ad_storage`, `ad_user_data`, `ad_personalization`).

A **consent decision** is a map with exactly these keys, each an explicit boolean:

```json
{ "ads": false, "analytics": true }
```

- `createConsentDecision(granted)` — a decision granting exactly the given categories and denying every other one.
- **Shape guard**: a value read from untrusted storage is a valid decision only if it is a plain object (not an array,
  not null) and every category is an explicit boolean. A single granted/denied flag, a string, or a missing category
  MUST be rejected.
- **Normalization**: re-derive a clean decision from a tamperable record — extra keys dropped, every category an
  explicit boolean. Client and server MUST share this one normalization rule.

## Regions and modes

Region values: `eu`, `vn`, `us`, `other`.

**Region resolution from an ISO 3166-1 alpha-2 country code** (case-insensitive):

| Input                                                                                    | Region  |
| ---------------------------------------------------------------------------------------- | ------- |
| AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE (EU-27) | `eu`    |
| GB IS LI NO (UK GDPR + EEA/EFTA, GDPR-equivalent)                                        | `eu`    |
| VN                                                                                       | `vn`    |
| US                                                                                       | `us`    |
| any other non-empty code                                                                 | `other` |

A **missing** country code is not resolved here: the server lane fails it closed to the strictest default
([server resolution](spec-server-lane.md#server-resolution)), never to `other`'s opt-out.

**Mode resolution**:

| Region        | Mode      |
| ------------- | --------- |
| `eu`, `vn`    | `opt-in`  |
| `us`, `other` | `opt-out` |

## Default consent

`resolveDefaultConsent(mode, requestedCategories, hasGpcSignal)` is the decision before the visitor decides:

1. `opt-in` mode → all categories denied.
2. `opt-out` mode → grant exactly `requestedCategories` (the purposes the app's prompt asks about), deny the rest.
3. GPC present → `ads` denied, by the [GPC rule](#effective-consent).

## Consent configuration

One configuration object, defined once and passed to every surface (UI, tracker gate, tag bootstrap), so cross-surface
constants hold by construction:

- `storageKey` — the persistence key holding the visitor's consent record.
- `maxDecisionAgeDays` — optional; a stored decision older than this many days, counted from its `timestamp`, reads as
  none ([why](../DECISIONS.md#the-consent-record-can-be-a-cookie-shared-across-subdomains)).
- `policyVersion` — an opaque string; bumping it re-prompts every visitor (a stored decision under any other version is
  ignored).
- `requestedCategories` — the categories the app's prompt asks about; grant-all and opt-out defaults grant exactly
  these.

## The consent record and storage

The persisted record:

```json
{ "decision": { "ads": false, "analytics": true }, "policyVersion": "2026-07", "timestamp": 1752796800000 }
```

- Persisted as **plain JSON with exactly this shape**, so a pre-hydration bootstrap script can read the decision
  synchronously before any tag fires ([page-load bootstrap](spec-destinations.md#page-load-bootstrap)).
- **Cookie encoding**: a cookie backend stores the same JSON, URL-encoded (`encodeURIComponent`), as one cookie value
  ([why](../DECISIONS.md#the-consent-record-can-be-a-cookie-shared-across-subdomains)). Decoding MUST never throw: a
  value that fails URL-decoding, JSON parsing or the record guard reads as no record. The cookie is `Path=/`,
  `SameSite=Lax`, `Secure` on HTTPS and never `HttpOnly`; its `Max-Age` counts from the record's `timestamp`, rounded
  down to whole seconds and never negative. It carries `Domain=<domain>` only when the page's host is that domain or a
  subdomain of it, and is host-only elsewhere; clearing deletes it with the same attributes. A legacy plain-JSON record
  under a `localStorage` key is read only while no valid cookie exists, and saving or clearing removes it.
- **Record guard**: valid only if `decision` passes the [shape guard](#categories-and-decisions), `policyVersion` is a
  string, and `timestamp` is a number.

**Storage contract** (the implementation supplies the backend):

- `load() → record | none`, `save(record)`, `clear()`, and `subscribe(listener) → unsubscribe`.
- `subscribe` MUST notify on any change to the stored record, **including writes from other tabs/processes** where the
  platform allows it. A cookie backend shared across subdomains, which origin-bound events cannot reach, listens for
  Cookie Store `change` events where they exist and re-reads the cookie when the page becomes visible, notifying only
  when the raw value changed.
- Degradation: corrupt state, a blocked store (private mode, quota), or a missing platform store MUST degrade to an
  in-memory record for the session — the visitor's decision still applies instead of re-prompting in a loop. A malformed
  persisted value reads as "no record", never as a decision.
- After a successful persistent write, any in-memory fallback copy MUST be dropped — the persistent store is
  authoritative, and a lingering memory copy would shadow an external clear (e.g. the visitor wiping site data).

## Reading the stored decision

`readStoredDecision(storage, policyVersion, maxDecisionAgeDays?) → decision | none`:

1. `load()` the record; none → none.
2. `record.policyVersion` differs from the current `policyVersion` → none (a superseded policy re-prompts).
3. `record.decision` fails the shape guard → none (garbage re-prompts, never silently denies or grants).
4. `maxDecisionAgeDays` is given and `now − record.timestamp` exceeds it → none, for a grant and a refusal alike, so the
   visitor is asked again ([why](../DECISIONS.md#the-consent-record-can-be-a-cookie-shared-across-subdomains)).
5. Otherwise return the **normalized** decision.

Every surface reads the stored decision with the configuration's `maxDecisionAgeDays`.

## Effective consent

The consent a tracker and every tag MUST honor right now:

```
decision         = readStoredDecision(storage, policyVersion)
                   ?? resolveDefaultConsent(mode, requestedCategories, hasGpcSignal)
effectiveConsent = hasGpcSignal ? decision with ads = false : decision
```

- **GPC rule.** GPC is a "do not sell or share" opt-out: it forces `ads` denied and MUST NOT withdraw first-party
  `analytics`. It applies **last**, over the stored decision as well as the default, so a signal turned on after the
  visitor granted `ads` revokes it. It never rewrites the stored record — turning the signal off restores the stored
  grant. The signal MUST be re-read at each evaluation, because it can change mid-session.
- Every surface — the [tracker gate](spec-tracker.md#the-track-algorithm), the UI, and the
  [tag bootstrap](spec-destinations.md#page-load-bootstrap) — MUST derive from this one rule; a bootstrap that reads
  storage directly MUST apply the GPC step too.
- **Prompt rule**: a consent prompt is needed iff `mode == "opt-in"` and no stored decision exists. Opt-out regions
  never block on a prompt.
- Saving a decision writes `{ decision, policyVersion (current), timestamp (now) }` and notifies subscribers; deny-all
  saves all-false, grant-all saves exactly `requestedCategories` granted.

## Initial consent

The server lane resolves a per-visitor value handed to the client so it never re-guesses the mode:

```json
{ "defaultConsent": { "ads": false, "analytics": false }, "mode": "opt-in", "region": "other" }
```

- **Strictest initial consent** — the constant `{ defaultConsent: all denied, mode: "opt-in", region: "other" }`: the
  one default safe to show any visitor anywhere. Shared/CDN-cached HTML MUST bake this and nothing region-specific.
- **Guard** for values read from untrusted storage (a session cache, a cookie): `mode` and `region` must be valid enum
  members, `defaultConsent` must pass the decision shape guard, and the pairing must satisfy
  `mode == resolveConsentMode(region)` — with exactly one exception, the strictest constant's own pairing (`opt-in` +
  `other`), which is stricter than the region's usual mode, never looser.

## Withdrawal side effects

When a decision is saved with `analytics == false` (deny or withdraw), the implementation MUST clear first-party
tracking state: the [anonymous id](spec-identity.md#withdrawal) and any destination identifier cookies (e.g. Google's
`_ga*`, see [GA4 withdrawal](spec-destinations.md#withdrawal)). Grant paths are a no-op.

## Conformance vectors

**V1 — region table.** `"de"` → `eu`; `"GB"` → `eu`; `"vn"` → `vn`; `"US"` → `us`; `"BR"` → `other`; `"JP"` → `other`.

**V2 — mode table.** `eu` → `opt-in`; `vn` → `opt-in`; `us` → `opt-out`; `other` → `opt-out`.

**V3 — defaults.** (`opt-in`, requested `["ads","analytics"]`, gpc any) → `{ads:false, analytics:false}`. (`opt-out`,
requested `["analytics"]`, gpc false) → `{ads:false, analytics:true}`. (`opt-out`, requested `["ads","analytics"]`, gpc
true) → `{ads:false, analytics:true}`.

**V4 — decision guard.** `{"ads":true,"analytics":false}` valid; `{"ads":true}` invalid;
`{"ads":"yes","analytics":true}` invalid; `"granted"` invalid; `["ads"]` invalid; `null` invalid.

**V5 — normalization.** `{"ads":true,"analytics":true,"extra":"x"}` → `{"ads":true,"analytics":true}` (extra key
dropped).

**V6 — policy supersession.** Stored record with `policyVersion:"v1"`, current version `"v2"` → `readStoredDecision`
returns none; effective consent falls back to the regional default; prompt needed under opt-in.

**V7 — effective consent precedence.** Opt-out region, requested `["analytics"]`, stored decision
`{ads:false, analytics:false}` → effective `{ads:false, analytics:false}` (stored wins over the granting default).

**V8 — initial-consent guard.** `{defaultConsent:{ads:false,analytics:false}, mode:"opt-in", region:"other"}` valid
(strictest exception). `{…, mode:"opt-out", region:"other"}` valid (usual pairing). `{…, mode:"opt-out", region:"eu"}`
invalid (looser than the region's mode). `{…, mode:"opt-in", region:"us"}` invalid (only the strictest constant's
pairing may deviate).

**V9 — GPC over a stored grant.** Any mode, stored decision `{ads:true, analytics:true}`, GPC present → effective
`{ads:false, analytics:true}`; GPC absent → `{ads:true, analytics:true}`. Stored `{ads:true, analytics:false}`, GPC
present → `{ads:false, analytics:false}`.

**V10 — maximum decision age.** `maxDecisionAgeDays: 180`, stored decision `{ads:false, analytics:false}` (or
`{ads:false, analytics:true}`) with `timestamp` exactly 180 days ago → returned; one millisecond older → none, prompt
needed under opt-in. No `maxDecisionAgeDays` → a record of any age is returned. The
[tag bootstrap](spec-destinations.md#page-load-bootstrap) given the same configuration issues the stored decision as its
default signal in the first case and the baked default in the second, and the baked default for a record whose
`timestamp` is not a number.

**V11 — cookie encoding.** The record `{"decision":{"ads":false,"analytics":true},"policyVersion":"v1","timestamp":0}`
encodes to its JSON passed through `encodeURIComponent` and decodes back to an equal record. `%E0%A4%A` (bad
percent-encoding), `%7Bnot%20json`, and a record whose `decision` lacks `analytics` each decode to none.
