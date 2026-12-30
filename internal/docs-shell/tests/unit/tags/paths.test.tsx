import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

import { DocsContext } from "#data/docs-context";
import { translatedDocs } from "#data/page-loader";
import { MessagesContext } from "#messages/context";
import { vi as vietnamese } from "#messages/vi";
import { PageLayoutContext } from "#tags/home-context";
import { Path, PathPage, Paths } from "#tags/paths";
import { Section } from "#tags/section";
import { atPath } from "#tests/unit/support/router";

vi.mock("virtual:docs-shell/languages", () => ({ languages: { di: ["vi"] } }));

const HOME = {
  demos: [],
  description: "All of it.",
  section: [],
  slug: "index",
  sourcePath: "index",
  title: "Home",
  url: "/",
};

const VIETNAMESE_DOCS = translatedDocs({
  manifest: {
    headings: {},
    pages: [
      {
        demos: [],
        description: "Start here.",
        section: [],
        slug: "guides/first",
        sourcePath: "vi/guides/first",
        title: "Bước đầu",
        url: "/guides/first",
      },
    ],
    tree: [],
  },
  pages: {},
});

/** Draws one path on a page in Vietnamese, and gives where its links lead, by what each says. */
function draw(pages: ReactNode): Record<string, string | null> {
  render(
    atPath(
      "/",
      <MessagesContext value={vietnamese}>
        <DocsContext value={VIETNAMESE_DOCS}>
          <Paths>
            <Path description="One idea each." title="New here">
              {pages}
            </Path>
          </Paths>
        </DocsContext>
      </MessagesContext>,
    ),
  );

  return Object.fromEntries(
    screen.getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")] as const),
  );
}

afterEach(() => {
  cleanup();
});

describe("Path", () => {
  it("keeps a package's name in one piece where the line would break after its hyphen", () => {
    const text = "di builds a class, and di-testing gives a test the same one.";

    render(<Path description={text} title="Services" />);

    const description = screen.getByText((_, element) => element?.tagName === "P" && element.textContent === text);

    expect([...description.children].map((part) => [part.textContent, part.className])).toEqual([
      ["di-testing", "whitespace-nowrap"],
    ]);
  });
});

describe("Paths", () => {
  it("keeps a package's name in one piece in the introduction too", () => {
    render(
      <PageLayoutContext value={{ layout: "home", page: HOME }}>
        <Section id="start" title="Start">
          <Paths intro="ui works alone, and di-testing goes with di." />
        </Section>
      </PageLayoutContext>,
    );

    expect(screen.getByText("di-testing").className).toBe("whitespace-nowrap");
  });
});

describe("PathPage", () => {
  it("names a page of this site by its title, unless the path has a label for it", () => {
    expect(draw(<PathPage href="/guides/first" />)).toHaveProperty("Bước đầu");
    cleanup();
    expect(draw(<PathPage href="/guides/first" label="Bắt đầu" />)).toHaveProperty("Bắt đầu");
  });

  it("puts the number of an example before its title", () => {
    expect(draw(<PathPage href="/examples/01-basic-tokens" label="Basic tokens" />)).toEqual({
      "01Basic tokens": "/examples/01-basic-tokens",
    });
  });

  it("shows the address of a page on another site that the path gives no label", () => {
    expect(draw(<PathPage href="https://ui.codefastlabs.com/guides/first" />)).toHaveProperty([
      "https://ui.codefastlabs.com/guides/first ui",
    ]);
  });

  it("names the site of a page that is on another, and opens it in the reader's language where it can", () => {
    expect(
      draw(
        <>
          <PathPage href="https://di.codefastlabs.com/guides/first" label="First container" />
          <PathPage href="https://ui.codefastlabs.com/guides/first" label="First screen" />
        </>,
      ),
    ).toEqual({
      "First container di": "https://di.codefastlabs.com/vi/guides/first",
      "First screen ui": "https://ui.codefastlabs.com/guides/first",
    });
  });
});
