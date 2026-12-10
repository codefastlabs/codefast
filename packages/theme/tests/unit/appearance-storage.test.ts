import type { AppearanceCookieStorage, AppearanceStorage } from "#appearance-storage";
import {
  readStoredAppearance,
  resolveAppearanceStorage,
  serializeAppearanceCookie,
  writeStoredAppearance,
} from "#appearance-storage";
import { clearCookies, recordCookieWrites } from "#tests/unit/support/cookies";

const cookieStorage: AppearanceCookieStorage = {
  type: "cookie",
  name: "ui-appearance",
  domain: "codefastlabs.com",
  maxAgeDays: 400,
  legacyLocalStorageKey: "ui-appearance",
};

const https = (hostname: string): { hostname: string; protocol: string } => ({ hostname, protocol: "https:" });

describe("appearance storage", () => {
  beforeEach(() => {
    clearCookies();
    window.localStorage.clear();
  });

  describe("resolveAppearanceStorage", () => {
    test("falls back to the storageKey shorthand", () => {
      expect(resolveAppearanceStorage(undefined, "my-key")).toEqual({ type: "local-storage", key: "my-key" });
    });

    test("lets storage win over storageKey", () => {
      expect(resolveAppearanceStorage(cookieStorage, "my-key")).toBe(cookieStorage);
    });

    test.each<AppearanceStorage>([
      { type: "cookie", name: "bad name", maxAgeDays: 400 },
      { type: "cookie", name: "a;b", maxAgeDays: 400 },
      { type: "cookie", name: "ok", domain: "evil.com; Path=/x", maxAgeDays: 400 },
      { type: "cookie", name: "ok", domain: ".codefastlabs.com", maxAgeDays: 400 },
      { type: "cookie", name: "ok", maxAgeDays: 0 },
      { type: "cookie", name: "ok", maxAgeDays: Number.NaN },
    ])("rejects a malformed cookie descriptor %o", (storage) => {
      expect(() => resolveAppearanceStorage(storage, "key")).toThrow(TypeError);
    });
  });

  describe("serializeAppearanceCookie", () => {
    test("adds Domain when the host sits under the domain", () => {
      expect(serializeAppearanceCookie(cookieStorage, "dark", https("ui.codefastlabs.com"))).toBe(
        "ui-appearance=dark; Path=/; Max-Age=34560000; SameSite=Lax; Secure; Domain=codefastlabs.com",
      );
    });

    test("adds Domain on the apex itself", () => {
      expect(serializeAppearanceCookie(cookieStorage, "light", https("codefastlabs.com"))).toContain(
        "; Domain=codefastlabs.com",
      );
    });

    test.each(["theme-git-main.vercel.app", "localhost", "notcodefastlabs.com"])(
      "writes a host-only cookie on %s",
      (hostname) => {
        expect(serializeAppearanceCookie(cookieStorage, "dark", https(hostname))).not.toContain("Domain=");
      },
    );

    test("omits Secure over http", () => {
      expect(
        serializeAppearanceCookie(cookieStorage, "dark", { hostname: "localhost", protocol: "http:" }),
      ).not.toContain("Secure");
    });

    test("deletes the cookie for automatic with the same Domain and Path", () => {
      expect(serializeAppearanceCookie(cookieStorage, "automatic", https("ui.codefastlabs.com"))).toBe(
        "ui-appearance=; Path=/; Max-Age=0; SameSite=Lax; Secure; Domain=codefastlabs.com",
      );
    });

    test("never marks the cookie HttpOnly", () => {
      expect(serializeAppearanceCookie(cookieStorage, "dark", https("ui.codefastlabs.com"))).not.toMatch(/httponly/i);
    });
  });

  describe("readStoredAppearance", () => {
    test("reads the cookie before the legacy key", () => {
      document.cookie = "ui-appearance=dark; Path=/";
      window.localStorage.setItem("ui-appearance", "light");

      expect(readStoredAppearance(cookieStorage)).toBe("dark");
    });

    test("falls back to the legacy key when the cookie is absent", () => {
      window.localStorage.setItem("ui-appearance", "light");

      expect(readStoredAppearance(cookieStorage)).toBe("light");
    });

    test("lets a present cookie decide alone, never falling back to the legacy key", () => {
      window.localStorage.setItem("ui-appearance", "light");

      document.cookie = "ui-appearance=automatic; Path=/";
      expect(readStoredAppearance(cookieStorage)).toBe("automatic");

      document.cookie = "ui-appearance=bogus; Path=/";
      expect(readStoredAppearance(cookieStorage)).toBeNull();
    });

    test("does not mistake a cookie whose name ends with the configured one", () => {
      document.cookie = "x-ui-appearance=dark; Path=/";

      expect(readStoredAppearance(cookieStorage)).toBeNull();
    });

    test("returns null without a legacy key or valid entry", () => {
      expect(readStoredAppearance({ type: "cookie", name: "ui-appearance", maxAgeDays: 400 })).toBeNull();
    });
  });

  describe("writeStoredAppearance", () => {
    test("writes a host-only cookie off the configured domain and removes the legacy key", () => {
      const { writes, restore } = recordCookieWrites();

      window.localStorage.setItem("ui-appearance", "light");
      writeStoredAppearance(cookieStorage, "dark");
      restore();

      expect(writes).toEqual(["ui-appearance=dark; Path=/; Max-Age=34560000; SameSite=Lax"]);
      expect(document.cookie).toContain("ui-appearance=dark");
      expect(window.localStorage.getItem("ui-appearance")).toBeNull();
    });

    test("deletes the cookie on automatic and still removes the legacy key", () => {
      document.cookie = "ui-appearance=dark; Path=/";
      window.localStorage.setItem("ui-appearance", "dark");

      writeStoredAppearance(cookieStorage, "automatic");

      expect(document.cookie).not.toContain("ui-appearance=");
      expect(window.localStorage.getItem("ui-appearance")).toBeNull();
      expect(readStoredAppearance(cookieStorage)).toBeNull();
    });

    test("keeps the local-storage shorthand writing localStorage", () => {
      writeStoredAppearance({ type: "local-storage", key: "my-key" }, "automatic");

      expect(window.localStorage.getItem("my-key")).toBe("automatic");
    });
  });
});
