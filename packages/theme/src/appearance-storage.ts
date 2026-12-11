import type { Appearance, ColorScheme } from "#appearance";
import { isAppearance } from "#appearance";

// ── Types ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Where the appearance preference is persisted, shared by `AppearanceProvider` and `AppearanceScript`.
 *
 * It is data, not a function, because the pre-paint script serializes it into inline source. A cookie holds only an
 * explicit `light` or `dark` choice, is deleted when the user picks `automatic`, and `domain` shares it across
 * subdomains whenever the page's host sits under that domain.
 *
 * @since 0.13.0
 */
export type AppearanceStorage =
  | { readonly type: "local-storage"; readonly key: string }
  | {
      readonly type: "cookie";
      readonly name: string;
      readonly domain?: string | undefined;
      readonly maxAgeDays: number;
      readonly legacyLocalStorageKey?: string | undefined;
    };

/**
 * The cookie variant of {@link AppearanceStorage}.
 * @internal
 *
 * @since 0.13.0
 */
export type AppearanceCookieStorage = Extract<AppearanceStorage, { readonly type: "cookie" }>;

/**
 * The parts of `location` that decide a cookie's `Domain` and `Secure` attributes.
 * @internal
 *
 * @since 0.13.0
 */
export type AppearanceCookieLocation = {
  readonly hostname: string;
  readonly protocol: string;
};

// ── Helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const COOKIE_NAME = /^[A-Za-z0-9_-]+$/;
const COOKIE_DOMAIN = /^[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*$/;
const SECONDS_PER_DAY = 86_400;

function isColorScheme(value: unknown): value is ColorScheme {
  return value === "light" || value === "dark";
}

/**
 * Picks the effective storage — `storage` wins over the `storageKey` shorthand — and rejects a cookie descriptor whose
 * fields would break the cookie string or the inline script.
 *
 * @throws TypeError when the cookie name, domain or lifetime is malformed.
 * @internal
 *
 * @since 0.13.0
 */
export function resolveAppearanceStorage(
  storage: AppearanceStorage | undefined,
  storageKey: string,
): AppearanceStorage {
  if (storage === undefined) {
    return { type: "local-storage", key: storageKey };
  }

  if (storage.type === "local-storage") {
    return storage;
  }

  if (!COOKIE_NAME.test(storage.name)) {
    throw new TypeError(`Invalid appearance cookie name "${storage.name}": use letters, digits, "_" or "-".`);
  }

  if (storage.domain !== undefined && !COOKIE_DOMAIN.test(storage.domain)) {
    throw new TypeError(`Invalid appearance cookie domain "${storage.domain}": use a bare host such as "example.com".`);
  }

  if (!Number.isFinite(storage.maxAgeDays) || storage.maxAgeDays <= 0) {
    throw new TypeError(`Invalid appearance cookie maxAgeDays ${String(storage.maxAgeDays)}: use a positive number.`);
  }

  return storage;
}

/**
 * Regular-expression source that captures the cookie's value from `document.cookie`, shared with the inline script.
 * @internal
 *
 * @since 0.13.0
 */
export function appearanceCookiePattern(name: string): string {
  return `(?:^|;\\s*)${name}=([^;]*)`;
}

/**
 * Builds the `document.cookie` assignment that stores `value`, or deletes the cookie for `automatic`.
 *
 * `Domain` is added only when the host sits under it, so preview hosts and `localhost` fall back to a host-only cookie.
 * @internal
 *
 * @since 0.13.0
 */
export function serializeAppearanceCookie(
  storage: AppearanceCookieStorage,
  value: Appearance,
  location: AppearanceCookieLocation,
): string {
  const maxAgeSeconds = isColorScheme(value) ? Math.round(storage.maxAgeDays * SECONDS_PER_DAY) : 0;
  const cookieValue = isColorScheme(value) ? value : "";
  const parts = [`${storage.name}=${cookieValue}`, "Path=/", `Max-Age=${String(maxAgeSeconds)}`, "SameSite=Lax"];

  if (location.protocol === "https:") {
    parts.push("Secure");
  }

  if (storage.domain !== undefined) {
    const domain = storage.domain.toLowerCase();
    const hostname = location.hostname.toLowerCase();

    if (hostname === domain || hostname.endsWith(`.${domain}`)) {
      parts.push(`Domain=${domain}`);
    }
  }

  return parts.join("; ");
}

function readLocalStorage(key: string): string | null {
  try {
    return globalThis.window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * The appearance cookie's raw value, or `null` when it is absent, on the server or with cookies blocked.
 * @internal
 *
 * @since 0.13.0
 */
export function readAppearanceCookie(name: string): string | null {
  if (typeof globalThis.document === "undefined") {
    return null;
  }

  try {
    return new RegExp(appearanceCookiePattern(name)).exec(globalThis.document.cookie)?.[1] ?? null;
  } catch {
    return null;
  }
}

/**
 * Reads the persisted preference: a cookie first, then its legacy `localStorage` key; `null` on the server, with
 * storage blocked, or when nothing valid is stored. A cookie that is present decides alone, so the legacy key is read only
 * when there is none.
 * @internal
 *
 * @since 0.13.0
 */
export function readStoredAppearance(storage: AppearanceStorage): Appearance | null {
  if (typeof globalThis.window === "undefined") {
    return null;
  }

  if (storage.type === "local-storage") {
    const stored = readLocalStorage(storage.key);

    return isAppearance(stored) ? stored : null;
  }

  const cookie = readAppearanceCookie(storage.name);

  if (cookie !== null) {
    return isAppearance(cookie) ? cookie : null;
  }

  if (storage.legacyLocalStorageKey === undefined) {
    return null;
  }

  const legacy = readLocalStorage(storage.legacyLocalStorageKey);

  return isAppearance(legacy) ? legacy : null;
}

/**
 * Persists the preference; a cookie write also drops the legacy `localStorage` key so it can never resurface a stale
 * value. Blocked storage is swallowed, since the optimistic UI already shows the change.
 * @internal
 *
 * @since 0.13.0
 */
export function writeStoredAppearance(storage: AppearanceStorage, value: Appearance): void {
  if (typeof globalThis.window === "undefined") {
    return;
  }

  if (storage.type === "local-storage") {
    try {
      globalThis.window.localStorage.setItem(storage.key, value);
    } catch {
      /* storage blocked (private mode / quota) */
    }

    return;
  }

  try {
    globalThis.document.cookie = serializeAppearanceCookie(storage, value, globalThis.location);
  } catch {
    /* cookies blocked (sandboxed document) — keep the legacy entry as the only copy */
    return;
  }

  if (storage.legacyLocalStorageKey !== undefined) {
    try {
      globalThis.window.localStorage.removeItem(storage.legacyLocalStorageKey);
    } catch {
      /* storage blocked */
    }
  }
}
