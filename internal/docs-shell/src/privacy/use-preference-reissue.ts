import { useEffect } from "react";

import {
  APPEARANCE_STORAGE,
  CONSENT_STORAGE_OPTIONS,
  PREFERENCE_REISSUE_SESSION_KEY,
  PREFERENCES_ROUTE,
} from "#privacy/preferences";

const PREFERENCE_COOKIES: ReadonlyArray<string> = [
  CONSENT_STORAGE_OPTIONS.cookieName,
  ...(APPEARANCE_STORAGE.type === "cookie" ? [APPEARANCE_STORAGE.name] : []),
];

/** The preference cookies as they are now, in one string to compare; empty when there are none. */
function readPreferenceCookies(): string {
  return document.cookie
    .split("; ")
    .filter((pair) => PREFERENCE_COOKIES.includes(pair.split("=")[0] ?? ""))
    .toSorted()
    .join("; ");
}

function hasAskedThisSession(): boolean {
  try {
    return sessionStorage.getItem(PREFERENCE_REISSUE_SESSION_KEY) !== null;
  } catch {
    return false;
  }
}

function rememberAsking(): void {
  try {
    sessionStorage.setItem(PREFERENCE_REISSUE_SESSION_KEY, "1");
  } catch {
    // Without sessionStorage every page of the session asks: it is one small request.
  }
}

/**
 * Asks this site's server to set the preference cookies again when the page is hidden or ends: once a session while
 * there are any, and whenever one has changed since the last answer.
 *
 * @remarks
 * A cookie set by a same-origin response escapes Safari's seven-day cap on script-written cookies, so the preferences
 * last as long as their stated lifetimes.
 *
 * The answer carries the preferences as they were when the request left, so one that lands after a newer choice puts
 * the older one back. A request therefore runs only while nobody can choose. A hidden page may be shown again, so its
 * request is dropped when the visitor comes back. A page that ends sends one that outlives it, which nothing can drop:
 * Chrome runs a `keepalive` request to its end even after `abort()`.
 *
 * @since 0.0.1
 */
export function usePreferenceReissue(): void {
  useEffect(() => {
    let reissued = hasAskedThisSession() ? readPreferenceCookies() : "";
    let request: AbortController | undefined;

    function ask(init: RequestInit): void {
      const cookies = readPreferenceCookies();

      if (cookies === "" || cookies === reissued) {
        return;
      }

      rememberAsking();
      fetch(PREFERENCES_ROUTE, { cache: "no-store", credentials: "same-origin", method: "POST", ...init }).then(
        () => {
          reissued = cookies;
        },
        () => {
          // Dropped, or offline: `reissued` stays as it was, so the next time the page is hidden asks again.
        },
      );
    }

    function handleVisibilityChange(): void {
      request?.abort();

      if (document.visibilityState === "hidden") {
        request = new AbortController();
        ask({ signal: request.signal });
      }
    }

    function handlePageHide(): void {
      ask({ keepalive: true });
      // The page does not live to hear the answer, and its own `visibilitychange` follows at once.
      reissued = readPreferenceCookies();
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    globalThis.addEventListener("pagehide", handlePageHide);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      globalThis.removeEventListener("pagehide", handlePageHide);
    };
  }, []);
}
