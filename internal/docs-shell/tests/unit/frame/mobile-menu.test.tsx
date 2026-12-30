import { AppearanceProvider } from "@codefast/theme";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";

import { CommandPalette } from "#frame/command-palette";
import { ConsentBanner } from "#frame/consent-banner";
import { MobileMenu } from "#frame/mobile-menu";
import { APPEARANCE_STORAGE } from "#privacy/preferences";
import { setPrivacyChoicesOpen } from "#privacy/privacy-choices-store";
import type { SiteConfig } from "#site/site-config";
import {
  consentRecord,
  createMemoryConsentStorage,
  createTestRuntime,
  renderInSite,
  resolveRegion,
  UI_SITE,
} from "#tests/unit/support/site";

/**
 * Opens the menu of a site that also has the search and the consent banner, for a visitor who has made their choice, and
 * gives its button.
 */
async function openMenu(config?: SiteConfig): Promise<HTMLElement> {
  const consent = createTestRuntime(createMemoryConsentStorage(consentRecord({ analytics: false })));

  await resolveRegion(consent);
  renderInSite(
    <AppearanceProvider storage={APPEARANCE_STORAGE}>
      <MobileMenu />
      <CommandPalette />
      <ConsentBanner />
    </AppearanceProvider>,
    { config, consent },
  );

  const button = screen.getByRole("button", { name: "Menu" });

  fireEvent.click(button);

  return button;
}

afterEach(() => {
  act(() => {
    setPrivacyChoicesOpen(false);
  });
  cleanup();
});

describe("MobileMenu", () => {
  it("opens a dialog named Menu, whatever package its title shows", async () => {
    await openMenu();

    expect(screen.getByRole("dialog", { name: "Menu" })).toBeDefined();
  });

  it("lists the packages of the hub, then Dấu", async () => {
    await openMenu({ ...UI_SITE, id: "hub", tabs: [] });

    const links = screen.getAllByRole("navigation").map((navigation) => within(navigation).getAllByRole("link"));

    expect(links.map(([first]) => first?.getAttribute("href"))).toEqual([
      "https://ui.codefastlabs.com",
      "https://dau.codefastlabs.com",
    ]);
    expect(links[1]).toHaveLength(1);
  });

  it("opens the privacy choices with the focus in them, and Escape gives it back to the menu's button", async () => {
    const button = await openMenu();

    fireEvent.click(screen.getByRole("button", { name: "Privacy choices" }));

    const banner = await screen.findByRole("region", { name: "Privacy choices" });

    await waitFor(() => {
      expect(document.activeElement).toBe(banner);
    });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.keyDown(banner, { key: "Escape" });
    expect(screen.queryByRole("region", { name: "Privacy choices" })).toBeNull();
    expect(document.activeElement).toBe(button);

    // The next time it closes, no one has asked for them.
    fireEvent.click(button);
    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(screen.queryByRole("region", { name: "Privacy choices" })).toBeNull();
  });

  it("closes when the search opens over it", async () => {
    await openMenu();
    fireEvent.keyDown(document.body, { ctrlKey: true, key: "k" });

    expect(screen.getAllByRole("dialog")).toEqual([screen.getByRole("dialog", { name: "Search components" })]);
  });
});
