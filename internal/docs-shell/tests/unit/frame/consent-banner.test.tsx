import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

import { ConsentBanner } from "#frame/consent-banner";
import { setPrivacyChoicesOpen } from "#privacy/privacy-choices-store";
import type { MemoryConsentStorage } from "#tests/unit/support/site";
import {
  consentRecord,
  createMemoryConsentStorage,
  createTestRuntime,
  resolveRegion,
  TestSite,
} from "#tests/unit/support/site";

async function mount(storage: MemoryConsentStorage): Promise<void> {
  const runtime = createTestRuntime(storage);

  await resolveRegion(runtime);
  render(
    <TestSite consent={runtime}>
      <button type="button">Privacy choices</button>
      <ConsentBanner />
    </TestSite>,
  );
}

afterEach(() => {
  act(() => {
    setPrivacyChoicesOpen(false);
  });
  cleanup();
});

describe("ConsentBanner", () => {
  it("asks an undecided visitor, then closes on a choice and shows what was saved", async () => {
    const storage = createMemoryConsentStorage();

    await mount(storage);
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));

    expect(screen.queryByRole("region", { name: "Privacy choices" })).toBeNull();
    expect(storage.load()?.decision.analytics).toBe(true);
    expect(screen.getByRole("status").textContent).toBe(
      "Page views are counted on every codefastlabs.com site. Change it any time from Privacy choices in the footer.",
    );
  });

  it("stays closed for a visitor who decided", async () => {
    await mount(createMemoryConsentStorage(consentRecord({ analytics: false })));

    expect(screen.queryByRole("region", { name: "Privacy choices" })).toBeNull();
  });

  it("reopens focused, and Escape or Close keeps the choice and returns focus to the opener", async () => {
    const storage = createMemoryConsentStorage(consentRecord({ analytics: false }));

    await mount(storage);

    const opener = screen.getByRole("button", { name: "Privacy choices" });

    opener.focus();
    act(() => {
      setPrivacyChoicesOpen(true);
    });

    const banner = screen.getByRole("region", { name: "Privacy choices" });

    expect(document.activeElement).toBe(banner);

    fireEvent.keyDown(banner, { key: "Escape" });
    expect(screen.queryByRole("region", { name: "Privacy choices" })).toBeNull();
    expect(document.activeElement).toBe(opener);

    act(() => {
      setPrivacyChoicesOpen(true);
    });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("region", { name: "Privacy choices" })).toBeNull();
    expect(storage.load()?.decision.analytics).toBe(false);
  });
});
