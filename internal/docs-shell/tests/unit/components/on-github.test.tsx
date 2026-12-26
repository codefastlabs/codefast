import { cleanup, screen } from "@testing-library/react";

import { OnGithub } from "#components/on-github";
import { packageSite } from "#site-config";
import { renderInSite } from "#tests/unit/support/site";

afterEach(() => {
  cleanup();
});

describe("OnGithub", () => {
  it("links each record of the package at the site's commit, a folder as a folder", () => {
    renderInSite(<OnGithub variant="rail" />, { config: { ...packageSite("di"), ref: "3ce52507d" } });

    const at = "https://github.com/codefastlabs/codefast";

    expect(
      screen.getAllByRole("link").map((link) => [link.children[1]?.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["README.md", `${at}/blob/3ce52507d/packages/di/README.md`],
      ["DECISIONS.md", `${at}/blob/3ce52507d/packages/di/DECISIONS.md`],
      ["ARCHITECTURE.md", `${at}/blob/3ce52507d/packages/di/ARCHITECTURE.md`],
      ["spec/", `${at}/tree/3ce52507d/packages/di/spec`],
      ["CHANGELOG.md", `${at}/blob/3ce52507d/packages/di/CHANGELOG.md`],
    ]);
  });

  it("draws nothing on a site without records, as the hub", () => {
    renderInSite(<OnGithub variant="rail" />);

    expect(screen.queryByText("On GitHub")).toBeNull();
  });
});
