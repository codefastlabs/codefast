// @vitest-environment node
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { countWord } from "@internal/docs-content/facts";

import { componentPageProblems, galleryPaths, siteDocsDir, siteFacts } from "#node/site-sources";
import { PACKAGE_IDS } from "#package-ids";

const repoRoot = path.resolve(import.meta.dirname, "../../../../..");

describe("siteDocsDir", () => {
  it("gives every site a folder that holds its home page", () => {
    for (const site of ["hub", ...PACKAGE_IDS] as const) {
      expect(readdirSync(siteDocsDir(repoRoot, site))).toContain("index.mdx");
    }
  });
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

    expect(facts.presetFiles).toBe(countWord(presets.length));
    expect(facts.presets).toBe(countWord(presets.filter((preset) => preset.overlays === undefined).length));
    expect(facts.presets).not.toBe(facts.presetFiles);
  });

  it("holds no fact a package lacks", () => {
    expect(siteFacts(path.join(repoRoot, "packages/di/docs"))).not.toHaveProperty("palettes");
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
    mkdirSync(path.join(docsDir, "components", "form"), { recursive: true });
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
    writeFileSync(path.join(docsDir, "components", "form", "select.mdx"), "");
    writeFileSync(path.join(docsDir, "demos", "select-demo.tsx"), "");

    expect(componentPageProblems(docsDir)).toEqual([]);
  });

  it("names a missing page, a missing demo and a page in the wrong category", () => {
    mkdirSync(path.join(docsDir, "components", "overlay"));
    writeFileSync(path.join(docsDir, "components", "overlay", "select.mdx"), "");

    expect(componentPageProblems(docsDir)).toEqual([
      "Select has no page at docs/components/form/select.mdx",
      "Select has no demo at docs/demos/select-demo.tsx",
      "docs/components/overlay/select.mdx is no component of its category in api.json",
    ]);
  });

  it("holds the shipped ui docs to their outline", () => {
    expect(componentPageProblems(path.join(repoRoot, "packages/ui/docs"))).toEqual([]);
  });
});
