# Consent-Gated Event Tracking — Specification

The behavioural contract of `@codefast/tracking`, written language-neutrally: any implementation, on any client/server
pairing, that satisfies these documents conforms, and the TypeScript package is the reference implementation. Why the
package exists and why it is shaped this way is in [`DECISIONS.md`](../DECISIONS.md); how it is built is in
[`ARCHITECTURE.md`](../ARCHITECTURE.md).

The key words MUST, MUST NOT, SHOULD, SHOULD NOT, and MAY are to be interpreted as described in RFC 2119.

Where a rule rests on a statute, regulator guidance or a platform's terms, it is an engineering contract, not legal
advice: confirm the legal premise with counsel before relying on it.

## Documents

| Document                                                | Scope                                                                                     |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| [spec-event-model](spec-event-model.md)                 | Event catalog, property validation, the `TrackedEvent` envelope                           |
| [spec-consent](spec-consent.md)                         | Consent categories, regions and modes, the consent record, the effective-consent rule     |
| [spec-identity](spec-identity.md)                       | Anonymous-id lifecycle: client minting, cookie contract, server persistence, withdrawal   |
| [spec-tracker](spec-tracker.md)                         | The tracking pipeline: per-destination gate, envelope, fan-out, errors, erasure           |
| [spec-destinations](spec-destinations.md)               | Destination interface, the exempt lane, property flattening, the GA4 and cookieless sinks |
| [spec-advertising](spec-advertising.md)                 | Ad-platform destinations, Limited Data Use, and reconciliation with an external CMP       |
| [spec-server-lane](spec-server-lane.md)                 | Initial-consent resolution over shared HTML: server endpoint and client store             |
| [spec-consent-receipts](spec-consent-receipts.md)       | Server-side consent receipts as the record of proof                                       |
| [spec-data-subject-rights](spec-data-subject-rights.md) | What the system provides for each data-subject right, and GA4 deletion delegation         |
| [Conformance vectors](vectors/README.md)                | Machine-readable projections of every document's conformance vectors                      |

Every document that defines rules ends with a Conformance section of language-neutral vectors (input → expected output).
Each has a JSON projection in [`vectors/`](vectors/README.md), so a conformance suite can run them directly. Unbuilt
designs, such as [worldwide jurisdictional rules](../proposals/regions.md), live in `proposals/` with their JSON
projections in `proposals/vectors/`, and are not part of this contract.

## Layer rules

A conforming implementation is split into layers: a **core** (consent model, event catalog and validation, envelope,
cookie parsing), a **client** (tracker, consent storage, initial-consent store, anonymous-id cookies, GPC), a **server**
(region → initial-consent resolution, anonymous-id `Set-Cookie` builders, consent receipts), framework **adapters**,
**destinations**, and **UI bindings** over the same core rules.

- The core layer MUST be pure: no I/O, no clock or randomness beyond what callers inject, portable to any runtime.
- Server-lane modules MUST NOT be reachable from client bundles. Enforce it with whatever boundary the platform offers:
  build-time import protection, package layout, or separate binaries.
- Client and server share the same core rules. Normalization, validation and defaults are specified once and reused,
  never re-implemented per side.

## Terminology

- **Visitor** — the end user of the consuming application.
- **Controller** — the operator of the consuming application: it owns the privacy notice and answers data-subject
  requests.
- **Consent category** — a purpose the visitor grants or denies individually: `ads`, `analytics`.
- **Consent decision** — the per-category boolean map recording the visitor's choice.
- **Consent mode** — the regional legal regime: `opt-in` (explicit consent required first) or `opt-out` (tracking
  allowed by default, the visitor may refuse).
- **Effective consent** — what tags must obey right now; defined in [spec-consent](spec-consent.md#effective-consent).
- **GPC** — Global Privacy Control, a browser-level "do not sell or share" opt-out signal.
- **Anonymous id** — a random UUID identifying the browser, minted client-side only after tracking is allowed. It is a
  pseudonymous identifier, not an anonymous one ([spec-data-subject-rights](spec-data-subject-rights.md)).
- **Exempt destination** — a cookieless, identifier-free sink that keeps receiving identifier-stripped events while its
  own consent is not met.
- **CMP** — a consent management platform exposing the IAB TCF (`__tcfapi`) or GPP (`__gpp`) read API.

## License

Released under the [MIT License](../LICENSE).
