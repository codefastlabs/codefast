import { encodeConsentCookieValue } from "@codefast/tracking/client/cookie-consent-storage";

import { reissuePreferenceCookies } from "#routes/preferences-route";

const DAY_MS = 86_400_000;

function request(url: string, cookie: string): Request {
  return new Request(url, { headers: { cookie }, method: "POST" });
}

function setCookies(response: Response): Array<string> {
  return response.headers.getSetCookie();
}

describe("reissuePreferenceCookies", () => {
  it("answers 204 and is never cached", () => {
    const response = reissuePreferenceCookies(request("https://ui.codefastlabs.com/api/preferences", ""));

    expect(response.status).toBe(204);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(setCookies(response)).toEqual([]);
  });

  it("re-sets a valid appearance for the shared domain over https", () => {
    const response = reissuePreferenceCookies(
      request("https://ui.codefastlabs.com/api/preferences", "codefast-appearance=dark"),
    );

    expect(setCookies(response)).toEqual([
      "codefast-appearance=dark; Path=/; Max-Age=34560000; SameSite=Lax; Secure; Domain=codefastlabs.com",
    ]);
  });

  it("keeps the cookie host-only on a host outside the shared domain", () => {
    const response = reissuePreferenceCookies(
      request("https://codefast-ui-abc.vercel.app/api/preferences", "codefast-appearance=light"),
    );

    expect(setCookies(response)).toEqual(["codefast-appearance=light; Path=/; Max-Age=34560000; SameSite=Lax; Secure"]);
  });

  it("never invents or repairs a value it does not recognize", () => {
    const response = reissuePreferenceCookies(
      request("http://localhost:3011/api/preferences", "codefast-appearance=automatic; codefast-consent=junk"),
    );

    expect(setCookies(response)).toEqual([]);
  });

  it("re-sets the consent record with what is left of its 180 days", () => {
    vi.useFakeTimers({ now: 200 * DAY_MS });
    const value = encodeConsentCookieValue({
      decision: { ads: false, analytics: true },
      policyVersion: "1",
      timestamp: 200 * DAY_MS - 30 * DAY_MS,
    });

    const response = reissuePreferenceCookies(
      request("https://codefastlabs.com/api/preferences", `codefast-consent=${value}`),
    );

    expect(setCookies(response)).toEqual([
      `codefast-consent=${value}; Path=/; Max-Age=${String(150 * 86_400)}; SameSite=Lax; Secure; Domain=codefastlabs.com`,
    ]);
    vi.useRealTimers();
  });
});
