# Proposal — Fuller Consent-Receipt Evidence and Retention

**Status:** Proposed

[Consent receipts](../spec/spec-consent-receipts.md) record who consented, when, to which categories, how, and under
which policy and notice version. This proposal adds the fields and rules that would let a receipt stand on its own as
proof — a resolvable copy of the notice shown, versioned purposes, session context — and a retention lifecycle.

## Additional receipt fields

| Field               | Contents                                                                               |
| ------------------- | -------------------------------------------------------------------------------------- |
| `purposes`          | `{ id, version }[]` — each purpose resolved to its version as of the receipt timestamp |
| `noticeSnapshotRef` | A reference that resolves to the exact notice text presented for `noticeVersion`       |
| `sourceUrl`         | The page the consent was given on, query string stripped                               |
| `userAgent`         | Browser and OS family only, unless the full string is justified as evidence            |
| `jurisdiction`      | ISO 3166 code of the visitor's jurisdiction; drives retention                          |
| `retentionUntil`    | When the receipt becomes eligible for deletion                                         |

## Retention

- Retain a receipt while the processing it covers is active.
- After processing ends, delete it once it is not needed for a legal obligation or to establish, exercise or defend a
  legal claim.
- The retention period is configurable per jurisdiction — never indefinite and never hard-coded.
- A receipt under an active claim hold is retained past `retentionUntil`.

## Recording changes

- The recording response adds `retentionUntil` (and `integrityKey` when signed) to the acknowledgement.
- An authenticated read by `receiptId` serves the controller's data-subject-request handler.
- The client keeps the `receiptId` (and `integrityKey`) so its state can be verified against the stored original.

## Conformance vectors

The JSON projection is [`consent-receipt-evidence.json`](vectors/consent-receipt-evidence.json). The ids continue the
[contract's vectors](../spec/spec-consent-receipts.md#conformance-vectors).

- **V7 — retention expiry.** A receipt past `retentionUntil` with no active processing or claim hold is purged; one
  under a claim hold is retained.
- **V8 — notice snapshot integrity.** For `noticeVersion:"banner-v3"`, `noticeSnapshotRef` resolves to the exact text
  presented; a dangling reference is a conformance failure.
- **V9 — versioned purposes.** A grant records `purposes` with each purpose resolved to its version as of the receipt
  `timestamp`.

## Open questions

- The retention period per target jurisdiction.
- Quebec Law 25's record-keeping obligation for consent.
