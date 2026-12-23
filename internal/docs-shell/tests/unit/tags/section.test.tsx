import type { ManifestPage } from "@internal/docs-content/manifest";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

import { CONSENT_QUESTION } from "#components/consent-banner";
import type { SectionLayout } from "#home-context";
import { PageLayoutContext } from "#home-context";
import { ComponentSource } from "#tags/component-source";
import { ConsentFigure } from "#tags/consent-figure";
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
  it("draws the link of a home section's closing paragraph as a more link, and leaves other layouts alone", () => {
    const closing = (
      <>
        <dl />
        <p>
          <a href="https://example.com">Elsewhere</a>
        </p>
      </>
    );

    expect(renderSection("home", closing).className).toContain("[&>p_a]:text-primary");
    cleanup();
    expect(renderSection("page", closing).className).not.toContain("[&>p_a]:text-primary");
  });

  it("draws a home section whose only content is code as a card, with the link under the intro", () => {
    const section = renderSection("home", CODE);
    const [text, code] = section.firstElementChild?.children ?? [];

    expect(text?.textContent).toBe("Coming from elsewhereThe intro.The migration guide");
    expect(code?.firstElementChild).toBeNull();
    expect(screen.getByRole("link").getAttribute("href")).toBe("/guides/migrate");
  });

  it("sets every paragraph before the code beside it and what follows under the card", () => {
    const section = renderSection("home", [<p key="second">A second point.</p>, CODE, <p key="more">More.</p>]);
    const [card, after] = section.children;

    expect(card?.firstElementChild?.textContent).toBe(
      "Coming from elsewhereThe intro.A second point.The migration guide",
    );
    expect(after?.textContent).toBe("More.");
  });

  it("sets a consent figure beside its text, with nothing to press and no landmark in it", () => {
    const section = renderSection("home", [
      <ul key="points">
        <li>One choice for every site</li>
      </ul>,
      <ConsentFigure key="figure" />,
    ]);
    const figure = screen.getByRole("figure", { name: "The consent banner, as a visitor sees it" });

    expect(section.firstElementChild?.lastElementChild?.contains(figure)).toBe(true);
    expect(figure.textContent).toContain(CONSENT_QUESTION);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getAllByRole("region")).toEqual([section]);
  });

  it("keeps the header layout when the section holds another tag beside the code", () => {
    const section = renderSection("home", [CODE, <div key="grid">Grid.</div>]);

    expect(section.firstElementChild?.textContent).toBe("Coming from elsewhereThe intro.The migration guide");
    expect(section.textContent).toContain("Grid.");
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
