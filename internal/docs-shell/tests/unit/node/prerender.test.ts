// @vitest-environment node
import type { DocsPrerenderOptions } from "#node/prerender";
import { docsPrerender } from "#node/prerender";

type SitePages = DocsPrerenderOptions["content"];

const GENERATED = ["/api", "/api/select", "/commands", "/commands/audit"];

function page(url: string, language: string): ReturnType<SitePages["pages"]>[number] {
  const slug = url.slice(1);
  const frontmatter = { description: "What it is.", title: "Page" };

  return {
    demos: [],
    file: `en/${slug}.mdx`,
    frontmatter,
    language,
    section: [],
    slug,
    sourcePath: `en/${slug}`,
    toc: [],
    url,
  };
}

/** The pages of a site whose `/start` alone is translated, when it ships Vietnamese. */
function content(languages: ReadonlyArray<string> = []): SitePages {
  return { languages: [...languages], pages: (language = "en") => [page("/", "en"), page("/start", language)] };
}

describe("docsPrerender", () => {
  it("lists the authored pages, then the generated ones, for Start to render without crawling", () => {
    const plan = docsPrerender({ content: content(), generatedPages: GENERATED });

    expect(plan.paths).toEqual(["/", "/start", ...GENERATED]);
    expect(plan.startOptions.pages).toEqual(plan.paths.map((url) => ({ path: url })));
    expect(plan.startOptions.prerender).toMatchObject({ autoStaticPathsDiscovery: false, crawlLinks: false });
  });

  it("writes every page in every language, and lists for the sitemap those with text in that language", () => {
    const plan = docsPrerender({ content: content(["vi"]), generatedPages: GENERATED });

    expect(plan.startOptions.pages.map(({ path }) => path)).toEqual([
      "/",
      "/start",
      ...GENERATED,
      "/vi",
      "/vi/start",
      ...GENERATED.map((url) => `/vi${url}`),
    ]);
    expect(plan.paths).toEqual(["/", "/start", ...GENERATED, "/vi/start"]);
  });

  it("also writes the page a gallery's framed demos run in, once, and leaves it out of the sitemap", () => {
    const plan = docsPrerender({ content: content(["vi"]), generatedPages: [...GENERATED, "/components"] });

    expect(plan.startOptions.pages.filter(({ path }) => path.endsWith("/demo-frame"))).toEqual([
      { path: "/demo-frame" },
    ]);
    expect(plan.paths).not.toContain("/demo-frame");
    expect(plan.unrendered()).toContain("/demo-frame");
    expect(docsPrerender({ content: content(), generatedPages: GENERATED }).startOptions.pages).not.toContainEqual({
      path: "/demo-frame",
    });
  });

  it("reports every planned page Start has not written", () => {
    const plan = docsPrerender({ content: content(["vi"]), generatedPages: GENERATED });
    const planned = plan.startOptions.pages.map(({ path }) => path);
    const [first, ...rest] = planned;

    expect(plan.unrendered()).toEqual(planned);

    for (const url of rest) {
      plan.startOptions.prerender.onSuccess({ page: { path: url } });
    }

    expect(plan.unrendered()).toEqual([first]);
  });
});
