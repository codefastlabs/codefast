import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";

import { PackageSwitcher } from "#components/package-switcher";
import { PACKAGE_ENTRIES } from "#site-config";
import { createMemoryConsentStorage, createTestRuntime, TestSite } from "#tests/unit/support/site";

afterEach(() => {
  cleanup();
});

function openSwitcher(): HTMLElement {
  render(
    <TestSite consent={createTestRuntime(createMemoryConsentStorage())}>
      <PackageSwitcher />
    </TestSite>,
  );
  fireEvent.keyDown(screen.getByRole("button", { name: "Packages" }), { key: "Enter" });

  return screen.getByRole("menu", { name: "Packages" });
}

describe("PackageSwitcher", () => {
  it("leads with the hub, lists every package by short name, and ends with Dấu under Apps", () => {
    const menu = openSwitcher();
    const items = within(menu).getAllByRole("menuitem");

    expect(items[0]?.textContent).toBe("All packagescodefastlabs.com");
    expect(items[0]?.getAttribute("href")).toBe("https://codefastlabs.com");
    expect(items.slice(1, -1).map((item) => item.querySelector(".font-medium")?.textContent)).toEqual(
      PACKAGE_ENTRIES.map((entry) => entry.name),
    );
    expect(items.at(-1)?.getAttribute("href")).toBe("https://dau.codefastlabs.com");
    expect(items.at(-1)?.textContent).toContain("Vietnamese input for macOS · dau.codefastlabs.com");
    expect(within(menu).getByText("Apps")).toBeDefined();
  });

  it("describes each package with its package.json description and marks the current one", () => {
    const menu = openSwitcher();

    for (const entry of PACKAGE_ENTRIES) {
      expect(within(menu).getByText(entry.description)).toBeDefined();
    }

    const current = within(menu)
      .getAllByRole("menuitem")
      .filter((item) => item.getAttribute("aria-current") === "page");

    expect(current.map((item) => item.querySelector(".font-medium")?.textContent)).toEqual(["ui"]);
  });
});
