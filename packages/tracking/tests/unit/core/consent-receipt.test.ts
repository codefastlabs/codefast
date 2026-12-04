import { describe, expect, it } from "vitest";

import type { ConsentReceiptInput } from "#core/consent-receipt";
import { isConsentReceiptInput } from "#core/consent-receipt";

const validInput: ConsentReceiptInput = {
  decision: { ads: false, analytics: true },
  eventType: "give",
  method: "banner-accept",
  noticeLanguage: "en",
  noticeVersion: "banner-v3",
  policyVersion: "2026-05",
  subjectId: "6f1c2a4e-9b0d-4c3e-8f5a-1d2e3c4b5a69",
  subjectIdType: "cookie",
};

describe("isConsentReceiptInput", () => {
  it("accepts a well-formed input", () => {
    expect(isConsentReceiptInput(validInput)).toBe(true);
  });

  it("rejects a body carrying a full IP — the server owns IP derivation", () => {
    expect(isConsentReceiptInput({ ...validInput, ip: "203.0.113.7" })).toBe(false);
    expect(isConsentReceiptInput({ ...validInput, ipCoarse: "203.0.0.0" })).toBe(false);
  });

  it("accepts a string supersedesReceiptId", () => {
    expect(isConsentReceiptInput({ ...validInput, eventType: "update", supersedesReceiptId: "prior-receipt" })).toBe(
      true,
    );
  });

  it.each([42, null, { id: "prior-receipt" }])(
    "rejects the non-string supersedesReceiptId %s",
    (supersedesReceiptId) => {
      expect(isConsentReceiptInput({ ...validInput, supersedesReceiptId })).toBe(false);
    },
  );

  it.each([
    ["integrityKey", "FORGED"],
    ["receiptId", "6f1c2a4e-9b0d-4c3e-8f5a-1d2e3c4b5a69"],
    ["timestamp", 0],
    ["schemaVersion", "9.9.9"],
  ])("rejects a client-supplied server-derived %s", (key, forged) => {
    expect(isConsentReceiptInput({ ...validInput, [key]: forged })).toBe(false);
  });

  it.each(["extra", "sourceUrl", "__proto__"])("rejects the unknown key %s", (key) => {
    expect(isConsentReceiptInput(JSON.parse(JSON.stringify({ ...validInput, [key]: "x" })))).toBe(false);
  });

  it("rejects a malformed decision", () => {
    expect(isConsentReceiptInput({ ...validInput, decision: { ads: true } })).toBe(false);
  });

  it("rejects an unknown event type", () => {
    expect(isConsentReceiptInput({ ...validInput, eventType: "revoke" })).toBe(false);
  });

  it("rejects a method outside the enum, even though it is a string", () => {
    expect(isConsentReceiptInput({ ...validInput, method: "foo" })).toBe(false);
  });

  it("rejects a subjectIdType outside the enum, even though it is a string", () => {
    expect(isConsentReceiptInput({ ...validInput, subjectIdType: "bar" })).toBe(false);
  });

  it.each([undefined, null, "give", ["give"]])("rejects the non-object value %s", (value) => {
    expect(isConsentReceiptInput(value)).toBe(false);
  });
});
