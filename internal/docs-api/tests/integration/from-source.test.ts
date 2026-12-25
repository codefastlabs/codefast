import { cpSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { createServer } from "vite";
import type { ViteDevServer } from "vite";

import { extractPackage } from "#extract";
import { API_INDEX_MODULE_ID, docsApi } from "#vite-plugin";

const FIXTURE = path.join(import.meta.dirname, "fixtures/unbuilt");

let packageDir: string;

beforeEach(() => {
  packageDir = path.join(realpathSync(mkdtempSync(path.join(tmpdir(), "docs-api-source-"))), "unbuilt");
  cpSync(FIXTURE, packageDir, { recursive: true });
});

afterEach(() => {
  rmSync(path.dirname(packageDir), { force: true, recursive: true });
});

function editSource(file: string, from: string, to: string): string {
  const target = path.join(packageDir, "src", file);

  writeFileSync(target, readFileSync(target, "utf8").replace(from, to));

  return target;
}

describe("extractPackage with fromSource", () => {
  it("reads a package that was never built, and builds nothing", () => {
    const { symbols } = extractPackage({ fromSource: true, packageDir, repoRoot: packageDir });

    expect(symbols.map(({ declaredIn, name, signature, source }) => ({ declaredIn, name, signature, source }))).toEqual(
      [
        {
          declaredIn: "dist/box.d.ts",
          name: "Box",
          signature: "interface Box {\n    readonly label: string;\n}",
          source: { line: 2, path: "src/box.ts" },
        },
        {
          declaredIn: "dist/index.d.ts",
          name: "open",
          signature: "declare function open(box: Box): string;",
          source: { line: 6, path: "src/index.ts" },
        },
      ],
    );
    expect(existsSync(path.join(packageDir, "dist"))).toBe(false);
  });

  it("still reads the API while the source holds a type error", () => {
    editSource("index.ts", "return box.label;", "return box.missing;");

    const { symbols } = extractPackage({ fromSource: true, packageDir, repoRoot: packageDir });

    expect(symbols.map((symbol) => symbol.name)).toEqual(["Box", "open"]);
  });

  it("names the build config it needs when the package has none", () => {
    rmSync(path.join(packageDir, "tsconfig.build.json"));

    expect(() => extractPackage({ fromSource: true, packageDir, repoRoot: packageDir })).toThrow(
      `docs-api: the type server opened no project for ${path.join(packageDir, "tsconfig.build.json")}`,
    );
  });

  it("asks for a build without it", () => {
    expect(() => extractPackage({ packageDir, repoRoot: packageDir })).toThrow("build @fixture/unbuilt first");
  });
});

describe("docsApi's pages", () => {
  it("are the reference it serves, and none on a site without one", async () => {
    const outline = path.join(packageDir, "api.json");

    writeFileSync(
      outline,
      JSON.stringify({
        categories: [
          { pages: [{ description: "All.", modules: ["index", "box"], slug: "all", title: "All" }], title: "All" },
        ],
      }),
    );

    const pages = await docsApi({ fromSource: true, outline, packageDir, repoRoot: packageDir }).api.pages();

    expect(pages.map(({ slug, symbols }) => [slug, symbols.map(({ name }) => name)])).toEqual([
      ["all", ["Box", "open"]],
    ]);
    await expect(docsApi().api.pages()).resolves.toEqual([]);
  });
});

describe("docsApi with fromSource", () => {
  let server: ViteDevServer;

  afterEach(async () => {
    await server.close();
  });

  it("serves an edited comment on the next request", async () => {
    const outline = path.join(packageDir, "api.json");

    writeFileSync(
      outline,
      JSON.stringify({
        categories: [
          { pages: [{ description: "All.", modules: ["index", "box"], slug: "all", title: "All" }], title: "All" },
        ],
      }),
    );
    server = await createServer({
      configFile: false,
      logLevel: "silent",
      plugins: [docsApi({ fromSource: true, outline, packageDir, repoRoot: packageDir })],
      root: packageDir,
      server: { middlewareMode: true, ws: false },
    });

    const { ssr } = server.environments;
    const page = async () => (await ssr.transformRequest("virtual:docs-api/page/all"))?.code ?? "";

    expect((await ssr.transformRequest(API_INDEX_MODULE_ID))?.code).toContain("@fixture/unbuilt");
    expect(await page()).toContain("Opens a box.");

    editSource("index.ts", "Opens a box.", "Unpacks a box.");

    await vi.waitFor(async () => expect(await page()).toContain("Unpacks a box."), { interval: 50, timeout: 5000 });
  });
});
