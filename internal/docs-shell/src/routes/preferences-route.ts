import { parseConsentCookieValue } from "@codefast/tracking/client/cookie-consent-storage";

import {
  APPEARANCE_MAX_AGE_DAYS,
  APPEARANCE_STORAGE,
  CONSENT_MAX_AGE_DAYS,
  CONSENT_STORAGE_OPTIONS,
} from "#privacy/preferences";

const DAY_MS = 86_400_000;

/**
 * Re-sets the appearance and consent cookies the request already carries, from this server response.
 *
 * @remarks
 * Safari deletes script-written cookies after seven days without interaction, but keeps cookies a same-origin response
 * set. The route echoes each cookie unchanged after validating it, never invents one and never gates anything on it.
 *
 * @since 0.0.1
 */
export function reissuePreferenceCookies(request: Request): Response {
  const url = new URL(request.url);
  const cookies = parseCookieHeader(request.headers.get("cookie") ?? "");
  const domain = cookieDomain(url.hostname);
  const secure = url.protocol === "https:" ? "; Secure" : "";
  const headers = new Headers({ "cache-control": "private, no-store" });

  if (APPEARANCE_STORAGE.type === "cookie") {
    const appearance = cookies.get(APPEARANCE_STORAGE.name);

    if (appearance === "light" || appearance === "dark") {
      headers.append(
        "set-cookie",
        `${APPEARANCE_STORAGE.name}=${appearance}; Path=/; Max-Age=${String(APPEARANCE_MAX_AGE_DAYS * 86_400)}; SameSite=Lax${secure}${domain}`,
      );
    }
  }

  const consentValue = cookies.get(CONSENT_STORAGE_OPTIONS.cookieName);
  const record = consentValue === undefined ? undefined : parseConsentCookieValue(consentValue);

  if (consentValue !== undefined && record !== undefined) {
    // Capped at the stated lifetime, so a record stamped in the future cannot outlive it.
    const remainingSeconds = Math.min(
      CONSENT_MAX_AGE_DAYS * 86_400,
      Math.floor(Math.max(0, record.timestamp + CONSENT_MAX_AGE_DAYS * DAY_MS - Date.now()) / 1000),
    );

    headers.append(
      "set-cookie",
      `${CONSENT_STORAGE_OPTIONS.cookieName}=${consentValue}; Path=/; Max-Age=${String(remainingSeconds)}; SameSite=Lax${secure}${domain}`,
    );
  }

  return new Response(null, { headers, status: 204 });
}

function cookieDomain(hostname: string): string {
  const shared = CONSENT_STORAGE_OPTIONS.domain;

  return shared !== undefined && (hostname === shared || hostname.endsWith(`.${shared}`)) ? `; Domain=${shared}` : "";
}

function parseCookieHeader(header: string): Map<string, string> {
  const cookies = new Map<string, string>();

  for (const part of header.split(";")) {
    const separator = part.indexOf("=");

    if (separator > 0) {
      cookies.set(part.slice(0, separator).trim(), part.slice(separator + 1).trim());
    }
  }

  return cookies;
}
