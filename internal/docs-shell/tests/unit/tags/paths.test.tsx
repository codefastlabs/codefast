import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

import { DocsContext } from "#data/docs-context";
import { translatedDocs } from "#data/page-loader";
import { MessagesContext } from "#messages/context";
import { vi as vietnamese } from "#messages/vi";
import { Path, PathPage, Paths } from "#tags/paths";
import { atPath } from "#tests/unit/support/router";

vi.mock("virtual:docs-shell/languages", () => ({ languages: { di: ["vi"] } }));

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

describe("PathPage", () => {
  it("names a page of this site by its title, unless the path has a label for it", () => {
    expect(draw(<PathPage href="/guides/first" />)).toHaveProperty("Bước đầu");
    cleanup();
    expect(draw(<PathPage href="/guides/first" label="Bắt đầu" />)).toHaveProperty("Bắt đầu");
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
