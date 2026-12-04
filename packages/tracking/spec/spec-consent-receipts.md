# spec-consent-receipts — Server-Side Consent Receipts

A consent receipt is the server's append-only record that a visitor gave, changed or withdrew consent. It, not the
client's consent record, is what the controller relies on to demonstrate consent
([why](../DECISIONS.md#a-server-receipt-not-the-client-record-is-the-proof-of-consent)).

## Authoritative source

The client [consent record](spec-consent.md#the-consent-record-and-storage) is authoritative **only for runtime gating**
on the current device. The server receipt is the authoritative record of proof: on any divergence the receipt governs
for compliance and audit, and the client governs only what to do right now on this device. A missing, cleared or
tampered client record triggers a re-prompt ([reading the stored decision](spec-consent.md#reading-the-stored-decision))
and never invalidates a stored receipt.

## The receipt

The caller supplies the **receipt input**:

| Field                 | Contents                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| `subjectId`           | What links the receipt to a subject — a pseudonymous cookie id for an anonymous visitor          |
| `subjectIdType`       | `cookie`, `userId` or `email-hash`                                                               |
| `decision`            | The [decision](spec-consent.md#categories-and-decisions), recorded per category, never collapsed |
| `policyVersion`       | The [policy version](spec-consent.md#consent-configuration) the decision was made under          |
| `noticeVersion`       | The version of the notice text the visitor was shown                                             |
| `noticeLanguage`      | The BCP-47 language of that notice                                                               |
| `method`              | `banner-accept`, `banner-reject`, `granular`, `gpc-signal` or `withdrawal`                       |
| `eventType`           | `give`, `update` or `withdraw`                                                                   |
| `supersedesReceiptId` | Optional: the prior receipt an `update` or `withdraw` follows                                    |

The server adds the derived fields to make the stored **receipt**:

| Field           | Contents                                                                                     |
| --------------- | -------------------------------------------------------------------------------------------- |
| `receiptId`     | A fresh random UUID                                                                          |
| `timestamp`     | Milliseconds since the Unix epoch, from the server clock                                     |
| `schemaVersion` | The receipt structure version, so a reader can migrate stored receipts                       |
| `ipCoarse`      | Optional: the connection IP, coarsened ([minimization](#minimization))                       |
| `integrityKey`  | Optional: a signature over the rest of the receipt, present only when a signer is configured |

- **Input contract**: a client-supplied input carries only the receipt-input fields above. The server alone derives
  `receiptId`, `timestamp`, `ipCoarse`, `schemaVersion` and `integrityKey`, so an input carrying a value for any of
  them, or an `ip` field, MUST be rejected.
- **Input guard**: an input is valid only if it meets the input contract, `decision` passes the decision shape guard,
  `eventType`, `method` and `subjectIdType` are members of their sets, and the remaining required fields are strings.
- Receipts are **append-only**: an update or withdrawal is a new receipt referencing the prior one, and a stored receipt
  is never mutated. Appending a `receiptId` that already exists is a no-op, so a client retry cannot overwrite.

## Recording a receipt

The recording endpoint is server-only and per-visitor:

1. Answer with `cache-control: no-store` — the exchange carries personal data, so no cache, shared or private, may store
   it.
2. Reject an input that fails the input guard.
3. Read the IP from the connection, never from the body, and coarsen it.
4. Build the receipt, sign it when a signer is configured, and append it to the receipt store.
5. Answer with `{ receiptId, timestamp }` only — never the stored receipt, so `subjectId` and `ipCoarse` are not echoed.

The receipt store exposes `append(receipt)` and `get(receiptId)`. A durable store delegates both to a backend whose
write is idempotent by id and never overwrites. The backend, the signing key and the retention period are the
deployment's.

## Minimization

- A receipt MUST NOT collect more personal data than necessary to evidence the link between the subject and the consent.
- A full IP address MUST NOT be persisted. IPv4 keeps the first two octets (`a.b.0.0`); IPv6 keeps the first two hextets
  (`a:b::`). A missing, malformed or compressed-leading address stores no IP.
- `subjectId` and receipt data MUST NOT appear in a URL query string.
- Withdrawals are recorded in the same structure as grants.

## Conformance vectors

**V1 — grant, both categories.** Input
`{ decision:{ads:true,analytics:true}, policyVersion:"2026-05", noticeVersion:"banner-v3", noticeLanguage:"en", eventType:"give", method:"banner-accept" }`
→ the stored receipt carries the input plus server-set `receiptId`/`timestamp`, `integrityKey` when a signer is
configured, and a coarsened `ipCoarse`; the response carries `cache-control: no-store`.

**V2 — granular.** `decision:{ads:false,analytics:true}`, `method:"granular"` → the exact per-category split is
recorded, never collapsed to one boolean.

**V3 — GPC.** `method:"gpc-signal"`, `decision.ads:false`, analytics unaffected — the
[GPC rule](spec-consent.md#effective-consent).

**V4 — withdrawal.** A new receipt `eventType:"withdraw"` referencing the prior `receiptId`; the original grant receipt
remains intact.

**V5 — full IP rejected.** An input carrying an `ip` field is rejected; the server persists only its own coarsened
`ipCoarse`.

**V6 — anonymous visitor.** `subjectId` = pseudonymous cookie id, `subjectIdType:"cookie"`; the receipt is still valid.
