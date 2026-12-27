import type { Appearance } from "@codefast/theme";
import { AppearanceProvider, useAppearance } from "@codefast/theme";
import { createCookieConsentStorage } from "@codefast/tracking/client/cookie-consent-storage";
import { act, cleanup, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";

import { APPEARANCE_STORAGE, CONSENT_STORAGE_OPTIONS, PREFERENCES_ROUTE } from "#privacy/preferences";
import { usePreferenceReissue } from "#privacy/use-preference-reissue";
import { reissuePreferenceCookies } from "#routes/preferences-route";
import { consentRecord } from "#tests/unit/support/site";

const APPEARANCE_COOKIE = "codefast-appearance";
const ROUND_TRIP_MS = 600;

const cookieStore = new EventTarget();
const fetchMock = vi.fn(serve);

/**
 * The browser and the site's server, one round trip apart: a request carries the cookies of the moment it leaves, and
 * the answer's are stored, and reported by the Cookie Store, when it arrives, unless the request was dropped first. As
 * in Chrome, a `keepalive` request runs on even then.
 */
function serve(input: string, { keepalive = false, signal }: RequestInit): Promise<Response> {
  const { cookie } = document;
  const response = reissuePreferenceCookies(
    new Request(new URL(input, location.href), { headers: { cookie }, method: "POST" }),
  );

  return new Promise((resolve, reject) => {
    const answer = setTimeout(() => {
      for (const setCookie of response.headers.getSetCookie()) {
        document.cookie = setCookie;
        cookieStore.dispatchEvent(
          Object.assign(new Event("change"), { changed: [{ name: setCookie.split("=")[0] }], deleted: [] }),
        );
      }

      resolve(response);
    }, ROUND_TRIP_MS);

    signal?.addEventListener("abort", () => {
      if (!keepalive) {
        clearTimeout(answer);
      }

      reject(new DOMException("The request was dropped.", "AbortError"));
    });
  });
}

interface Page {
  readonly chooseAppearance: (appearance: Appearance) => Promise<void>;
  readonly chooseConsent: (analytics: boolean) => void;
  /** Every appearance the page has shown, the first one included. */
  readonly shownAppearances: ReadonlyArray<Appearance>;
  /** Every consent the page has shown after the first. */
  readonly shownConsents: ReadonlyArray<boolean | undefined>;
}

/** Opens a page of a site, with both preferences in their real cookies. */
function openPage(): Page {
  const storage = createCookieConsentStorage(CONSENT_STORAGE_OPTIONS);
  const shownAppearances: Array<Appearance> = [];
  const shownConsents: Array<boolean | undefined> = [];

  storage.subscribe(() => shownConsents.push(storage.load()?.decision.analytics));

  const { result } = renderHook(
    () => {
      const state = useAppearance();

      usePreferenceReissue();

      if (shownAppearances.at(-1) !== state.appearance) {
        shownAppearances.push(state.appearance);
      }

      return state;
    },
    {
      wrapper: ({ children }: { readonly children: ReactNode }) => (
        <AppearanceProvider storage={APPEARANCE_STORAGE}>{children}</AppearanceProvider>
      ),
    },
  );

  return {
    chooseAppearance: async (appearance) => {
      await act(() => result.current.setAppearance(appearance));
    },
    chooseConsent: (analytics) => {
      act(() => {
        storage.save(consentRecord({ analytics }));
      });
    },
    shownAppearances,
    shownConsents,
  };
}

function setVisibility(state: DocumentVisibilityState): void {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

/** The visitor turns to another tab or app. */
function hide(): void {
  setVisibility("hidden");
}

function comeBack(): void {
  setVisibility("visible");
}

/** The visitor goes to another page or closes this one. */
function leave(): void {
  act(() => {
    globalThis.dispatchEvent(new Event("pagehide"));
  });
  setVisibility("hidden");
}

async function wait(milliseconds: number): Promise<void> {
  await act(() => vi.advanceTimersByTimeAsync(milliseconds));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("cookieStore", cookieStore);
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("matchMedia", (query: string) => ({
    addEventListener: () => {},
    matches: false,
    media: query,
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetchMock.mockClear();
  sessionStorage.clear();

  for (const name of [CONSENT_STORAGE_OPTIONS.cookieName, APPEARANCE_COOKIE]) {
    document.cookie = `${name}=; Path=/; Max-Age=0`;
  }
});

describe("usePreferenceReissue", () => {
  it("asks for nothing on a first visit, with no preference cookie to set again", () => {
    openPage();
    hide();
    comeBack();
    leave();

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks once a session, when a page is first hidden", async () => {
    document.cookie = `${APPEARANCE_COOKIE}=dark; Path=/`;
    openPage();
    await wait(ROUND_TRIP_MS);
    expect(fetchMock).not.toHaveBeenCalled();

    hide();
    await wait(ROUND_TRIP_MS);
    comeBack();
    hide();
    comeBack();
    leave();
    cleanup();
    openPage();
    hide();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      PREFERENCES_ROUTE,
      expect.objectContaining({ credentials: "same-origin", method: "POST" }),
    );
  });

  it("asks with one request that outlives the page when the page ends", () => {
    openPage().chooseConsent(true);
    leave();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(PREFERENCES_ROUTE, expect.objectContaining({ keepalive: true }));
  });

  it("asks once more when a hidden page ends before the answer", async () => {
    openPage().chooseConsent(true);
    hide();
    await wait(ROUND_TRIP_MS / 5);
    globalThis.dispatchEvent(new Event("pagehide"));

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith(PREFERENCES_ROUTE, expect.objectContaining({ keepalive: true }));
  });

  it("asks again when a preference has changed since the last answer", async () => {
    const page = openPage();

    page.chooseConsent(true);
    hide();
    await wait(ROUND_TRIP_MS);
    comeBack();
    await page.chooseAppearance("dark");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    hide();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("asks again after a request that failed", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    openPage().chooseConsent(true);
    hide();
    await wait(ROUND_TRIP_MS);
    comeBack();
    hide();

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("keeps the last of two quick choices, however late the server answers", async () => {
    const page = openPage();

    page.chooseConsent(true);
    await page.chooseAppearance("light");
    await wait(ROUND_TRIP_MS / 5);
    page.chooseConsent(false);
    await page.chooseAppearance("dark");
    await wait(ROUND_TRIP_MS * 10);
    hide();
    await wait(ROUND_TRIP_MS * 10);

    expect(page.shownConsents).toEqual([true, false]);
    expect(page.shownAppearances).toEqual(["automatic", "light", "dark"]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("drops a request that is still running when the visitor comes back, and asks again later", async () => {
    const page = openPage();

    page.chooseConsent(true);
    await page.chooseAppearance("light");
    hide();
    await wait(ROUND_TRIP_MS / 5);
    comeBack();
    page.chooseConsent(false);
    await page.chooseAppearance("dark");
    await wait(ROUND_TRIP_MS * 10);
    hide();
    await wait(ROUND_TRIP_MS * 10);

    expect(page.shownConsents).toEqual([true, false]);
    expect(page.shownAppearances).toEqual(["automatic", "light", "dark"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
