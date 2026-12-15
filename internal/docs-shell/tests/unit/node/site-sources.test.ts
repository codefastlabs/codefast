// @vitest-environment node
import { readdirSync } from "node:fs";
import path from "node:path";

import { galleryPaths, siteFacts } from "#node/site-sources";

const repoRoot = path.resolve(import.meta.dirname, "../../../../..");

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
