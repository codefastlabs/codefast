import { cleanup, render, screen } from "@testing-library/react";
import type { JSX } from "react";

import { DocsContext, useDocs } from "#data/docs-context";
import { ENGLISH_DOCS, translatedDocs } from "#data/page-loader";
import { MessagesContext, useMessages } from "#messages/context";
import { vi as vietnamese } from "#messages/vi";
import { EnglishContent } from "#parts/english-content";

const VIETNAMESE_DOCS = translatedDocs({ manifest: { headings: {}, pages: [], tree: [] }, pages: {} });

function Probe(): JSX.Element {
  const docs = useDocs();
  const { language } = useMessages();

  return <p>{`${language}, ${docs === ENGLISH_DOCS ? "English" : "translated"} pages`}</p>;
}

afterEach(() => {
  cleanup();
});

describe("EnglishContent", () => {
  it("speaks English and lists the English pages on a page in another language, under one mark", () => {
    render(
      <MessagesContext value={vietnamese}>
        <DocsContext value={VIETNAMESE_DOCS}>
          <EnglishContent>
            <Probe />
          </EnglishContent>
        </DocsContext>
      </MessagesContext>,
    );

    expect(screen.getByText("en, English pages").closest("[lang]")?.getAttribute("lang")).toBe("en");
  });

  it("adds nothing to a page that is English already", () => {
    const { container } = render(
      <EnglishContent>
        <Probe />
      </EnglishContent>,
    );

    expect(container.innerHTML).toBe("<p>en, English pages</p>");
  });
});
