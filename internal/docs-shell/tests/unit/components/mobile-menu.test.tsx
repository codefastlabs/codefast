import { AppearanceProvider } from "@codefast/theme";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";

import { MobileMenu } from "#components/mobile-menu";
import { APPEARANCE_STORAGE } from "#preferences";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { readonly children: ReactNode; readonly to: string }) => <a href={to}>{children}</a>,
  useLocation: () => ({ pathname: "/" }),
}));

vi.mock("#components/docs-nav", () => ({ DocsNav: () => null }));
vi.mock("#use-current-in-view", () => ({ useCurrentInView: () => () => {} }));

afterEach(() => {
  cleanup();
});

describe("MobileMenu", () => {
  it("opens a dialog named Menu, whatever package its title shows", () => {
    renderInSite(
      <AppearanceProvider storage={APPEARANCE_STORAGE}>
        <MobileMenu />
      </AppearanceProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));

    expect(screen.getByRole("dialog", { name: "Menu" })).toBeDefined();
  });
});
