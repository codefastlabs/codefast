import { useAppearance } from "@codefast/theme";
import { useEffect, useRef } from "react";

import {
  APPEARANCE_STORAGE,
  CONSENT_STORAGE_OPTIONS,
  PREFERENCE_REISSUE_SESSION_KEY,
  PREFERENCES_ROUTE,
} from "#preferences";
import { useSite } from "#site-context";

const PREFERENCE_COOKIES: ReadonlyArray<string> = [
  CONSENT_STORAGE_OPTIONS.cookieName,
  ...(APPEARANCE_STORAGE.type === "cookie" ? [APPEARANCE_STORAGE.name] : []),
];

function hasPreferenceCookie(): boolean {
  return document.cookie.split(";").some((pair) => PREFERENCE_COOKIES.includes(pair.split("=")[0]?.trim() ?? ""));
}

function reissue(): void {
  void fetch(PREFERENCES_ROUTE, { cache: "no-store", credentials: "same-origin", method: "POST" }).catch(() => {
    // Best effort: the script-written cookie still holds the preference until Safari's cap.
  });
}

/**
 * Asks this site's server to re-set the preference cookies: once a session while there are any, and after each change.
 *
 * @remarks
 * A cookie set by a same-origin response escapes Safari's seven-day cap on script-written cookies, so the preferences
 * last as long as their stated lifetimes.
 *
 * @since 0.0.1
 */
export function usePreferenceReissue(): void {
  const { consent } = useSite();
  const { appearance } = useAppearance();

  useEffect(() => {
    // A first visit has nothing to re-set; the first decision or appearance change re-issues on its own.
    if (!hasPreferenceCookie()) {
      return;
    }

    try {
      if (sessionStorage.getItem(PREFERENCE_REISSUE_SESSION_KEY) !== null) {
        return;
      }

      sessionStorage.setItem(PREFERENCE_REISSUE_SESSION_KEY, "1");
    } catch {
      // Without sessionStorage, re-issue on every load: it is one small request.
    }

    reissue();
  }, []);

  useEffect(() => {
    // The re-issue response sets the consent cookie again, which the storage reports as a change: re-issue only when the
    // record itself changed, or the two would answer each other forever.
    let last = JSON.stringify(consent.storage.load() ?? null);

    return consent.storage.subscribe(() => {
      const next = JSON.stringify(consent.storage.load() ?? null);

      if (next !== last) {
        last = next;
        reissue();
      }
    });
  }, [consent]);

  // The appearance at mount is what was already stored; only a later change is the visitor's.
  const mountedAppearance = useRef(appearance);

  useEffect(() => {
    if (appearance !== mountedAppearance.current) {
      mountedAppearance.current = appearance;
      reissue();
    }
  }, [appearance]);
}
