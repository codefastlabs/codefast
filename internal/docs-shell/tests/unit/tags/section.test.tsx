import type { ManifestPage } from "@internal/docs-content/manifest";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

import type { SectionLayout } from "#home-context";
import { PageLayoutContext } from "#home-context";
import { ComponentSource } from "#tags/component-source";
import { Section } from "#tags/section";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    className,
    to,
  }: {
    readonly children: ReactNode;
    readonly className: string;
    readonly to: string;
  }) => (
    <a className={className} href={to}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
});

const PAGE: ManifestPage = {
  demos: [],
  description: "About.",
  section: [],
  slug: "",
  sourcePath: "index",
  title: "Home",
  url: "/",
};

function renderSection(layout: SectionLayout, content: ReactNode): HTMLElement {
  render(
    <PageLayoutContext value={{ layout, page: PAGE }}>
      <Section href="/guides/migrate" label="The migration guide" title="Coming from elsewhere">
        <p>The intro.</p>
        {content}
      </Section>
    </PageLayoutContext>,
  );

  return screen.getByRole("region", { name: "Coming from elsewhere" });
}

const CODE = <ComponentSource code="import x;" name="migrate" path="docs/demos/migrate.ts" />;

describe("Section", () => {
  it("draws a home section whose only content is code as a card, with the link under the intro", () => {
    const section = renderSection("home", CODE);
    const [text, code] = section.firstElementChild?.children ?? [];

    expect(text?.textContent).toBe("Coming from elsewhereThe intro.The migration guide");
    expect(code?.firstElementChild).toBeNull();
    expect(screen.getByRole("link").getAttribute("href")).toBe("/guides/migrate");
  });

  it("keeps the header layout when the section holds more than code", () => {
    const section = renderSection("home", [CODE, <p key="more">More.</p>]);

    expect(section.firstElementChild?.textContent).toBe("Coming from elsewhereThe intro.The migration guide");
    expect(section.textContent).toContain("More.");
  });

  it("keeps the header layout on a standalone page", () => {
    const section = renderSection("page", CODE);

    expect(section.firstElementChild?.textContent).toBe("Coming from elsewhereThe intro.The migration guide");
    expect(section.children).toHaveLength(1);
  });

  it("sets a home section's several code tags side by side, each captioned with its region", () => {
    const section = renderSection("home", [
      <ComponentSource code="a;" key="a" name="runners" path="docs/demos/runners.ts" region="a" title="A" />,
      <ComponentSource code="b;" key="b" name="runners" path="docs/demos/runners.ts" region="b" title="B" />,
    ]);
    const grid = section.children[1];

    expect(grid?.children).toHaveLength(2);
    expect(grid?.textContent).toBe("From docs/demos/runners.ts · region aFrom docs/demos/runners.ts · region b");
  });
});
