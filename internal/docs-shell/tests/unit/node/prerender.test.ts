// @vitest-environment node
import path from "node:path";
import { fileURLToPath } from "node:url";

import { docsPrerender } from "#node/prerender";
import { siteFacts } from "#node/site-sources";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");

describe("docsPrerender", () => {
  it("lists the authored pages, then the API pages, for Start to render without crawling", () => {
    const docsDir = path.join(repoRoot, "packages/di/docs");
    const plan = docsPrerender({ docsDir, facts: siteFacts(docsDir) });

    expect(plan.paths[0]).toBe("/");
    expect(plan.paths).toContain("/api");
    expect(plan.paths.indexOf("/api")).toBeGreaterThan(plan.paths.findLastIndex((url) => !url.startsWith("/api")));
    expect(plan.startOptions.pages).toEqual(plan.paths.map((url) => ({ path: url })));
    expect(plan.startOptions.prerender).toMatchObject({ autoStaticPathsDiscovery: false, crawlLinks: false });
  });

  it("lists a gallery's pages after the API pages on a site that has one", () => {
    const docsDir = path.join(repoRoot, "packages/ui/docs");
    const plan = docsPrerender({ docsDir, facts: siteFacts(docsDir), gallery: true });

    expect(plan.paths).toContain("/components");
    expect(plan.paths).toContain("/components/form");
    expect(plan.paths.indexOf("/components")).toBeGreaterThan(plan.paths.lastIndexOf("/api"));
    expect(docsPrerender({ docsDir, facts: siteFacts(docsDir) }).paths).not.toContain("/components");
  });

  it("reports every listed page Start has not written", () => {
    const docsDir = path.join(repoRoot, "packages/ui/docs");
    const plan = docsPrerender({ docsDir, facts: siteFacts(docsDir) });
    const [first, ...rest] = plan.paths;

    expect(plan.unrendered()).toEqual(plan.paths);

    for (const url of rest) {
      plan.startOptions.prerender.onSuccess({ page: { path: url } });
    }

    expect(plan.unrendered()).toEqual([first]);
  });
});
