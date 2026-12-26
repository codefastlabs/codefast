// @vitest-environment node
import { docsPrerender } from "#node/prerender";

const PAGES = [{ url: "/" }, { url: "/start" }];
const GENERATED = ["/api", "/api/select", "/commands", "/commands/audit"];

describe("docsPrerender", () => {
  it("lists the authored pages, then the generated ones, for Start to render without crawling", () => {
    const plan = docsPrerender({ generatedPages: GENERATED, pages: PAGES });

    expect(plan.paths).toEqual(["/", "/start", ...GENERATED]);
    expect(plan.startOptions.pages).toEqual(plan.paths.map((url) => ({ path: url })));
    expect(plan.startOptions.prerender).toMatchObject({ autoStaticPathsDiscovery: false, crawlLinks: false });
  });

  it("also writes the page a gallery's framed demos run in, and leaves it out of the paths the sitemap lists", () => {
    const plan = docsPrerender({ generatedPages: [...GENERATED, "/components"], pages: PAGES });

    expect(plan.startOptions.pages).toContainEqual({ path: "/demo-frame" });
    expect(plan.paths).not.toContain("/demo-frame");
    expect(plan.unrendered()).toContain("/demo-frame");
    expect(docsPrerender({ generatedPages: GENERATED, pages: PAGES }).startOptions.pages).not.toContainEqual({
      path: "/demo-frame",
    });
  });

  it("reports every listed page Start has not written", () => {
    const plan = docsPrerender({ generatedPages: GENERATED, pages: PAGES });
    const [first, ...rest] = plan.paths;

    expect(plan.unrendered()).toEqual(plan.paths);

    for (const url of rest) {
      plan.startOptions.prerender.onSuccess({ page: { path: url } });
    }

    expect(plan.unrendered()).toEqual([first]);
  });
});
