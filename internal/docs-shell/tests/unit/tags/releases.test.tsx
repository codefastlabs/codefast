import { cleanup, render, screen } from "@testing-library/react";

import { ReleaseList } from "#tags/releases";

vi.mock("#site-config", async (importActual) => ({
  ...(await importActual<object>()),
  allPackageFacts: () => [
    { id: "tv", release: { breaking: false }, version: "0.1.0" },
    { id: "ui", release: { breaking: false, date: "2026-11-21" }, version: "0.2.0" },
    { id: "di", release: { breaking: true, date: "2026-12-06" }, version: "0.3.0" },
  ],
}));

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
