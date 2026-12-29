import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ConsentMode } from "#core/consent";
import type { ConsentConfig } from "#core/consent-config";
import { updateGoogleConsent } from "#destinations/google-analytics";
import { useConsent } from "#react/use-consent";
import { useGoogleConsentSync } from "#react/use-google-consent-sync";
import { createMemoryConsentStorage } from "#tests/unit/core/support/memory-consent-storage";

vi.mock(import("#destinations/google-analytics"), async (importOriginal) => ({
  ...(await importOriginal()),
  updateGoogleConsent: vi.fn(),
}));

const V1_CONFIG: ConsentConfig = {
  policyVersion: "v1",
  requestedCategories: ["analytics"],
  storageKey: "test-consent",
};

describe("useGoogleConsentSync", () => {
  afterEach(() => {
    vi.mocked(updateGoogleConsent).mockClear();
  });

  it("does not emit an update while undecided", () => {
    const storage = createMemoryConsentStorage();
    const loadGtagScript = vi.fn();

    renderHook(() => {
      const consent = useConsent({ config: V1_CONFIG, mode: "opt-in", storage });

      useGoogleConsentSync(consent, { loadGtagScript });

      return consent;
    });

    expect(updateGoogleConsent).not.toHaveBeenCalled();
    expect(loadGtagScript).not.toHaveBeenCalled();
  });

  it("updates Consent Mode and loads gtag after a grant", () => {
    const storage = createMemoryConsentStorage();
    const loadGtagScript = vi.fn();

    const { result } = renderHook(() => {
      const consent = useConsent({ config: V1_CONFIG, mode: "opt-in", storage });

      useGoogleConsentSync(consent, { loadGtagScript });

      return consent;
    });

    act(() => {
      result.current.grantAll();
    });

    expect(updateGoogleConsent).toHaveBeenCalledWith({ ads: false, analytics: true });
    expect(loadGtagScript).toHaveBeenCalled();
  });

  it("updates Consent Mode on opt-out defaults without loading gtag when analytics is denied", () => {
    const storage = createMemoryConsentStorage();
    storage.save({
      decision: { ads: false, analytics: false },
      policyVersion: "v1",
      timestamp: Date.now(),
    });
    const loadGtagScript = vi.fn();

    renderHook(() => {
      const consent = useConsent({ config: V1_CONFIG, mode: "opt-out", storage });

      useGoogleConsentSync(consent, { loadGtagScript });

      return consent;
    });

    expect(updateGoogleConsent).toHaveBeenCalledWith({ ads: false, analytics: false });
    expect(loadGtagScript).not.toHaveBeenCalled();
  });

  it("tells Google what an opt-out region allows before the visitor has chosen", () => {
    const storage = createMemoryConsentStorage();
    const loadGtagScript = vi.fn();

    // The strictest default until the server answers, then the visitor's own region.
    const { rerender } = renderHook(
      ({ mode }: { readonly mode: ConsentMode }) => {
        useGoogleConsentSync(useConsent({ config: V1_CONFIG, mode, storage }), { loadGtagScript });
      },
      { initialProps: { mode: "opt-in" } },
    );

    expect(updateGoogleConsent).not.toHaveBeenCalled();

    rerender({ mode: "opt-out" });

    expect(updateGoogleConsent).toHaveBeenCalledExactlyOnceWith({ ads: false, analytics: true });
    expect(updateGoogleConsent).toHaveBeenCalledBefore(loadGtagScript);
  });

  it("keeps a stored ads grant denied in Consent Mode when GPC is on", () => {
    const storage = createMemoryConsentStorage();
    storage.save({
      decision: { ads: true, analytics: true },
      policyVersion: "v1",
      timestamp: Date.now(),
    });

    renderHook(() => {
      const consent = useConsent({
        config: { ...V1_CONFIG, requestedCategories: ["analytics", "ads"] },
        hasGlobalPrivacyControlSignal: true,
        mode: "opt-out",
        storage,
      });

      useGoogleConsentSync(consent);

      return consent;
    });

    expect(updateGoogleConsent).toHaveBeenCalledWith({ ads: false, analytics: true });
    expect(updateGoogleConsent).not.toHaveBeenCalledWith({ ads: true, analytics: true });
  });
});
