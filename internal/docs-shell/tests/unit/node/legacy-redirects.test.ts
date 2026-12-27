// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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

  it("opens the guide on data tables from the page that was a component's", () => {
    const guide = "/guides/how-to/build-a-data-table";

    expect(target("/components/data-table")).toBe(`https://ui.codefastlabs.com${guide}`);
    expect(target("/ui/components/data-table")).toBe(`https://ui.codefastlabs.com${guide}`);
    expect(target("/ui/components/data-table.md")).toBe(`https://ui.codefastlabs.com${guide}.md`);
    expect(existsSync(path.join(repoRoot, "packages/ui/docs/en", `${guide}.mdx`))).toBe(true);
  });

  describe("in a repository of its own", () => {
    let root: string;

    const write = (file: string, content: string) => {
      mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      writeFileSync(path.join(root, file), content);
    };

    beforeEach(() => {
      root = mkdtempSync(path.join(tmpdir(), "docs-shell-redirects-"));
    });

    afterEach(() => {
      rmSync(root, { recursive: true });
    });

    it("gives a redirect only to the Markdown pages of a record's folder", () => {
      const pages = [{ description: "A button.", slug: "button", title: "Button" }];

      write("packages/ui/docs/api.json", JSON.stringify({ categories: [{ pages, title: "Form" }] }));
      write("packages/di/spec/Token.md", "# Token");
      write("packages/di/spec/cases.json", "{}");
      write("packages/di/spec/fixtures/case.json", "{}");

      const spec = Object.keys(legacyRedirects(root)).filter((from) => from.startsWith("/docs/di/spec"));

      expect(spec).toStrictEqual(["/docs/di/spec/token", "/docs/di/spec/token.md"]);
    });

    it("fails without the ui outline, whose components need their redirects", () => {
      expect(() => legacyRedirects(root)).toThrow("api.json");
    });
  });

  it("redirects no path the hub serves itself", () => {
    for (const path of ["/", "/brand", "/privacy", "/llms.txt", "/sitemap.xml"]) {
      expect(rules).not.toHaveProperty([path]);
    }
  });
});
