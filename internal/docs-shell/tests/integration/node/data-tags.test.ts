// @vitest-environment node
import path from "node:path";

import { vi as vietnamese } from "#messages/vi";
import { dataTags, packageLinks } from "#node/data-tags";
import { PACKAGE_SITES } from "#site/package-facts";

const repoRoot = path.resolve(import.meta.dirname, "../../../../..");

describe("packageLinks", () => {
  function addressOf(name: string, language: "en" | "vi"): string | undefined {
    return packageLinks({ language, repoRoot }).find((link) => link.name === `@codefast/${name}`)?.url;
  }

  it("leads to a package in the reader's language where its site has it, and in English where it does not", () => {
    expect(addressOf("di", "vi")).toBe("https://di.codefastlabs.com/vi/llms.txt");
    expect(addressOf("di", "en")).toBe("https://di.codefastlabs.com/llms.txt");
    expect(addressOf("ui", "vi")).toBe("https://ui.codefastlabs.com/llms.txt");
  });

  it("leads to the package's folder on GitHub until its site is live", () => {
    const live = vi.spyOn(PACKAGE_SITES.tv, "live", "get").mockReturnValue(false);

    expect(addressOf("tv", "vi")).toBe("https://github.com/codefastlabs/codefast/tree/main/packages/tv");
    live.mockRestore();
  });
});

describe("dataTags", () => {
  it("speaks the language of the page", () => {
    expect(JSON.stringify(dataTags("hub", { language: "vi", repoRoot }).Baseline())).toContain(
      vietnamese.baseline.license.note,
    );
  });

  it("has setup steps for a package that ships themes alone", () => {
    expect(dataTags("ui", { language: "en", repoRoot }).Setup()).toHaveLength(4);
    expect(dataTags("hub", { language: "en", repoRoot }).Setup()).toEqual([]);
  });
});
