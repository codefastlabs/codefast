import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import type { JSX } from "react";

import type { IndexGroup } from "#parts/filtered-index";
import { FilteredIndex } from "#parts/filtered-index";
import { setCommandPaletteOpen, useCommandPaletteOpen } from "#search/command-palette-store";
import { renderInSite } from "#tests/unit/support/site";

afterEach(() => {
  cleanup();
  // The palette store is module state; a test that opens it must not leave it open for the next one.
  setCommandPaletteOpen(false);
});

const GROUPS: ReadonlyArray<IndexGroup> = [
  {
    id: "guides-pages",
    items: [
      {
        chips: [],
        summary: "Where to start.",
        summaryText: "Where to start.",
        title: "Overview",
        url: "/guides/overview",
      },
    ],
    label: "Guides",
  },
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

function renderIndex(explain?: string): HTMLElement {
  renderInSite(
    <>
      <FilteredIndex
        caption="From each page's front matter"
        explain={explain}
        groups={GROUPS}
        label="Filter guides"
        noun={["guide", "guides"]}
        placeholder="Title or API"
      />
      <PaletteState />
    </>,
  );

  return screen.getByLabelText("Filter guides");
}

/** The pages the index links to, in order. */
function shownUrls(): Array<string | null> {
  return screen.queryAllByRole("link").map((link) => link.getAttribute("href"));
}

describe("FilteredIndex", () => {
  it("lists every row under its group's heading, with the count", () => {
    renderIndex();

    expect(screen.getByText("4 guides")).toBeDefined();
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "Tutorials",
      "How-to guides",
    ]);
    expect(within(screen.getByRole("region", { name: "How-to guides" })).getByText("One task each.")).toBeDefined();
    expect(screen.getByRole("link", { name: /Your first container/ }).getAttribute("href")).toBe(
      "/guides/tutorials/first",
    );
  });

  it("names an untitled group by its label", () => {
    renderIndex();

    expect(
      within(screen.getByRole("region", { name: "Guides" })).getByRole("link", { name: /Overview/ }),
    ).toBeDefined();
  });

  it("narrows by title, summary or a named API, case aside, and drops groups left empty", () => {
    const input = renderIndex();

    fireEvent.change(input, { target: { value: "CREATECHILD" } });
    expect(shownUrls()).toEqual(["/guides/how-to/request-scope"]);
    expect(screen.getByText("1 guide")).toBeDefined();
    expect(screen.queryByRole("heading", { name: "Tutorials" })).toBeNull();

    fireEvent.change(input, { target: { value: "per request" } });
    expect(shownUrls()).toEqual(["/guides/how-to/request-scope"]);

    fireEvent.change(input, { target: { value: "scope-request" } });
    expect(shownUrls()).toEqual(["/guides/how-to/request-scope"]);

    fireEvent.change(input, { target: { value: "  scope " } });
    expect(shownUrls()).toEqual(["/guides/how-to/request-scope", "/guides/how-to/scope"]);
  });

  it("finds a Vietnamese title typed without its marks", () => {
    renderInSite(
      <FilteredIndex
        caption="Từ phần đầu của mỗi trang"
        groups={[
          {
            id: "tutorials",
            items: [{ chips: [], summary: "", summaryText: "", title: "Container đầu tiên của bạn", url: "/first" }],
            title: "Bài hướng dẫn",
          },
        ]}
        label="Lọc bài hướng dẫn"
        noun={["bài", "bài"]}
        placeholder="Tiêu đề"
      />,
    );

    const input = screen.getByLabelText("Lọc bài hướng dẫn");

    fireEvent.change(input, { target: { value: "dau tien" } });
    expect(shownUrls()).toEqual(["/first"]);

    fireEvent.change(input, { target: { value: "đầu tiên" } });
    expect(shownUrls()).toEqual(["/first"]);
  });

  it("offers to clear the filter or search the site when nothing matches", () => {
    const input = renderIndex();

    fireEvent.change(input, { target: { value: "zzz" } });
    expect(screen.getByText("0 guides")).toBeDefined();
    expect(within(screen.getByRole("status")).getByText("No guide matches “zzz”")).toBeDefined();
    expect(screen.getByText(/^The filter reads titles, summaries and the APIs each guide names\./)).toBeDefined();
    expect(shownUrls()).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: /^Search components/ }));
    expect(screen.getByTestId("palette").textContent).toBe("open");

    fireEvent.click(screen.getByRole("button", { name: "Clear filter" }));
    expect((input as HTMLInputElement).value).toBe("");
    expect(shownUrls()).toHaveLength(4);
  });

  it("says what the filter reads when a page passes its own explanation", () => {
    const input = renderIndex("The filter reads names and summaries.");

    fireEvent.change(input, { target: { value: "zzz" } });
    expect(
      screen.getByText("The filter reads names and summaries. Search every page, or clear the filter."),
    ).toBeDefined();
  });

  it("moves focus to the filter when Clear filter takes the empty state away", () => {
    const input = renderIndex();

    fireEvent.change(input, { target: { value: "zzz" } });
    const clear = screen.getByRole("button", { name: "Clear filter" });

    clear.focus();
    fireEvent.click(clear);
    expect(document.activeElement).toBe(input);
  });

  it("starts with the palette closed, whatever an earlier test did", () => {
    renderIndex();

    expect(screen.getByTestId("palette").textContent).toBe("closed");
  });

  it("says the filter reads titles and summaries when no row names an API", () => {
    renderInSite(
      <FilteredIndex
        caption="From describeCommands()"
        groups={[GROUPS[0]!]}
        label="Filter commands"
        noun={["command", "commands"]}
        placeholder="Name"
      />,
    );

    fireEvent.change(screen.getByLabelText("Filter commands"), { target: { value: "zzz" } });
    expect(screen.getByText(/^The filter reads titles and summaries\./)).toBeDefined();
  });
});
