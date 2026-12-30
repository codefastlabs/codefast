import { cleanup, render, screen, within } from "@testing-library/react";

import { MarkSpecimen, Name, Names, ThemeToken, ThemeTokens } from "#tags/brand";

afterEach(() => {
  cleanup();
});

/** What the buttons beside a picture show, with the file each saves. */
function filesOf(caption: string): ReadonlyArray<readonly [label: string | null, path: string | null]> {
  const figure = screen.getByText(caption).closest("figure");

  return within(figure ?? document.body)
    .getAllByRole("link")
    .map((link) => [link.textContent, link.getAttribute("href")]);
}

describe("MarkSpecimen", () => {
  it("shows a picture by the file it hands over, whose button says what it saves", () => {
    render(<MarkSpecimen variant="lockup" />);

    const picture = screen.getByRole("img", { name: "The mark beside the wordmark, on a light background" });

    expect(picture.getAttribute("src")).toBe("/brand/lockup-horizontal.svg");
    expect(filesOf("Horizontal, on light")).toEqual([
      ["SVG", "/brand/lockup-horizontal.svg"],
      ["PNG", "/brand/lockup-horizontal.png"],
    ]);
    expect(
      screen.getByRole("link", { name: "Download PNG: The mark beside the wordmark, on a light background" }),
    ).toBeDefined();
  });

  it("tells two files of one format apart", () => {
    render(<MarkSpecimen />);

    expect(filesOf("One color")).toEqual([
      ["SVG, white", "/brand/mark-white.svg"],
      ["SVG, black", "/brand/mark-mono.svg"],
    ]);
  });

  it("hands over the small mark beside the rule that asks for it", () => {
    render(<MarkSpecimen variant="space" />);

    expect(filesOf("Never under 16px")).toEqual([
      ["SVG, on light", "/brand/mark-small.svg"],
      ["SVG, on dark", "/brand/mark-small-dark.svg"],
    ]);
  });
});

describe("Names", () => {
  it("says how to write each name, what it is for and what not to write, a name of code as code", () => {
    render(
      <Names>
        <Name avoid="CodeFast" use="The project" write="Codefast" />
        <Name avoid="Codefast DI" use="One package" write="`@codefast/di`" />
      </Names>,
    );

    const table = screen.getByRole("table", { name: "Each name, what it stands for and how not to write it" });
    const [, project, scoped] = within(table).getAllByRole("row");

    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((heading) => heading.textContent),
    ).toEqual(["Write", "For", "Not"]);
    // On a phone a cell says its own heading, since the header row is hidden there.
    expect([...(project?.children ?? [])].map((cell) => cell.textContent)).toEqual([
      "Codefast",
      "ForThe project",
      "NotCodeFast",
    ]);
    expect(scoped?.querySelector("code")?.textContent).toBe("@codefast/di");
  });
});

describe("ThemeTokens", () => {
  it("reads the value of a token that the theme leaves out as none", () => {
    render(
      <ThemeTokens>
        <ThemeToken {...{ name: "nowhere", role: "Nothing" }} />
      </ThemeTokens>,
    );

    expect(screen.getAllByText("None")).toHaveLength(2);
  });
});
