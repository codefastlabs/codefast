import { writeRepoFixture } from "#tests/support/repo-fixture";
import type { RepoFixture } from "#tests/support/repo-fixture";
import { tsconfigDiagnostics } from "#tsconfig-presets";
import type { CapturedDiagnostics } from "#tsconfig-presets";

describe("tsconfigDiagnostics", () => {
  let fixture: RepoFixture;

  beforeEach(() => {
    const compilerOptions = {
      lib: ["ES2025"],
      module: "ESNext",
      moduleDetection: "force",
      moduleResolution: "bundler",
      noEmit: true,
      skipLibCheck: true,
      strict: true,
    };

    fixture = writeRepoFixture({
      "pkg/base.json": JSON.stringify({ compilerOptions, display: "Base" }),
      "pkg/base-build.json": JSON.stringify({ compilerOptions: { noEmit: false }, display: "Build" }),
      "pkg/docs/captures/sample.json": JSON.stringify({
        file: "src/example.ts",
        lines: [{ code: "process.version" }, { code: "name.length", setup: "declare const name: string;" }],
      }),
      "pkg/package.json": JSON.stringify({
        exports: { "./base.json": "./base.json", "./base-build.json": "./base-build.json" },
      }),
    });
  });

  afterEach(() => {
    fixture.remove();
  });

  it("reports each line on its own, with and without Node's types, and leaves the overlay out", async () => {
    const [file] = await tsconfigDiagnostics({ packageDir: "pkg" }).produce({ repoRoot: fixture.root });
    const captured = JSON.parse(file?.content ?? "") as CapturedDiagnostics;

    expect(file?.path).toBe("pkg/docs/captures/diagnostics.json");
    expect(captured.code).toEqual(["process.version", "name.length"]);
    expect(
      captured.runs.map((run) => ({
        ...run,
        lines: run.lines.map((diagnostics) => diagnostics.map((diagnostic) => diagnostic.code)),
      })),
    ).toEqual([
      { preset: "base", node: false, lines: [["TS2591"], []] },
      { preset: "base", node: true, lines: [[], []] },
    ]);
  }, 30_000);
});
