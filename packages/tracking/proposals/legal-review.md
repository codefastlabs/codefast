# Proposal — Counsel Review of the Specification's Legal Premises

**Status:** Proposed

The specification is an engineering contract. Several of its rules rest on legal or platform premises that a commercial
deployment should have confirmed by counsel or ad-ops before relying on them. This proposal lists the open questions.

## Advertising and consent frameworks

- Whether the system may reduce a granular multi-vendor TC String to `{ ads, analytics }` for its own gating while
  forwarding the full `tcString` and `addtlConsent` untouched to Google tags
  ([reading a CMP](../spec/spec-advertising.md#reading-a-cmp)).
- Whether a TCF `gdprApplies` that is `undefined` should fail closed (deny the governed categories) or defer to native
  consent.
- Which TCF purposes drive `ads` and `analytics`, and the current Google vendor id in the Global Vendor List — ad-ops
  policy the integrator supplies, to be re-checked against the live list.
- Whether Microsoft UET's `ad_user_data` and `ad_personalization` signals have any effect.

## Cookieless exemption

- Which jurisdictions recognise the audience-measurement exemption for a given sink, so the integrator's
  `isExemptionAllowed` gate can be set per region ([exemption rules](../spec/spec-destinations.md#exemption-rules)).
- The scope of the UK's statistical-purposes exception for analytics.

## Identifier and receipts

- Whether a standalone random UUID held only in the system's own cookie is personal data before it reaches a
  destination; the specification treats it as personal data either way
  ([the identifier is pseudonymous](../spec/spec-data-subject-rights.md#the-identifier-is-pseudonymous)).
- Whether a receipt with the [current fields](../spec/spec-consent-receipts.md#the-receipt) suffices as proof of consent
  in each target jurisdiction, or needs the [fuller evidence](consent-receipt-evidence.md).
