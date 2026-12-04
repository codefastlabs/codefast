# spec-data-subject-rights — Rights over the Pseudonymous Id

The system stores almost nothing — the anonymous-id cookie and the consent record — and forwards events to destinations
that hold the data. Its data-subject-rights surface is therefore deliberately small
([why](../DECISIONS.md#keep-the-data-subject-rights-surface-minimal)).

## The identifier is pseudonymous

The anonymous id is a pseudonymous device identifier: personal data under GDPR and a unique identifier under the
CCPA/CPRA. Controller-facing documentation, such as a privacy notice, MUST NOT describe it as anonymous. (The
`anonymousId` field name is an API contract and stays.)

## What the system provides

| Right                      | Provided by the system                                                                                                                               | Left to                     |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| Access / know              | The id without minting ([`current()`](spec-identity.md#client-side-id-manager)), and destination ids such as GA4's `client_id`                       | Controller, at destinations |
| Erasure / delete           | [`clear()` + server expiry](spec-identity.md#withdrawal), the tracker's [erasure](spec-tracker.md#erasure), [GA4 deletion](#ga4-deletion-delegation) | Controller, at destinations |
| Opt-out of sale/share      | The consent gate and the [GPC rule](spec-consent.md#effective-consent)                                                                               | Controller configures       |
| Withdraw consent           | [Withdrawal side effects](spec-consent.md#withdrawal-side-effects)                                                                                   | —                           |
| Rectification, portability | Nothing: a random UUID has nothing to correct, and the portable data lives at the destination                                                        | Controller, at destinations |

The system MUST NOT build a request portal or a subject-data store.

## GA4 deletion delegation

GA4 deletes one visitor's data through the Analytics Admin API `properties.submitUserDeletion`, keyed by the GA4
`client_id` (read from the `_ga` cookie). The request is a `POST` to
`https://analyticsadmin.googleapis.com/v1alpha/properties/{propertyId}:submitUserDeletion` with body
`{ "clientId": "<client_id>" }`, authorized by a bearer token for the `analytics.edit` scope that the caller supplies.
The deletion does not reach reports already aggregated or BigQuery exports.

## Conformance vectors

**DSR-V1 — withdrawal clears id.** An `analytics = false` decision → cookie `Max-Age` 0 + cache dropped + one
server-expiry request; no further events send.

**DSR-V2 — erasure reaches every destination.** `erase(id)` invokes each registered destination's `onErasure(id)`
exactly once and swallows failures.

**DSR-V3 — GA4 deletion request.** Given a `client_id` and GA4 `propertyId`, the built request is
`POST .../v1alpha/properties/{propertyId}:submitUserDeletion` with body `{ "clientId": "<client_id>" }`, built without
network access.

**DSR-V4 — ad-platform erasure.** The Meta destination's `onErasure` halts sending, invokes the integrator's
`clearCookies` hook when one is supplied, and makes no deletion API call
([ad destinations](spec-advertising.md#ad-destinations)).

**DSR-V5 — id exposure without minting.** `current()` returns the current id, or none, without minting one when the gate
is closed.

**DSR-V6 — GPC → opt-out of share.** A GPC signal present → `ads = false`; an ad destination transmits only under the
[Limited Data Use substitution](spec-advertising.md#transmission-and-limited-data-use) (enabled and `analytics`
granted), with LDU on, and otherwise receives nothing; the analytics gate is independent.
