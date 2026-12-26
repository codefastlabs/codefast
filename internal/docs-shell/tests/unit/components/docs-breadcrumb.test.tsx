import { cleanup, screen } from "@testing-library/react";

import { DocsBreadcrumb } from "#components/docs-breadcrumb";
import { renderInSite } from "#tests/unit/support/site";

afterEach(() => {
  cleanup();
});

describe("DocsBreadcrumb", () => {
  it("names only the page as the current one, and leaves the folders above it as links", () => {
    renderInSite(
      <DocsBreadcrumb
        folderUrls={["/components", "/components/form"]}
        page={{ section: ["Components", "Form"], title: "Select" }}
      />,
      { at: "/components/form/select" },
    );

    expect(screen.getAllByRole("link").map((link) => [link.textContent, link.getAttribute("aria-current")])).toEqual([
      ["ui", null],
      ["Components", null],
      ["Form", null],
      ["Select", "page"],
    ]);
  });
});
