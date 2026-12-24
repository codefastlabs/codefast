// @vitest-environment node
import path from "node:path";

import { legacyRedirects } from "#node/legacy-redirects";

const repoRoot = path.resolve(import.meta.dirname, "../../../../..");

describe("legacyRedirects", () => {
  const rules = legacyRedirects(repoRoot);
  const target = (from: string) => rules[from]?.redirect.to;

  it("opens a package's site for its overview, and its Markdown twin for the overview's", () => {
    expect(target("/docs/di")).toBe("https://di.codefastlabs.com");
    expect(target("/docs/di.md")).toBe("https://di.codefastlabs.com/index.md");
    expect(target("/docs/tailwind-variants")).toBe("https://tv.codefastlabs.com");
  });

  it("opens a record on GitHub, whether a file or a page of a folder", () => {
    const di = "https://github.com/codefastlabs/codefast/blob/main/packages/di";

    expect(target("/docs/di/decisions")).toBe(`${di}/DECISIONS.md`);
    expect(target("/docs/di/spec")).toBe(`${di}/spec/README.md`);
    expect(target("/docs/di/spec/binding")).toBe(`${di}/spec/binding.md`);
    expect(target("/docs/tracking/spec/vectors.md")).toBe(
      "https://github.com/codefastlabs/codefast/blob/main/packages/tracking/spec/vectors/README.md",
    );
    expect(target("/docs/di/**")).toBe("https://github.com/codefastlabs/codefast/tree/main/packages/di");
  });

  it("opens a component's page in its category, from both old addresses", () => {
    const button = "https://ui.codefastlabs.com/components/form/button";

    expect(target("/ui/components/button")).toBe(button);
    expect(target("/components/button")).toBe(button);
    expect(target("/ui/components/button.md")).toBe(`${button}.md`);
    expect(target("/ui/components/**")).toBe("https://ui.codefastlabs.com/components");
  });

  it("redirects no path the hub serves itself", () => {
    for (const path of ["/", "/brand", "/privacy", "/llms.txt", "/sitemap.xml"]) {
      expect(rules).not.toHaveProperty([path]);
    }
  });
});
