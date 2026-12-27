// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { createServer } from "vite";

import type { ShippedLanguages } from "#messages/languages";
import { shippedLanguages } from "#node/shipped-languages";

/** What the module says of a repository whose sites have the folders `folders`. */
async function languagesOf(folders: ReadonlyArray<string>): Promise<ShippedLanguages> {
  const repoRoot = mkdtempSync(path.join(tmpdir(), "docs-shell-languages-"));

  for (const folder of folders) {
    mkdirSync(path.join(repoRoot, folder), { recursive: true });
  }

  const server = await createServer({
    configFile: false,
    logLevel: "silent",
    plugins: [shippedLanguages({ repoRoot })],
    root: repoRoot,
    server: { middlewareMode: true, ws: false },
  });

  try {
    const module = await server.ssrLoadModule("virtual:docs-shell/languages");

    return (module as { readonly languages: ShippedLanguages }).languages;
  } finally {
    await server.close();
    rmSync(repoRoot, { force: true, recursive: true });
  }
}

describe("shippedLanguages", () => {
  it("lists the hub and each package that has pages in a language the shell speaks", async () => {
    const folders = ["apps/hub/docs/vi", "packages/di/docs/vi", "packages/tv/docs/guides", "packages/ui/docs/ja"];

    expect(await languagesOf(folders)).toEqual({ di: ["vi"], hub: ["vi"] });
  });

  it("lists nothing while every site is in English alone", async () => {
    expect(await languagesOf(["packages/di/docs/guides"])).toEqual({});
  });
});
