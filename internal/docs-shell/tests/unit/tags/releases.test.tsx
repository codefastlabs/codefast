import type { ManifestPage } from "@internal/docs-content/manifest";
import { cleanup, render, screen } from "@testing-library/react";

import { PageLayoutContext } from "#tags/home-context";
import { LatestRelease, ReleaseList } from "#tags/releases";
import { Section } from "#tags/section";

vi.mock("#site/site-config", async (importActual) => ({
  ...(await importActual<object>()),
  allPackageFacts: () => [
    { id: "tv", release: { breaking: false }, version: "0.1.0" },
    { id: "ui", release: { breaking: false, date: "2026-11-21" }, version: "0.2.0" },
    { id: "di", release: { breaking: true, date: "2026-12-06" }, version: "0.3.0" },
  ],
}));

const HOME: ManifestPage = {
  demos: [],
  description: "About.",
  section: [],
  slug: "",
  sourcePath: "en/index",
  title: "Home",
  url: "/",
};

afterEach(() => {
  cleanup();
});

describe("ReleaseList", () => {
  it("lists the newest release first and a package with no release tag last", () => {
    render(<ReleaseList />);

    const releases = screen.getAllByRole("listitem").map((item) => item.textContent);

    expect(releases).toHaveLength(3);
    expect(releases[0]).toMatch(/^di0\.3\.0.*Breaking/);
    expect(releases[1]).toMatch(/^ui0\.2\.0/);
    expect(releases[2]).toMatch(/^tv0\.1\.0Not yet tagged/);
  });
});

describe("LatestRelease", () => {
  it("leads to the heading of the Releases section, the one element with that id", () => {
    const { container } = render(
      <PageLayoutContext value={{ layout: "home", page: HOME }}>
        <LatestRelease />
        <Section id="releases" title="Releases">
          <ReleaseList />
        </Section>
      </PageLayoutContext>,
    );
    const target = screen.getByRole("link", { name: /^Latest release/ }).getAttribute("href") ?? "";

    expect([...container.querySelectorAll(target)]).toEqual([screen.getByRole("heading", { name: "Releases" })]);
  });
});
