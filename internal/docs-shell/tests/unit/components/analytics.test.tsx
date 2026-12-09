import { act, cleanup, render } from "@testing-library/react";
import type { BeforeSendEvent } from "@vercel/analytics/react";

import { Analytics, createConsentGate } from "#components/analytics";
import {
  consentRecord,
  createMemoryConsentStorage,
  createTestRuntime,
  resolveRegion,
  TestSite,
} from "#tests/unit/support/site";

const vercel = vi.hoisted(() => ({ beforeSend: undefined as ((event: unknown) => unknown) | undefined, mounts: 0 }));

vi.mock("@vercel/analytics/react", async () => {
  const { useEffect } = await import("react");

  return {
    Analytics: ({ beforeSend }: { beforeSend?: (event: unknown) => unknown }) => {
      vercel.beforeSend = beforeSend;
      useEffect(() => {
        vercel.mounts += 1;
      }, []);

      return null;
    },
  };
});

const MEASUREMENT_ID = "G-TEST";
const PAGEVIEW: BeforeSendEvent = { type: "pageview", url: "https://ui.codefastlabs.com/" };

function gaDisabled(): unknown {
  return Reflect.get(globalThis, `ga-disable-${MEASUREMENT_ID}`);
}

afterEach(() => {
  cleanup();
  vercel.beforeSend = undefined;
  vercel.mounts = 0;
  Reflect.deleteProperty(globalThis, `ga-disable-${MEASUREMENT_ID}`);
  document.head.innerHTML = "";
  document.cookie = "_ga=; path=/; max-age=0";
});

describe("createConsentGate", () => {
  it("passes an event only while the stored decision allows analytics, read at send time", async () => {
    const storage = createMemoryConsentStorage();
    const runtime = createTestRuntime(storage);
    const gate = createConsentGate(runtime);

    await resolveRegion(runtime);
    expect(gate(PAGEVIEW)).toBeNull();

    storage.save(consentRecord({ analytics: true }));
    expect(gate(PAGEVIEW)).toBe(PAGEVIEW);

    storage.save(consentRecord({ analytics: false }));
    expect(gate(PAGEVIEW)).toBeNull();
  });
});

describe("Analytics", () => {
  it("mounts nothing for a visitor who never allowed analytics", async () => {
    const runtime = createTestRuntime(createMemoryConsentStorage());

    await resolveRegion(runtime);
    render(
      <TestSite consent={runtime}>
        <Analytics gaMeasurementId={MEASUREMENT_ID} />
      </TestSite>,
    );

    expect(vercel.mounts).toBe(0);
    expect(document.querySelector('script[src*="gtag/js"]')).toBeNull();
  });

  it("keeps Vercel Analytics mounted after a withdrawal and drops its events, and disables a loaded GA4 tag", async () => {
    const storage = createMemoryConsentStorage(consentRecord({ analytics: true }));
    const runtime = createTestRuntime(storage);

    await resolveRegion(runtime);
    render(
      <TestSite consent={runtime}>
        <Analytics gaMeasurementId={MEASUREMENT_ID} />
      </TestSite>,
    );

    expect(vercel.mounts).toBe(1);
    expect(vercel.beforeSend?.(PAGEVIEW)).toBe(PAGEVIEW);
    expect(document.querySelector('script[src*="gtag/js"]')).not.toBeNull();
    expect(gaDisabled()).toBe(false);

    document.cookie = "_ga=GA1.1.123; path=/";
    act(() => {
      storage.writeExternally(consentRecord({ analytics: false }));
    });

    expect(vercel.mounts).toBe(1);
    expect(vercel.beforeSend?.(PAGEVIEW)).toBeNull();
    expect(gaDisabled()).toBe(true);
    expect(document.cookie).not.toContain("_ga=");

    act(() => {
      storage.writeExternally(consentRecord({ analytics: true }));
    });

    expect(vercel.beforeSend?.(PAGEVIEW)).toBe(PAGEVIEW);
    expect(gaDisabled()).toBe(false);
  });
});
