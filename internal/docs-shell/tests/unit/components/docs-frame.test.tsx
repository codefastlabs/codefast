import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";

import { DocsFrame } from "#components/docs-frame";
import { createMemoryConsentStorage, createTestRuntime, TestSite } from "#tests/unit/support/site";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { readonly children: ReactNode; readonly to: string }) => <a href={to}>{children}</a>,
}));

afterEach(() => {
  cleanup();
});

function metaOf(section?: string): Array<string | null> {
  const { container } = render(
    <TestSite consent={createTestRuntime(createMemoryConsentStorage())}>
      <DocsFrame
        crumbs={{ section: [], title: "Page" }}
        editUrl="https://example.com"
        section={section}
        slug="page"
        toc={[]}
      >
        <p>Body</p>
      </DocsFrame>
    </TestSite>,
  );

  return [...container.querySelectorAll("[data-pagefind-meta]")].map((element) =>
    element.getAttribute("data-pagefind-meta"),
  );
}

describe("DocsFrame", () => {
  it("gives Pagefind one literal key:value per attribute, since a comma would fold the section into the site", () => {
    expect(metaOf("Guides")).toEqual(["site:ui", "section:Guides"]);
  });

  it("names only the site for a page outside a section", () => {
    expect(metaOf()).toEqual(["site:ui"]);
  });
});
