// @vitest-environment node
import path from "node:path";
import { fileURLToPath } from "node:url";

import { docsPrerender } from "#node/prerender";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");

describe("docsPrerender", () => {
  it("lists the authored pages, then the API pages, for Start to render without crawling", () => {
    const plan = docsPrerender({ docsDir: path.join(repoRoot, "packages/di/docs") });

    expect(plan.paths[0]).toBe("/");
    expect(plan.paths).toContain("/api");
    expect(plan.paths.indexOf("/api")).toBeGreaterThan(plan.paths.findLastIndex((url) => !url.startsWith("/api")));
    expect(plan.startOptions.pages).toEqual(plan.paths.map((url) => ({ path: url })));
    expect(plan.startOptions.prerender).toMatchObject({ autoStaticPathsDiscovery: false, crawlLinks: false });
  });

  it("reports every listed page Start has not written", () => {
    const plan = docsPrerender({ docsDir: path.join(repoRoot, "packages/ui/docs") });
    const [first, ...rest] = plan.paths;

    expect(plan.unrendered()).toEqual(plan.paths);

    for (const url of rest) {
      plan.startOptions.prerender.onSuccess({ page: { path: url } });
    }

    expect(plan.unrendered()).toEqual([first]);
  });
});
