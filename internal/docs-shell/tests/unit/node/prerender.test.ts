// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { docsPrerender } from "#node/prerender";

// A fixture, not a package's docs: the plan only lists what the folder holds, and collecting parses every page.
describe("docsPrerender", () => {
  let docsDir = "";

  beforeAll(() => {
    docsDir = path.join(mkdtempSync(path.join(tmpdir(), "docs-shell-prerender-")), "docs");
    mkdirSync(docsDir);

    writeFileSync(path.join(docsDir, "meta.json"), JSON.stringify({ pages: ["start"] }));
    writeFileSync(path.join(docsDir, "index.mdx"), "---\ntitle: Home\ndescription: The home page.\n---\n");
    writeFileSync(path.join(docsDir, "start.mdx"), "---\ntitle: Start\ndescription: Where to start.\n---\n");
    writeFileSync(
      path.join(docsDir, "api.json"),
      JSON.stringify({
        categories: [
          {
            pages: [{ description: "A listbox.", modules: ["components/select"], slug: "select", title: "Select" }],
            title: "Form",
          },
          {
            pages: [{ description: "Hooks.", modules: ["hooks/use-latest"], slug: "hooks", title: "Hooks" }],
            title: "Building blocks",
          },
        ],
      }),
    );
  });

  afterAll(() => {
    rmSync(path.dirname(docsDir), { force: true, recursive: true });
  });

  it("lists the authored pages, then the API pages, for Start to render without crawling", () => {
    const plan = docsPrerender({ docsDir });

    expect(plan.paths).toEqual(["/", "/start", "/api", "/api/select", "/api/hooks"]);
    expect(plan.startOptions.pages).toEqual(plan.paths.map((url) => ({ path: url })));
    expect(plan.startOptions.prerender).toMatchObject({ autoStaticPathsDiscovery: false, crawlLinks: false });
  });

  it("lists a gallery's pages after the API pages on a site that has one", () => {
    expect(docsPrerender({ docsDir, gallery: true }).paths).toEqual([
      ...docsPrerender({ docsDir }).paths,
      "/components",
      "/components/form",
    ]);
  });

  it("also writes the page a gallery's framed demos run in, and leaves it out of the paths the sitemap lists", () => {
    const plan = docsPrerender({ docsDir, gallery: true });

    expect(plan.startOptions.pages).toContainEqual({ path: "/demo-frame" });
    expect(plan.paths).not.toContain("/demo-frame");
    expect(plan.unrendered()).toContain("/demo-frame");
    expect(docsPrerender({ docsDir }).startOptions.pages).not.toContainEqual({ path: "/demo-frame" });
  });

  it("reports every listed page Start has not written", () => {
    const plan = docsPrerender({ docsDir });
    const [first, ...rest] = plan.paths;

    expect(plan.unrendered()).toEqual(plan.paths);

    for (const url of rest) {
      plan.startOptions.prerender.onSuccess({ page: { path: url } });
    }

    expect(plan.unrendered()).toEqual([first]);
  });
});
