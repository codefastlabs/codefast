import type { ManifestPage } from "@internal/docs-content/manifest";
import { act, screen } from "@testing-library/react";
import type { JSX } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

import { demoModule, ENGLISH_DOCS } from "#data/page-loader";
import { PageContent } from "#frame/page-content";
import { Demo } from "#tags/demo";
import { homeComponents } from "#tags/home-components";
import { Section } from "#tags/section";
import { createMemoryConsentStorage, createTestRuntime, TestSite } from "#tests/unit/support/site";

vi.mock("virtual:docs-content/pages", () => ({
  demos: { "tall-demo": () => Promise.resolve({ default: () => <p>The demo</p> }) },
  manifest: { pages: [], tree: [] },
  pages: {
    index: () =>
      Promise.resolve({
        default: () => (
          <Section id="try-it" title="Try it">
            <Demo name="tall-demo" />
          </Section>
        ),
        toc: [],
      }),
  },
}));

/** Reports nothing, so the demo never hydrates. */
class IdleIntersectionObserver {
  disconnect(): void {}
  observe(): void {}
  unobserve(): void {}
}

const PAGE: ManifestPage = {
  demos: ["tall-demo"],
  description: "About.",
  section: [],
  slug: "index",
  sourcePath: "en/index",
  title: "Home",
  url: "/",
};

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("PageContent", () => {
  it("keeps a waiting demo's server HTML when the route hands the same page over again", async () => {
    await Promise.all([ENGLISH_DOCS.pageModule("index"), demoModule("tall-demo")]);
    const consent = createTestRuntime(createMemoryConsentStorage());
    const pageInSite = (page: ManifestPage): JSX.Element => (
      <TestSite consent={consent}>
        <PageContent components={homeComponents} layout="home" page={page} />
      </TestSite>
    );

    vi.stubGlobal("window", undefined);
    const html = renderToString(pageInSite(PAGE));
    vi.unstubAllGlobals();
    vi.stubGlobal("IntersectionObserver", IdleIntersectionObserver);

    const container = document.createElement("div");

    container.innerHTML = html;
    document.body.append(container);

    const root = await act(async () => hydrateRoot(container, pageInSite(PAGE)));

    const demo = screen.getByText("The demo");

    // What the loader does on a `#fragment` navigation: the same page, as a new object.
    await act(async () => {
      root.render(pageInSite({ ...PAGE }));
    });

    expect(screen.getByText("The demo")).toBe(demo);
  });

  it("keeps a waiting demo's server HTML when the document around it renders again", async () => {
    await Promise.all([ENGLISH_DOCS.pageModule("index"), demoModule("tall-demo")]);
    const consent = createTestRuntime(createMemoryConsentStorage());
    // The page is one element, as the router's outlet is: only the site around it renders again.
    const page = <PageContent components={homeComponents} layout="home" page={PAGE} />;

    vi.stubGlobal("window", undefined);
    const html = renderToString(<TestSite consent={consent}>{page}</TestSite>);
    vi.unstubAllGlobals();
    vi.stubGlobal("IntersectionObserver", IdleIntersectionObserver);

    const container = document.createElement("div");

    container.innerHTML = html;
    document.body.append(container);

    const root = await act(async () => hydrateRoot(container, <TestSite consent={consent}>{page}</TestSite>));

    const demo = screen.getByText("The demo");

    await act(async () => {
      root.render(<TestSite consent={consent}>{page}</TestSite>);
    });

    expect(screen.getByText("The demo")).toBe(demo);
  });
});
