import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

import { PrivacyChoices } from "#tags/privacy-choices";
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
      <PrivacyChoices />
    </TestSite>,
  );
}

afterEach(() => {
  cleanup();
});

describe("PrivacyChoices", () => {
  it("saves each press of the switch and says what it is set to", async () => {
    const storage = createMemoryConsentStorage();

    await mount(storage);

    const analytics = screen.getByRole("switch", { name: "Allow analytics" });

    expect(analytics.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("status").textContent).toBe("Off · default for your region: opt-in");

    fireEvent.click(analytics);

    expect(storage.load()?.decision.analytics).toBe(true);
    expect(screen.getByRole("status").textContent).toBe("On · default for your region: opt-in");

    fireEvent.click(analytics);

    expect(storage.load()?.decision.analytics).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("Off · default for your region: opt-in");
  });

  it("follows a choice made on another site or in another tab", async () => {
    const storage = createMemoryConsentStorage(consentRecord({ analytics: true }));

    await mount(storage);

    const analytics = screen.getByRole("switch", { name: "Allow analytics" });

    expect(analytics.getAttribute("aria-checked")).toBe("true");

    act(() => {
      storage.writeExternally(consentRecord({ analytics: false }));
    });

    expect(analytics.getAttribute("aria-checked")).toBe("false");
  });

  it("shows no switch until the region's default is known", async () => {
    const runtime = createTestRuntime(createMemoryConsentStorage());

    render(
      <TestSite consent={runtime}>
        <PrivacyChoices />
      </TestSite>,
    );

    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("Finding the default for your region…");

    await act(() => resolveRegion(runtime));

    expect(screen.getByRole("switch", { name: "Allow analytics" })).toBeDefined();
  });
});
