import { AppearanceProvider } from "@codefast/theme";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";

import { CommandPalette } from "#frame/command-palette";
import { ConsentBanner } from "#frame/consent-banner";
import { MobileMenu } from "#frame/mobile-menu";
import { APPEARANCE_STORAGE } from "#privacy/preferences";
import { setPrivacyChoicesOpen } from "#privacy/privacy-choices-store";
import { consentRecord, createMemoryConsentStorage, createTestRuntime, renderInSite } from "#tests/unit/support/site";

// cmdk scrolls the selected item into view, which jsdom cannot.
beforeAll(() => {
  Element.prototype.scrollIntoView = () => undefined;
});

/**
 * Opens the menu of a site that also has the search and the consent banner, for a visitor who has made their choice, and
 * gives its button.
 */
function openMenu(): HTMLElement {
  renderInSite(
    <AppearanceProvider storage={APPEARANCE_STORAGE}>
      <MobileMenu />
      <CommandPalette />
      <ConsentBanner />
    </AppearanceProvider>,
    { consent: createTestRuntime(createMemoryConsentStorage(consentRecord({ analytics: false }))) },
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
  it("opens a dialog named Menu, whatever package its title shows", () => {
    openMenu();

    expect(screen.getByRole("dialog", { name: "Menu" })).toBeDefined();
  });

  it("opens the privacy choices with the focus in them, and Escape gives it back to the menu's button", async () => {
    const button = openMenu();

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

  it("closes when the search opens over it", () => {
    openMenu();
    fireEvent.keyDown(document.body, { ctrlKey: true, key: "k" });

    expect(screen.getAllByRole("dialog")).toEqual([screen.getByRole("dialog", { name: "Search components" })]);
  });
});
