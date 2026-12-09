import { AppearanceProvider } from "@codefast/theme";
import { act, cleanup, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";

import { CONSENT_STORAGE_OPTIONS, PREFERENCES_ROUTE } from "#preferences";
import type { MemoryConsentStorage } from "#tests/unit/support/site";
import { consentRecord, createMemoryConsentStorage, createTestRuntime, TestSite } from "#tests/unit/support/site";
import { usePreferenceReissue } from "#use-preference-reissue";

const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(null, { status: 204 }));

function mount(storage: MemoryConsentStorage): void {
  const runtime = createTestRuntime(storage);

  renderHook(usePreferenceReissue, {
    wrapper: ({ children }: { readonly children: ReactNode }) => (
      <AppearanceProvider>
        <TestSite consent={runtime}>{children}</TestSite>
      </AppearanceProvider>
    ),
  });
}

function reissues(): number {
  return fetchMock.mock.calls.filter(([url]) => url === PREFERENCES_ROUTE).length;
}

beforeEach(() => {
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
  vi.unstubAllGlobals();
  fetchMock.mockClear();
  sessionStorage.clear();
  document.cookie = `${CONSENT_STORAGE_OPTIONS.cookieName}=; Path=/; Max-Age=0`;
});

describe("usePreferenceReissue", () => {
  it("sends nothing on a first visit, with no preference cookie to re-set", () => {
    mount(createMemoryConsentStorage());

    expect(reissues()).toBe(0);
  });

  it("re-issues once a session while a preference cookie exists", () => {
    document.cookie = `${CONSENT_STORAGE_OPTIONS.cookieName}=x; Path=/`;

    mount(createMemoryConsentStorage());
    cleanup();
    mount(createMemoryConsentStorage());

    expect(reissues()).toBe(1);
  });

  it("re-issues after a new decision, but not when the response re-sets the same record", () => {
    const record = consentRecord({ analytics: true });
    const storage = createMemoryConsentStorage(record);

    mount(storage);
    expect(reissues()).toBe(0);

    // The re-issue response writes the same cookie back: a change notification with an unchanged record.
    act(() => {
      storage.writeExternally({ ...record });
    });
    expect(reissues()).toBe(0);

    act(() => {
      storage.save(consentRecord({ analytics: false }));
    });
    expect(reissues()).toBe(1);
  });
});
