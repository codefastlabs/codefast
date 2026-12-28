import type { TocEntry } from "@internal/docs-content/manifest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { JSX } from "react";

import { MAIN_ID } from "#frame/page-main";
import { TableOfContentsPopover, TableOfContentsRail } from "#frame/table-of-contents";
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

describe("TableOfContentsPopover", () => {
  async function openOutline(): Promise<HTMLElement> {
    render(
      <TestSite consent={createTestRuntime(createMemoryConsentStorage())}>
        <TableOfContentsPopover editUrl="https://example.com" toc={TOC} />
        <main id={MAIN_ID}>
          <h2 id="core">Core</h2>
          <h2 id="injection">Injection</h2>
        </main>
      </TestSite>,
    );

    const trigger = screen.getByRole("button", { name: "On this page" });

    fireEvent.click(trigger);
    await screen.findByRole("dialog");

    return trigger;
  }

  /** Radix hands focus over in a timer once the popover is gone. */
  async function closed(): Promise<void> {
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  }

  it.each(["Injection", "Back to top"])(
    "leaves focus off the button, which would scroll to it, after %s",
    async (name) => {
      const trigger = await openOutline();
      const focus = vi.spyOn(trigger, "focus");

      fireEvent.click(screen.getByRole("link", { name }));
      await closed();

      expect(focus).not.toHaveBeenCalled();
    },
  );

  it("keeps the page still and out of reach, so that the list cannot scroll away with its button", async () => {
    await openOutline();

    expect(screen.queryByRole("main")).toBeNull();
    expect(document.body.hasAttribute("data-scroll-locked")).toBe(true);
  });

  it("closes on a heading that is open already, too", async () => {
    const trigger = await openOutline();

    fireEvent.click(screen.getByRole("link", { name: "Injection" }));
    await closed();
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole("link", { name: "Injection" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("returns focus to the button when the reader closes it without following a link", async () => {
    const trigger = await openOutline();

    fireEvent.click(screen.getByRole("link", { name: "Injection" }));
    await closed();
    fireEvent.click(trigger);
    fireEvent.keyDown(await screen.findByRole("dialog"), { key: "Escape" });
    await closed();

    expect(document.activeElement).toBe(trigger);
  });
});
