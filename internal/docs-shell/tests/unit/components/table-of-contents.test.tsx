import type { TocEntry } from "@internal/docs-content/manifest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import type { JSX } from "react";

import { MAIN_ID } from "#components/page-main";
import { TableOfContentsRail } from "#components/table-of-contents";
import { createMemoryConsentStorage, createTestRuntime, TestSite } from "#tests/unit/support/site";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const TOC: ReadonlyArray<TocEntry> = [
  { depth: 2, id: "core", title: "Core" },
  { depth: 2, id: "injection", title: "Injection" },
];

function Page({ shown }: { readonly shown: boolean }): JSX.Element {
  return (
    <TestSite consent={createTestRuntime(createMemoryConsentStorage())}>
      <main id={MAIN_ID}>
        <h2 id="core">Core</h2>
        {shown ? <h2 id="injection">Injection</h2> : null}
      </main>
      <TableOfContentsRail editUrl="https://example.com" toc={TOC} />
    </TestSite>
  );
}

function outline(): Array<string> {
  return within(screen.getByRole("navigation", { name: "On this page" }))
    .getAllByRole("link")
    .map((link) => link.getAttribute("href") ?? "")
    .filter((href) => href.startsWith("#") && href !== `#${MAIN_ID}`);
}

describe("TableOfContentsRail", () => {
  it("names only the headings on the page, and follows the page when one leaves", async () => {
    const { rerender } = render(<Page shown />);

    expect(outline()).toEqual(["#core", "#injection"]);

    rerender(<Page shown={false} />);

    await waitFor(() => {
      expect(outline()).toEqual(["#core"]);
    });
  });

  it("marks the heading its own link scrolled to, which stops 24px under the header", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return new DOMRect(0, this.id === "core" ? -300 : 24);
    });

    render(<Page shown />);

    expect(screen.getByRole("link", { current: "location" }).getAttribute("href")).toBe("#injection");
  });
});
