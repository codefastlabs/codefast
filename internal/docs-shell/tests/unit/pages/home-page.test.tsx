import type { ManifestPage } from "@internal/docs-content/manifest";
import { act, cleanup, render, screen } from "@testing-library/react";

import { ENGLISH_DOCS } from "#data/page-loader";
import { StandalonePage } from "#pages/home-page";
import { PrivacyChoices } from "#tags/privacy-choices";
import { createMemoryConsentStorage, createTestRuntime, resolveRegion, TestSite } from "#tests/unit/support/site";

vi.mock("virtual:docs-content/pages", () => ({
  demos: {},
  manifest: { pages: [], tree: [] },
  pages: {
    privacy: () =>
      Promise.resolve({
        default: () => (
          <>
            <PrivacyChoices />
            <h2>What is measured</h2>
          </>
        ),
        toc: [],
      }),
  },
}));

const PAGE: ManifestPage = {
  demos: [],
  description: "What the sites measure.",
  section: [],
  slug: "privacy",
  sourcePath: "en/privacy",
  title: "Privacy",
  url: "/privacy",
};

afterEach(() => {
  cleanup();
});

describe("StandalonePage", () => {
  it("keeps an aside ahead of the text it stands beside, so the Tab key meets it first", async () => {
    const runtime = createTestRuntime(createMemoryConsentStorage());

    await Promise.all([resolveRegion(runtime), ENGLISH_DOCS.pageModule("privacy").load()]);
    await act(async () => {
      render(
        <TestSite consent={runtime}>
          <StandalonePage aside page={PAGE} />
        </TestSite>,
      );
    });

    const aside = screen.getByRole("complementary", { name: "Your choices" });

    // The frame's rules place a child of this box, and only the box's own child.
    expect(aside.parentElement?.className).toContain("docs-prose-aside");
    expect(aside.previousElementSibling).toBeNull();
    expect(aside.nextElementSibling).toBe(screen.getByRole("heading", { name: "What is measured" }));
  });

  it("writes an accented title as a sentence, its last word in the color of the mark", async () => {
    const runtime = createTestRuntime(createMemoryConsentStorage());

    await Promise.all([resolveRegion(runtime), ENGLISH_DOCS.pageModule("privacy").load()]);
    await act(async () => {
      render(
        <TestSite consent={runtime}>
          <StandalonePage accent page={{ ...PAGE, title: "Brand assets" }} />
        </TestSite>,
      );
    });

    const title = screen.getByRole("heading", { level: 1, name: "Brand assets." });

    expect(title.querySelector("span")?.textContent).toBe("assets.");
  });
});
