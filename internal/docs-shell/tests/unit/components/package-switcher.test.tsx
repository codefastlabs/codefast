import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";

import { PackageSwitcher } from "#components/package-switcher";
import { PACKAGE_ENTRIES } from "#site-config";
import { atPath } from "#tests/unit/support/router";
import { createMemoryConsentStorage, createTestRuntime, TestSite } from "#tests/unit/support/site";

afterEach(() => {
  cleanup();
});

function openSwitcher(pathname = "/"): HTMLElement {
  render(
    <TestSite consent={createTestRuntime(createMemoryConsentStorage())}>
      {atPath(pathname, <PackageSwitcher />)}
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

  it.each([
    ["/", "page"],
    ["/components", "true"],
  ])("describes each package, and marks the one whose site shows %s as current: %s", (pathname, value) => {
    const menu = openSwitcher(pathname);

    for (const entry of PACKAGE_ENTRIES) {
      expect(within(menu).getByText(entry.description)).toBeDefined();
    }

    const current = within(menu)
      .getAllByRole("menuitem")
      .filter((item) => item.hasAttribute("aria-current"));

    expect(
      current.map((item) => [item.querySelector(".font-medium")?.textContent, item.getAttribute("aria-current")]),
    ).toEqual([["ui", value]]);
  });
});
