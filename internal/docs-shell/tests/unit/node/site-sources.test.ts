// @vitest-environment node
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { en } from "#messages/en";
import { TRANSLATION_LANGUAGES } from "#messages/languages";
import { vi as vietnamese } from "#messages/vi";
import {
  componentPageProblems,
  galleryPaths,
  generatedPaths,
  siteDocsDir,
  siteFacts,
  siteLanguages,
} from "#node/site-sources";
import { PACKAGE_IDS } from "#site/package-ids";
import { PACKAGE_ENTRIES, SITES } from "#site/site-config";
import type { SiteId } from "#site/site-origin";

const repoRoot = path.resolve(import.meta.dirname, "../../../../..");

/** The text of a site's own Turbo config, which names what its build reads. */
function turboConfig(site: SiteId): string {
  return readFileSync(path.join(repoRoot, "apps", site, "turbo.jsonc"), "utf8");
}

describe("siteDocsDir", () => {
  it("gives every site a folder that holds its home page", () => {
    for (const site of ["hub", ...PACKAGE_IDS] as const) {
      expect(readdirSync(path.join(siteDocsDir(repoRoot, site), "en"))).toContain("index.mdx");
    }
  });

  // A new site starts as a copy, and one that still names the other's folder is never deployed for an edit to a page.
  it.each(PACKAGE_ENTRIES.filter(({ live }) => live).map(({ id }) => id))(
    "is an input of the build of %s, so that an edit to a page deploys the site",
    (site) => {
      const folder = path.relative(repoRoot, siteDocsDir(repoRoot, site));

      expect(turboConfig(site)).toContain(`"$TURBO_ROOT$/${folder}/**"`);
    },
  );
});

describe("siteFacts", () => {
  it("counts the ui components and palettes", () => {
    const themes = readdirSync(path.join(repoRoot, "packages/ui/src/css/themes")).filter((file) =>
      file.endsWith(".css"),
    );
    const facts = siteFacts(path.join(repoRoot, "packages/ui/docs"));

    expect(Number(facts.components)).toBeGreaterThan(0);
    expect(facts.palettes).toBe(String(themes.length));
  });

  it("counts the di examples by their numbered folders", () => {
    const folders = readdirSync(path.join(repoRoot, "packages/di/examples"), { withFileTypes: true }).filter(
      (entry) => entry.isDirectory() && /^\d+-/.test(entry.name),
    );

    expect(siteFacts(path.join(repoRoot, "packages/di/docs")).examples).toBe(String(folders.length));
  });

  it("counts the preset files in words, and the presets without the build overlays", () => {
    const file = path.join(repoRoot, "packages/typescript-config/docs/presets.json");
    const { presets } = JSON.parse(readFileSync(file, "utf8")) as {
      readonly presets: ReadonlyArray<{ readonly overlays?: string }>;
    };
    const facts = siteFacts(path.dirname(file));

    expect(facts.presetFiles).toBe(en.countWord(presets.length));
    expect(facts.presets).toBe(en.countWord(presets.filter((preset) => preset.overlays === undefined).length));
    expect(facts.presets).not.toBe(facts.presetFiles);
    expect(siteFacts(path.dirname(file), "vi").presetFiles).toBe(vietnamese.countWord(presets.length));
  });

  it("holds no fact a package lacks", () => {
    expect(siteFacts(path.join(repoRoot, "packages/di/docs"))).not.toHaveProperty("palettes");
  });
});

describe("siteLanguages", () => {
  it("lists the languages the shell speaks that have a folder of pages, and no other folder", () => {
    const docsDir = mkdtempSync(path.join(tmpdir(), "docs-shell-languages-"));

    try {
      expect(siteLanguages(docsDir)).toEqual([]);

      mkdirSync(path.join(docsDir, "vi"));
      mkdirSync(path.join(docsDir, "en"));
      mkdirSync(path.join(docsDir, "demos"));
      expect(siteLanguages(docsDir)).toEqual(["vi"]);
    } finally {
      rmSync(docsDir, { force: true, recursive: true });
    }
  });

  // Every site links and searches the others in the languages they ship, so a new one has to reach the build of each.
  it.each(SITES.filter(({ live }) => live).map(({ id }) => id))(
    "reads folders that are inputs of the build of %s, so that a new language deploys the site",
    (site) => {
      for (const language of TRANSLATION_LANGUAGES) {
        expect(turboConfig(site)).toContain(`"$TURBO_ROOT$/{apps,packages}/*/docs/${language}/**"`);
      }
    },
  );
});

describe("generatedPaths", () => {
  let docsDir = "";

  beforeEach(() => {
    docsDir = path.join(mkdtempSync(path.join(tmpdir(), "docs-shell-generated-")), "docs");
    mkdirSync(docsDir);
  });

  afterEach(() => {
    rmSync(path.dirname(docsDir), { force: true, recursive: true });
  });

  it("lists every page built from data: the API reference, the commands, the presets and the gallery's lists", () => {
    const page = { description: "A listbox.", modules: ["components/select"], slug: "select", title: "Select" };

    writeFileSync(path.join(docsDir, "api.json"), JSON.stringify({ categories: [{ pages: [page], title: "Form" }] }));
    writeFileSync(
      path.join(docsDir, "commands.json"),
      JSON.stringify({ commands: [{ name: "audit:links" }], source: "src/commands.ts" }),
    );
    writeFileSync(
      path.join(docsDir, "presets.json"),
      JSON.stringify({ presets: [{ name: "library" }], source: "package.json" }),
    );

    const paths = ["/api", "/api/select", "/commands", "/commands/audit-links", "/presets", "/presets/library"];

    expect(generatedPaths(docsDir)).toEqual(paths);

    mkdirSync(path.join(docsDir, "en", "components"), { recursive: true });

    expect(generatedPaths(docsDir)).toEqual([...paths, "/components", "/components/form"]);
  });

  it("lists nothing for a package with no such data", () => {
    expect(generatedPaths(docsDir)).toEqual([]);
  });
});

describe("galleryPaths", () => {
  it("lists the gallery, then a page per component category", () => {
    const paths = galleryPaths(path.join(repoRoot, "packages/ui/docs"));

    expect(paths[0]).toBe("/components");
    expect(paths).toContain("/components/form");
    expect(paths).not.toContain("/components/building-blocks");
  });
});

describe("componentPageProblems", () => {
  let docsDir = "";

  beforeEach(() => {
    docsDir = path.join(mkdtempSync(path.join(tmpdir(), "component-pages-")), "docs");
    mkdirSync(path.join(docsDir, "en", "components", "form"), { recursive: true });
    mkdirSync(path.join(docsDir, "demos"));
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

  afterEach(() => {
    rmSync(path.dirname(docsDir), { force: true, recursive: true });
  });

  it("is empty when every component has its page and its demo", () => {
    writeFileSync(path.join(docsDir, "en", "components", "form", "select.mdx"), "");
    writeFileSync(path.join(docsDir, "demos", "select-demo.tsx"), "");

    expect(componentPageProblems(docsDir)).toEqual([]);
  });

  it("names a missing page, a missing demo and a page in the wrong category", () => {
    mkdirSync(path.join(docsDir, "en", "components", "overlay"));
    writeFileSync(path.join(docsDir, "en", "components", "overlay", "select.mdx"), "");

    expect(componentPageProblems(docsDir)).toEqual([
      "Select has no page at docs/en/components/form/select.mdx",
      "Select has no demo at docs/demos/select-demo.tsx",
      "docs/en/components/overlay/select.mdx is no component of its category in api.json",
    ]);
  });

  it("asks no page per component of a package that writes none", () => {
    rmSync(path.join(docsDir, "en", "components"), { recursive: true });

    expect(componentPageProblems(docsDir)).toEqual([]);
  });

  it("holds the shipped ui docs to their outline", () => {
    expect(componentPageProblems(path.join(repoRoot, "packages/ui/docs"))).toEqual([]);
  });
});
