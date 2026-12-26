import { cleanup, screen } from "@testing-library/react";

import { Pager } from "#components/pager";
import { renderInSite } from "#tests/unit/support/site";

const PAGES = ["First", "Second", "Third"].map((label) => ({ label, url: `/${label.toLowerCase()}` }));

/** Each card's relation, address and words, in the order they are read. */
function cardsAt(url: string): Array<[string | null, string | null, string | null]> {
  renderInSite(<Pager pages={PAGES} url={url} />);

  return screen
    .queryAllByRole("link")
    .map((link) => [link.getAttribute("rel"), link.getAttribute("href"), link.textContent]);
}

afterEach(() => {
  cleanup();
});

describe("Pager", () => {
  it("leads to the pages before and after the one it is on", () => {
    expect(cardsAt("/second")).toEqual([
      ["prev", "/first", "PreviousFirst"],
      ["next", "/third", "NextThird"],
    ]);
    expect(screen.getByRole("navigation", { name: "Pager" }).getAttribute("data-pagefind-ignore")).toBe("");
  });

  it.each([
    ["the first page", "/first", ["next", "/second", "NextSecond"]],
    ["the last page", "/third", ["prev", "/second", "PreviousSecond"]],
  ])("has one card on %s", (_which, url, card) => {
    expect(cardsAt(url)).toEqual([card]);
  });

  it("draws nothing on a page its list does not hold", () => {
    expect(cardsAt("/elsewhere")).toEqual([]);
    expect(screen.queryByRole("navigation")).toBeNull();
  });
});
