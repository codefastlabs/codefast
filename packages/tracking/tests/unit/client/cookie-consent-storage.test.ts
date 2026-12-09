import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createCookieConsentStorage,
  encodeConsentCookieValue,
  parseConsentCookieValue,
} from "#client/cookie-consent-storage";
import type { ConsentRecord } from "#core/consent";

const COOKIE_NAME = "test-consent";
const LEGACY_KEY = "test-consent-legacy";
const DAY_MS = 86_400_000;

function createRecord(timestamp: number = Date.now()): ConsentRecord {
  return { decision: { ads: false, analytics: true }, policyVersion: "2026-01", timestamp };
}

function createStorage(overrides: { domain?: string; legacyLocalStorageKey?: string } = {}) {
  return createCookieConsentStorage({ cookieName: COOKIE_NAME, maxAgeDays: 180, ...overrides });
}

function stubLocation(href: string): void {
  const { hostname, protocol } = new URL(href);

  vi.stubGlobal("location", { hostname, protocol });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.cookie = `${COOKIE_NAME}=; Path=/; Max-Age=0`;
  window.localStorage.clear();
});

describe("encodeConsentCookieValue / parseConsentCookieValue", () => {
  it("round-trips a record as URL-encoded JSON of the same shape", () => {
    const record = createRecord(1000);
    const value = encodeConsentCookieValue(record);

    expect(value).toBe(encodeURIComponent(JSON.stringify(record)));
    expect(value).not.toMatch(/[\s",;\\]/);
    expect(parseConsentCookieValue(value)).toEqual(record);
  });

  it.each([
    ["malformed percent-encoding", "%E0%A4%A"],
    ["invalid JSON", encodeURIComponent("{not json")],
    [
      "a decision missing a category",
      encodeURIComponent(JSON.stringify({ ...createRecord(1), decision: { ads: false } })),
    ],
    ["a non-numeric timestamp", encodeURIComponent(JSON.stringify({ ...createRecord(1), timestamp: "1" }))],
    ["an empty value", ""],
  ])("reads %s as no record without throwing", (_label, value) => {
    expect(parseConsentCookieValue(value)).toBeUndefined();
  });
});

describe("createCookieConsentStorage", () => {
  it("round-trips a consent record through the cookie", () => {
    const storage = createStorage();
    const record = createRecord();

    storage.save(record);
    expect(document.cookie).toContain(`${COOKIE_NAME}=${encodeConsentCookieValue(record)}`);
    expect(storage.load()).toEqual(record);

    storage.clear();
    expect(document.cookie).not.toContain(`${COOKIE_NAME}=`);
    expect(storage.load()).toBeUndefined();
  });

  it("treats a corrupt cookie as no decision yet", () => {
    const storage = createStorage();

    document.cookie = `${COOKIE_NAME}=${encodeURIComponent("{not json")}; Path=/`;
    expect(storage.load()).toBeUndefined();
  });

  it("reuses the parsed record until the raw cookie value changes", () => {
    const storage = createStorage();

    storage.save(createRecord(1000));
    const first = storage.load();

    expect(storage.load()).toBe(first);

    document.cookie = `${COOKIE_NAME}=${encodeConsentCookieValue(createRecord(Date.now()))}; Path=/`;
    expect(storage.load()).not.toBe(first);
  });

  it("counts Max-Age from the record's timestamp, not from the write", () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.UTC(2026, 6, 1));
    const setCookie = vi.spyOn(Document.prototype, "cookie", "set");

    createStorage().save(createRecord(Date.now() - 10 * DAY_MS - 500));

    expect(setCookie).toHaveBeenCalledWith(expect.stringContaining(`; Max-Age=${String(170 * 86_400 - 1)};`));
  });

  it("deletes the cookie and keeps nothing for a record already past its lifetime", () => {
    const storage = createStorage();

    storage.save(createRecord(Date.now() - 181 * DAY_MS));

    expect(document.cookie).not.toContain(`${COOKIE_NAME}=`);
    expect(storage.load()).toBeUndefined();
  });

  it("writes a host-only, non-Secure cookie on a plain-HTTP host outside the shared domain", () => {
    // Freeze the clock: a millisecond tick between the record and the write would shorten Max-Age by a second.
    vi.useFakeTimers();
    vi.setSystemTime(Date.UTC(2026, 6, 1));
    stubLocation("http://localhost:3000/");
    const setCookie = vi.spyOn(Document.prototype, "cookie", "set").mockImplementation(() => {});
    const record = createRecord();

    createStorage({ domain: "codefastlabs.com" }).save(record);

    expect(setCookie).toHaveBeenCalledWith(
      `${COOKIE_NAME}=${encodeConsentCookieValue(record)}; Path=/; Max-Age=${String(180 * 86_400)}; SameSite=Lax`,
    );
  });

  it.each(["https://codefastlabs.com/", "https://ui.codefastlabs.com/docs"])(
    "shares the cookie across the domain on %s, Secure on HTTPS",
    (href) => {
      stubLocation(href);
      const setCookie = vi.spyOn(Document.prototype, "cookie", "set").mockImplementation(() => {});
      const storage = createStorage({ domain: "codefastlabs.com" });

      storage.save(createRecord());
      storage.clear();

      expect(setCookie).toHaveBeenNthCalledWith(
        1,
        expect.stringMatching(/; SameSite=Lax; Domain=codefastlabs\.com; Secure$/),
      );
      expect(setCookie).toHaveBeenNthCalledWith(
        2,
        `${COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax; Domain=codefastlabs.com; Secure`,
      );
    },
  );

  it.each(["https://codefast-ui.vercel.app/", "https://notcodefastlabs.com/"])("stays host-only on %s", (href) => {
    stubLocation(href);
    const setCookie = vi.spyOn(Document.prototype, "cookie", "set").mockImplementation(() => {});

    createStorage({ domain: "codefastlabs.com" }).save(createRecord());

    expect(setCookie).toHaveBeenCalledWith(expect.not.stringContaining("Domain="));
  });

  it("falls back to an in-memory record when the cookie write does not stick, and drops it once one does", () => {
    const storage = createStorage();
    const record = createRecord();
    const setCookie = vi.spyOn(Document.prototype, "cookie", "set").mockImplementation(() => {});

    storage.save(record);
    expect(storage.load()).toEqual(record);

    setCookie.mockRestore();
    storage.save(record);
    // An external clear (the visitor wiping site data) must not be shadowed by a memory copy.
    document.cookie = `${COOKIE_NAME}=; Path=/; Max-Age=0`;
    expect(storage.load()).toBeUndefined();
  });

  it("falls back to an in-memory record when reading cookies throws", () => {
    const storage = createStorage();
    const record = createRecord();

    vi.spyOn(Document.prototype, "cookie", "get").mockImplementation(() => {
      throw new DOMException("sandboxed", "SecurityError");
    });

    storage.save(record);
    expect(storage.load()).toEqual(record);
  });

  describe("legacy localStorage record", () => {
    it("reads the legacy record while no cookie exists, and prefers the cookie once one does", () => {
      const legacy = createRecord(1000);
      const storage = createStorage({ legacyLocalStorageKey: LEGACY_KEY });

      window.localStorage.setItem(LEGACY_KEY, JSON.stringify(legacy));
      expect(storage.load()).toEqual(legacy);

      const cookieRecord = { ...createRecord(), decision: { ads: false, analytics: false } };

      document.cookie = `${COOKIE_NAME}=${encodeConsentCookieValue(cookieRecord)}; Path=/`;
      expect(storage.load()).toEqual(cookieRecord);
    });

    it("ignores a corrupt legacy record", () => {
      const storage = createStorage({ legacyLocalStorageKey: LEGACY_KEY });

      window.localStorage.setItem(LEGACY_KEY, "{not json");
      expect(storage.load()).toBeUndefined();
    });

    it("removes the legacy record on save and on clear", () => {
      const storage = createStorage({ legacyLocalStorageKey: LEGACY_KEY });

      window.localStorage.setItem(LEGACY_KEY, JSON.stringify(createRecord(1000)));
      storage.save(createRecord());
      expect(window.localStorage.getItem(LEGACY_KEY)).toBeNull();

      window.localStorage.setItem(LEGACY_KEY, JSON.stringify(createRecord(1000)));
      storage.clear();
      expect(window.localStorage.getItem(LEGACY_KEY)).toBeNull();
      expect(storage.load()).toBeUndefined();
    });
  });

  describe("subscribe", () => {
    it("notifies subscribers on save and clear, and stops after unsubscribe", () => {
      const storage = createStorage();
      const listener = vi.fn();
      const unsubscribe = storage.subscribe(listener);

      storage.save(createRecord());
      expect(listener).toHaveBeenCalledTimes(1);

      storage.clear();
      expect(listener).toHaveBeenCalledTimes(2);

      unsubscribe();
      storage.save(createRecord());
      expect(listener).toHaveBeenCalledTimes(2);
    });

    it("notifies on a Cookie Store change that gives the consent cookie a new value", () => {
      const cookieStore = new EventTarget();

      vi.stubGlobal("cookieStore", cookieStore);
      const listener = vi.fn();
      const unsubscribe = createStorage().subscribe(listener);

      function dispatchChange(changed: ReadonlyArray<string>, deleted: ReadonlyArray<string>): void {
        const event = Object.assign(new Event("change"), {
          changed: changed.map((name) => ({ name })),
          deleted: deleted.map((name) => ({ name })),
        });

        cookieStore.dispatchEvent(event);
      }

      // Another subdomain writes the shared cookie.
      document.cookie = `${COOKIE_NAME}=${encodeConsentCookieValue(createRecord(1000))}; Path=/`;
      dispatchChange([COOKIE_NAME], []);
      expect(listener).toHaveBeenCalledTimes(1);

      // A server re-issue sets the same value again: `change` fires, the record did not change.
      dispatchChange([COOKIE_NAME], []);
      expect(listener).toHaveBeenCalledTimes(1);

      document.cookie = `${COOKIE_NAME}=; Path=/; Max-Age=0`;
      dispatchChange([], [COOKIE_NAME]);
      dispatchChange(["unrelated"], []);
      expect(listener).toHaveBeenCalledTimes(2);

      unsubscribe();
      document.cookie = `${COOKIE_NAME}=${encodeConsentCookieValue(createRecord(2000))}; Path=/`;
      dispatchChange([COOKIE_NAME], []);
      expect(listener).toHaveBeenCalledTimes(2);
    });

    it("re-reads the cookie when the page becomes visible and notifies only on a changed value", () => {
      vi.spyOn(Document.prototype, "visibilityState", "get").mockReturnValue("visible");
      const storage = createStorage();
      const listener = vi.fn();
      const unsubscribe = storage.subscribe(listener);

      document.dispatchEvent(new Event("visibilitychange"));
      expect(listener).not.toHaveBeenCalled();

      // Another subdomain writes the shared cookie while this tab is hidden.
      document.cookie = `${COOKIE_NAME}=${encodeConsentCookieValue(createRecord())}; Path=/`;
      document.dispatchEvent(new Event("visibilitychange"));
      expect(listener).toHaveBeenCalledTimes(1);

      document.dispatchEvent(new Event("visibilitychange"));
      expect(listener).toHaveBeenCalledTimes(1);

      // A same-tab save refreshes the seen value, so the next visibility change stays quiet.
      storage.save(createRecord(1000));
      document.dispatchEvent(new Event("visibilitychange"));
      expect(listener).toHaveBeenCalledTimes(2);

      unsubscribe();
      document.cookie = `${COOKIE_NAME}=; Path=/; Max-Age=0`;
      document.dispatchEvent(new Event("visibilitychange"));
      expect(listener).toHaveBeenCalledTimes(2);
    });
  });

  it.each([
    ["a cookie name with a separator", { cookieName: "consent;x", maxAgeDays: 180 }],
    ["a cookie name with a space", { cookieName: "consent x", maxAgeDays: 180 }],
    ["a domain with an attribute separator", { cookieName: "consent", domain: "a.com; Path=/x", maxAgeDays: 180 }],
    ["a domain with an empty label", { cookieName: "consent", domain: "a..com", maxAgeDays: 180 }],
    ["a domain with a leading dot", { cookieName: "consent", domain: ".a.com", maxAgeDays: 180 }],
    ["a zero maximum age", { cookieName: "consent", maxAgeDays: 0 }],
    ["a non-finite maximum age", { cookieName: "consent", maxAgeDays: Number.NaN }],
  ])("rejects %s", (_label, options) => {
    expect(() => createCookieConsentStorage(options)).toThrow(TypeError);
  });

  describe("without a document (SSR)", () => {
    it("never throws, treating every call as a no-op with no decision", () => {
      vi.stubGlobal("document", undefined);

      const storage = createStorage({ legacyLocalStorageKey: LEGACY_KEY });

      expect(() => {
        storage.save(createRecord());
      }).not.toThrow();
      expect(storage.load()).toBeUndefined();
      expect(() => {
        storage.clear();
      }).not.toThrow();
      expect(() => {
        storage.subscribe(() => {})();
      }).not.toThrow();
    });
  });
});
