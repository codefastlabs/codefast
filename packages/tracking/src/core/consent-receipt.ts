import type { ConsentDecision } from "#core/consent";
import { isConsentDecision } from "#core/consent";

/**
 * Which consent event a receipt records. Receipts are append-only: an `update` or
 * `withdraw` is a new receipt referencing the prior one, never a mutation.
 *
 * @since 0.5.0-canary.6
 */
export type ConsentReceiptEventType = "give" | "update" | "withdraw";

/**
 * How the decision was expressed — the "how" dimension a demonstrable-consent record must
 * capture (GDPR Art. 7(1); EDPB 05/2020 §5.1).
 *
 * @since 0.5.0-canary.6
 */
export type ConsentReceiptMethod = "banner-accept" | "banner-reject" | "granular" | "gpc-signal" | "withdrawal";

/**
 * What kind of identifier links the receipt to a subject. A cookie-only visitor uses a
 * pseudonymous `cookie` id — the receipt is still valid proof.
 *
 * @since 0.5.0-canary.6
 */
export type ConsentReceiptSubjectIdType = "cookie" | "email-hash" | "userId";

/**
 * The caller-supplied fields of a consent receipt. Deliberately carries **no IP** — the
 * server derives a coarsened one from the connection so a full IP never transits the body.
 *
 * @since 0.5.0-canary.6
 */
export interface ConsentReceiptInput {
  decision: ConsentDecision;
  eventType: ConsentReceiptEventType;
  method: ConsentReceiptMethod;
  /** BCP-47 language of the notice the subject was shown. */
  noticeLanguage: string;
  /** Version the stored notice snapshot resolves to — EDPB para 108's "copy of the information presented". */
  noticeVersion: string;
  policyVersion: string;
  subjectId: string;
  subjectIdType: ConsentReceiptSubjectIdType;
  /** The prior receipt this update/withdrawal supersedes — the append-only chain link. */
  supersedesReceiptId?: string | undefined;
}

/**
 * A stored consent receipt: the caller input plus server-derived fields. This is the
 * legally-authoritative record of proof — the client `ConsentRecord` is only a runtime
 * cache.
 *
 * @remarks
 * The record is append-only; never mutate a stored receipt. `ipCoarse` is truncated at
 * write time and MUST NOT be a full IP.
 *
 * @since 0.5.0-canary.6
 */
export interface ConsentReceipt extends ConsentReceiptInput {
  /** Coarsened/pseudonymized IP, or absent — never a full address. */
  ipCoarse?: string | undefined;
  /** Optional tamper-evidence signature, present only when a signer was supplied. */
  integrityKey?: string | undefined;
  receiptId: string;
  schemaVersion: string;
  /** Milliseconds since the Unix epoch, from the server clock. */
  timestamp: number;
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

const RECEIPT_METHODS: ReadonlySet<ConsentReceiptMethod> = new Set([
  "banner-accept",
  "banner-reject",
  "granular",
  "gpc-signal",
  "withdrawal",
]);

const RECEIPT_SUBJECT_ID_TYPES: ReadonlySet<ConsentReceiptSubjectIdType> = new Set(["cookie", "email-hash", "userId"]);

const RECEIPT_EVENT_TYPES: ReadonlySet<ConsentReceiptEventType> = new Set(["give", "update", "withdraw"]);

/** Every key a client body may carry; anything else, server-derived fields included, is rejected. */
const RECEIPT_INPUT_KEYS: ReadonlySet<string> = new Set<keyof ConsentReceiptInput>([
  "decision",
  "eventType",
  "method",
  "noticeLanguage",
  "noticeVersion",
  "policyVersion",
  "subjectId",
  "subjectIdType",
  "supersedesReceiptId",
]);

/**
 * Guards a receipt input received from an untrusted client.
 *
 * @remarks
 * The body may carry only the input fields, each of its declared type. An unknown key, or a
 * server-derived one (`receiptId`, `timestamp`, `ip`, `ipCoarse`, `schemaVersion`,
 * `integrityKey`), fails the guard so a client can never forge what the server stamps.
 *
 * @since 0.5.0-canary.6
 */
export function isConsentReceiptInput(value: unknown): value is ConsentReceiptInput {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  if (Object.keys(value).some((key) => !RECEIPT_INPUT_KEYS.has(key))) {
    return false;
  }

  const input = value as Record<string, unknown>;

  return (
    isConsentDecision(input.decision) &&
    isString(input.eventType) &&
    RECEIPT_EVENT_TYPES.has(input.eventType as ConsentReceiptEventType) &&
    isString(input.method) &&
    RECEIPT_METHODS.has(input.method as ConsentReceiptMethod) &&
    isString(input.noticeLanguage) &&
    isString(input.noticeVersion) &&
    isString(input.policyVersion) &&
    isString(input.subjectId) &&
    isString(input.subjectIdType) &&
    RECEIPT_SUBJECT_ID_TYPES.has(input.subjectIdType as ConsentReceiptSubjectIdType) &&
    (input.supersedesReceiptId === undefined || isString(input.supersedesReceiptId))
  );
}
