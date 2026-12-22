import type { ManifestPage } from "@internal/docs-content/manifest";
import { act, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

import { PageContent } from "#components/page-content";
import { demoModule, pageModule } from "#page-loader";
import { Demo } from "#tags/demo";
import { Section } from "#tags/section";

vi.mock("@tanstack/react-router", async (importActual) => ({
  ...(await importActual<object>()),
  Link: ({ children }: { readonly children: ReactNode }) => <span>{children}</span>,
}));

vi.mock("virtual:docs-content/pages", () => ({
  demos: { "tall-demo": () => Promise.resolve({ default: () => <p>The demo</p> }) },
  manifest: { pages: [], tree: [] },
  pages: {
    index: () =>
      Promise.resolve({
        default: () => (
          <Section title="Try it">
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
  sourcePath: "index",
  title: "Home",
  url: "/",
};

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("PageContent", () => {
  it("keeps a waiting demo's server HTML when the route hands the same page over again", async () => {
    await Promise.all([pageModule("index"), demoModule("tall-demo")]);
    vi.stubGlobal("window", undefined);
    const html = renderToString(<PageContent layout="home" page={PAGE} />);
    vi.unstubAllGlobals();
    vi.stubGlobal("IntersectionObserver", IdleIntersectionObserver);

    const container = document.createElement("div");

    container.innerHTML = html;
    document.body.append(container);

    const root = await act(async () => hydrateRoot(container, <PageContent layout="home" page={PAGE} />));

    const demo = screen.getByText("The demo");

    // What the loader does on a `#fragment` navigation: the same page, as a new object.
    await act(async () => {
      root.render(<PageContent layout="home" page={{ ...PAGE }} />);
    });

    expect(screen.getByText("The demo")).toBe(demo);
  });
});
