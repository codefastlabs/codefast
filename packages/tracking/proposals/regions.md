# Proposal — Data-Driven Jurisdictional Consent Rules

**Status:** Proposed

The specification resolves a visitor to one of four regions (`eu`, `vn`, `us`, `other`;
[regions and modes](../spec/spec-consent.md#regions-and-modes)). That enum cannot express rules that differ by US state,
by EU member state, by data category or by age, and its `other` bucket defaults to opt-out where many jurisdictions
require opt-in. This proposal replaces the enum with a lookup table of rule records.

## The region-rule record

A region resolves to a **rule record**, not an enum member. A record carries at least:

| Field                      | Type                                                                       | Drives                                                  |
| -------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------- |
| `id`                       | string (`"us-ca"`, `"eu-fr"`, `"eu"` baseline)                             | identity / override precedence                          |
| `matches.countries`        | ISO 3166-1 alpha-2[]                                                       | geo match                                               |
| `matches.subdivisions`     | ISO 3166-2[] (optional)                                                    | state/province match                                    |
| `consentMode`              | `opt-in` \| `opt-out` \| `mixed`                                           | banner default (block-until-consent vs load-then-honor) |
| `analyticsBasis`           | `consent` \| `opt-out` \| `legitimate-interest`                            | whether first-party analytics needs consent             |
| `advertisingBasis`         | `consent` \| `opt-out`                                                     | whether ad/tracking flows need consent                  |
| `requiredOptOutSignals`    | `"GPC"[]`                                                                  | which signals are read                                  |
| `optOutSignalBinding`      | `mandatory` \| `best-practice` \| `none`                                   | whether a present signal legally binds                  |
| `requiresStateGranularity` | boolean                                                                    | whether ISO 3166-2 resolution is required               |
| `sensitiveDataRules`       | `{ model, categories[], healthDataSpecialRegime?, geofenceRadiusMeters? }` | category gating                                         |
| `minorsRule`               | `{ ageThreshold, mechanism }`                                              | age gating                                              |
| `cookieLifetimeCapMonths`  | number (optional)                                                          | identifier max-age ceiling                              |
| `dataLocalization`         | `none` \| `transfer-assessment` \| `localization-required`                 | cross-border delivery constraints                       |
| `withdrawalMustBeEasy`     | boolean                                                                    | withdrawal UX obligation                                |
| `privateRightOfAction`     | boolean                                                                    | litigation-risk flag                                    |
| `uncertain`                | boolean                                                                    | needs counsel review before relying                     |
| `notes`                    | string                                                                     | free text                                               |

`consentMode: "mixed"` is an opt-out baseline with opt-in for enumerated categories. The table's content — which
jurisdiction gets which values — is legal data, kept outside the code and reviewed by counsel before it ships.

## Geo resolution

1. **Inputs.** Resolve the visitor to `{ country, subdivision? }` from the edge geo signal. Subdivision is required when
   the matched country has `requiresStateGranularity: true`.
2. **Most specific wins.** An exact `country + subdivision` record (`US-CA`, `CA-QC`), else the `country` record, else a
   regional baseline (the EU/EEA baseline for an EEA country without its own record).
3. **State-granularity countries** (the US, and Canada for Quebec). A missing or unrecognized subdivision fails closed
   to the strictest record in that country.
4. **Global fail-closed default.** A missing, unrecognized or low-confidence country resolves to the strictest baseline,
   EU-style opt-in, and honors any GPC present. This replaces the enum's `other` opt-out for unknown visitors.
5. **GPC is orthogonal to geo.** In a record with `optOutSignalBinding: mandatory`, a present GPC is applied before
   render, independent of banner state, under the existing [GPC rule](../spec/spec-consent.md#effective-consent).

## Relationship to the current model

- `resolveConsentMode` and `resolveDefaultConsent` become a record's `consentMode` and `*Basis` fields; the region enum
  becomes the `id`/`matches` of the lookup table.
- `STRICTEST_INITIAL_CONSENT` stays the fail-closed value of step 4 and the baked default for shared HTML.
- The GPC rule generalizes to `requiredOptOutSignals` + `optOutSignalBinding`.
- Google Consent Mode v2 `default` commands take a `region` array of ISO 3166-2 codes, most specific wins, with a
  region-less command as the catch-all; emitting one per record lets the tag bootstrap mirror this table.
  `wait_for_update` gives an asynchronous consent source time to answer before tags fire.
- The cookieless exemption's per-jurisdiction gate (`isExemptionAllowed`) reads the matched record.

## Conformance vectors

The JSON projection is [`regions.json`](vectors/regions.json).

- **V1 — US state granularity.** `US` with no subdivision → the strictest US record. `US-VA` → opt-out, GPC not binding.
  `US-CA` with GPC → `ads` denied, `analytics` unaffected.
- **V2 — GPC mandate divergence.** The same GPC-present visitor: `US-CO` → binding opt-out; `US-UT` → best-practice
  only.
- **V3 — health carve-out.** `US-WA`, a health-tagged event → opt-in regardless of the opt-out baseline; a
  geofence-derived location event inside the record's radius is prohibited.
- **V4 — fail-closed unknown.** Geo missing, unrecognized or low-confidence → EU-style opt-in, GPC honored.
- **V5 — EU national override.** `FR` → EU baseline plus `cookieLifetimeCapMonths`; `DE` → its minors threshold; an EEA
  country with no record → the EU baseline.
- **V6 — rest-of-world opt-in.** `KR`, `CN`, `VN`, `IN` → opt-in; `VN` and `CN` also carry a `dataLocalization`
  constraint.

## Open questions

- The record values for each jurisdiction, in particular which US states make GPC binding, EU member-state minors' ages,
  and the scope of national analytics exceptions — legal data to be confirmed by counsel and re-verified on a schedule.
- What counts as a low-confidence geo signal, and who decides it.
