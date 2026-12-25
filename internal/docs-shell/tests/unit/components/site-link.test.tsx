import { cleanup, render, screen } from "@testing-library/react";

import { SiteLink } from "#components/site-link";
import { atPath } from "#tests/unit/support/router";

afterEach(() => {
  cleanup();
});

describe("SiteLink", () => {
  it.each([
    ["/guides", "page"],
    ["/guides/tutorials/first-container", null],
    ["/api", null],
  ])("at %s, a link to the guides has the current mark %s", (pathname, mark) => {
    render(atPath(pathname, <SiteLink to="/guides">Guides</SiteLink>));

    expect(screen.getByRole("link", { name: "Guides" }).getAttribute("aria-current")).toBe(mark);
  });
});
