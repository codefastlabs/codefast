import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { JSX, ReactNode } from "react";

import { useCommandPaletteOpen } from "#command-palette-store";
import type { IndexGroup } from "#components/filtered-index";
import { FilteredIndex } from "#components/filtered-index";
import { createMemoryConsentStorage, createTestRuntime, TestSite } from "#tests/unit/support/site";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { readonly children: ReactNode; readonly to: string }) => <a href={to}>{children}</a>,
}));

afterEach(() => {
  cleanup();
});

const GROUPS: ReadonlyArray<IndexGroup> = [
  {
    id: "tutorials",
    items: [
      {
        chips: ["token", "Container.create"],
        summary: "Bind and resolve.",
        summaryText: "Bind and resolve.",
        title: "Your first container",
        url: "/guides/tutorials/first",
      },
    ],
    title: "Tutorials",
  },
  {
    description: "One task each.",
    id: "how-to",
    items: [
      {
        chips: ["createChild"],
        summary: "A child per request.",
        summaryText: "A child per request.",
        title: "Open a request scope",
        url: "/guides/how-to/request-scope",
      },
      {
        chips: [],
        summary: "Pick one.",
        summaryText: "Pick one.",
        title: "Choose a scope",
        url: "/guides/how-to/scope",
      },
    ],
    title: "How-to guides",
  },
];

function PaletteState(): JSX.Element {
  return <span data-testid="palette">{useCommandPaletteOpen() ? "open" : "closed"}</span>;
}

function renderIndex(): HTMLElement {
  render(
    <TestSite consent={createTestRuntime(createMemoryConsentStorage())}>
      <FilteredIndex
        caption="From each page's front matter"
        groups={GROUPS}
        label="Filter guides"
        noun={["guide", "guides"]}
        placeholder="Title or API"
      />
      <PaletteState />
    </TestSite>,
  );

  return screen.getByLabelText("Filter guides");
}

function shownTitles(): Array<string> {
  return screen.queryAllByRole("link").map((link) => link.querySelector(".font-medium")?.textContent ?? "");
}

describe("FilteredIndex", () => {
  it("lists every row under its group's heading, with the count", () => {
    renderIndex();

    expect(screen.getByText("3 guides")).toBeDefined();
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "Tutorials",
      "How-to guides",
    ]);
    expect(within(screen.getByRole("region", { name: "How-to guides" })).getByText("One task each.")).toBeDefined();
    expect(screen.getByRole("link", { name: /Your first container/ }).getAttribute("href")).toBe(
      "/guides/tutorials/first",
    );
  });

  it("narrows by title, summary or a named API, case aside, and drops groups left empty", () => {
    const input = renderIndex();

    fireEvent.change(input, { target: { value: "CREATECHILD" } });
    expect(shownTitles()).toEqual(["Open a request scope"]);
    expect(screen.getByText("1 guide")).toBeDefined();
    expect(screen.queryByRole("heading", { name: "Tutorials" })).toBeNull();

    fireEvent.change(input, { target: { value: "per request" } });
    expect(shownTitles()).toEqual(["Open a request scope"]);

    fireEvent.change(input, { target: { value: "  scope " } });
    expect(shownTitles()).toEqual(["Open a request scope", "Choose a scope"]);
  });

  it("offers to clear the filter or search the site when nothing matches", () => {
    const input = renderIndex();

    fireEvent.change(input, { target: { value: "zzz" } });
    expect(screen.getByText("0 guides")).toBeDefined();
    expect(screen.getByText("No guide matches “zzz”")).toBeDefined();
    expect(shownTitles()).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: /^Search ui docs/ }));
    expect(screen.getByTestId("palette").textContent).toBe("open");

    fireEvent.click(screen.getByRole("button", { name: "Clear filter" }));
    expect((input as HTMLInputElement).value).toBe("");
    expect(shownTitles()).toHaveLength(3);
  });
});
