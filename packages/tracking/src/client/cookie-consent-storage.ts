import type { ConsentRecord, ConsentStorage } from "#core/consent";
import { isConsentRecord } from "#core/consent";
import { readCookieValue } from "#core/cookie";

const COOKIE_NAME_PATTERN = /^[A-Za-z0-9_-]+$/;
const DOMAIN_PATTERN = /^[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*$/;
const MILLISECONDS_PER_DAY = 86_400_000;

/**
 * Options for `createCookieConsentStorage`.
 *
 * @since 0.12.0
 */
export interface CookieConsentStorageOptions {
  /** Letters, digits, `_` and `-` only, so the name never needs encoding. */
  cookieName: string;
  /**
   * Registrable domain the cookie is shared across (e.g. `codefastlabs.com`). Applied only on that host or its
   * subdomains; anywhere else (preview hosts, `localhost`) the cookie stays host-only.
   */
  domain?: string | undefined;
  /** `localStorage` key of a record written before the cookie existed — read when the cookie is absent, removed on write. */
  legacyLocalStorageKey?: string | undefined;
  /** Cookie lifetime, counted from the record's `timestamp` rather than from the write. */
  maxAgeDays: number;
}

/**
 * Encodes a consent record as a cookie value — the record's plain JSON, URL-encoded, since a cookie value cannot carry
 * quotes, commas, semicolons or whitespace.
 *
 * @since 0.12.0
 */
export function encodeConsentCookieValue(record: ConsentRecord): string {
  return encodeURIComponent(JSON.stringify(record));
}

/**
 * Decodes a consent cookie value — `undefined` for anything that is not a URL-encoded, well-formed `ConsentRecord`.
 * Never throws, so a server route can run it on an untrusted request cookie.
 *
 * @since 0.12.0
 */
export function parseConsentCookieValue(value: string): ConsentRecord | undefined {
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(value));

    return isConsentRecord(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Cookie-backed consent storage, for a record shared by every subdomain of one site. Same contract as
 * `createLocalStorageConsentStorage`: cached parse per raw value, in-memory degradation when the cookie cannot be
 * written, and the memory copy dropped once a write sticks.
 *
 * @remarks
 * `BroadcastChannel` and the `storage` event stop at the origin, so `subscribe` hears other subdomains through Cookie
 * Store `change` events where supported and a re-read whenever the page becomes visible.
 *
 * @throws `TypeError` when `cookieName` or `domain` holds a character outside the allowed set, or `maxAgeDays` is not
 *   a positive number.
 *
 * @since 0.12.0
 */
export function createCookieConsentStorage(options: CookieConsentStorageOptions): ConsentStorage {
  const { cookieName, domain, legacyLocalStorageKey, maxAgeDays } = options;

  if (!COOKIE_NAME_PATTERN.test(cookieName)) {
    throw new TypeError(`Invalid consent cookie name: ${JSON.stringify(cookieName)}`);
  }

  if (domain !== undefined && !DOMAIN_PATTERN.test(domain)) {
    throw new TypeError(`Invalid consent cookie domain: ${JSON.stringify(domain)}`);
  }

  if (!Number.isFinite(maxAgeDays) || maxAgeDays <= 0) {
    throw new TypeError(`Invalid consent cookie maxAgeDays: ${String(maxAgeDays)}`);
  }

  const listeners = new Set<() => void>();
  let memoryRecord: ConsentRecord | undefined;
  // Keyed by the raw strings so any write path (another subdomain, dev tools) is caught by a string compare.
  let cookieCache: { raw: string | undefined; record: ConsentRecord | undefined } | undefined;
  let legacyCache: { raw: string | null; record: ConsentRecord | undefined } | undefined;

  function notify(): void {
    for (const listener of listeners) {
      listener();
    }
  }

  function readRawCookie(): string | undefined {
    return readCookieValue(document.cookie, cookieName);
  }

  function writeCookie(value: string, maxAgeSeconds: number): void {
    const { hostname, protocol } = globalThis.location;
    const isSharedHost = domain !== undefined && (hostname === domain || hostname.endsWith(`.${domain}`));
    const domainAttribute = isSharedHost ? `; Domain=${domain}` : "";
    const secureAttribute = protocol === "https:" ? "; Secure" : "";

    document.cookie = `${cookieName}=${value}; Path=/; Max-Age=${String(maxAgeSeconds)}; SameSite=Lax${domainAttribute}${secureAttribute}`;
  }

  function readLegacyRecord(): ConsentRecord | undefined {
    if (legacyLocalStorageKey === undefined) {
      return undefined;
    }

    const raw = globalThis.window.localStorage.getItem(legacyLocalStorageKey);

    if (legacyCache?.raw !== raw || legacyCache === undefined) {
      let record: ConsentRecord | undefined;

      if (raw) {
        try {
          const parsed: unknown = JSON.parse(raw);

          record = isConsentRecord(parsed) ? parsed : undefined;
        } catch {
          record = undefined;
        }
      }

      legacyCache = { raw, record };
    }

    return legacyCache.record;
  }

  function removeLegacyRecord(): void {
    if (legacyLocalStorageKey === undefined) {
      return;
    }

    try {
      globalThis.window.localStorage.removeItem(legacyLocalStorageKey);
    } catch {
      /* storage blocked (private mode / quota) */
    }
  }

  return {
    clear(): void {
      if (typeof document === "undefined") {
        return;
      }

      memoryRecord = undefined;

      try {
        writeCookie("", 0);
      } catch {
        /* cookies blocked (sandboxed document) */
      }

      removeLegacyRecord();
      notify();
    },
    load(): ConsentRecord | undefined {
      if (typeof document === "undefined") {
        return undefined;
      }

      try {
        const raw = readRawCookie();

        if (cookieCache?.raw !== raw || cookieCache === undefined) {
          cookieCache = { raw, record: raw === undefined ? undefined : parseConsentCookieValue(raw) };
        }

        return cookieCache.record ?? readLegacyRecord() ?? memoryRecord;
      } catch {
        // Cookies or storage blocked — never seed a cache off an error path.
        return memoryRecord;
      }
    },
    save(record: ConsentRecord): void {
      if (typeof document === "undefined") {
        return;
      }

      const value = encodeConsentCookieValue(record);
      const remainingMs = record.timestamp + maxAgeDays * MILLISECONDS_PER_DAY - Date.now();
      const maxAgeSeconds = Math.floor(Math.max(0, remainingMs) / 1000);
      let isPersisted: boolean;

      try {
        writeCookie(value, maxAgeSeconds);
        // A blocked cookie write is silently dropped, so only a read-back proves it stuck. A record already past its
        // lifetime is deleted on write and is not kept in memory either.
        isPersisted = maxAgeSeconds === 0 || readRawCookie() === value;
      } catch {
        isPersisted = false;
      }

      // The cookie is authoritative once written — a lingering memory copy would shadow an external clear.
      memoryRecord = isPersisted ? undefined : record;
      // Removed even when the cookie write failed, or the older legacy record would shadow the memory copy.
      removeLegacyRecord();
      notify();
    },
    subscribe(listener: () => void): () => void {
      if (typeof document === "undefined") {
        return () => {};
      }

      let lastSeenRaw = safeReadRawCookie();

      function notifyListener(): void {
        lastSeenRaw = safeReadRawCookie();
        listener();
      }

      function handleCookieChange(event: CookieChangeEvent): void {
        const changedNames = [...event.changed, ...event.deleted].map((cookie) => cookie.name);

        // A response that sets the same value again (a server re-issue) fires `change` too; only a new value is news.
        if (changedNames.includes(cookieName) && safeReadRawCookie() !== lastSeenRaw) {
          notifyListener();
        }
      }

      function handleVisibilityChange(): void {
        if (document.visibilityState === "visible" && safeReadRawCookie() !== lastSeenRaw) {
          notifyListener();
        }
      }

      const cookieStore = "cookieStore" in globalThis ? globalThis.cookieStore : undefined;

      listeners.add(notifyListener);
      cookieStore?.addEventListener("change", handleCookieChange);
      document.addEventListener("visibilitychange", handleVisibilityChange);

      return () => {
        listeners.delete(notifyListener);
        cookieStore?.removeEventListener("change", handleCookieChange);
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      };
    },
  };

  function safeReadRawCookie(): string | undefined {
    try {
      return readRawCookie();
    } catch {
      return undefined;
    }
  }
}
