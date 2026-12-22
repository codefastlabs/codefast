import { writeRepoFixture } from "#tests/support/repo-fixture";
import type { RepoFixture } from "#tests/support/repo-fixture";
import { parseDiagnostics, readPresets } from "#tsconfig-presets";

describe("readPresets", () => {
  let fixture: RepoFixture | undefined;

  afterEach(() => {
    fixture?.remove();
    fixture = undefined;
  });

  function writePackage(presets: Readonly<Record<string, unknown>>): string {
    fixture = writeRepoFixture({
      "pkg/package.json": JSON.stringify({
        exports: Object.fromEntries(Object.keys(presets).map((file) => [`./${file}`, `./${file}`])),
      }),
      ...Object.fromEntries(Object.entries(presets).map(([file, preset]) => [`pkg/${file}`, JSON.stringify(preset)])),
    });

    return fixture.root;
  }

  it("resolves each option to the nearest file that sets it", () => {
    const root = writePackage({
      "base.json": { compilerOptions: { strict: true, lib: ["DOM"] }, display: "Base" },
      "library.json": { compilerOptions: { lib: ["ES2025"] }, display: "Library", extends: "./base.json" },
    });

    expect(readPresets(root, "pkg").presets[1]).toEqual({
      name: "library",
      file: "library.json",
      source: "pkg/library.json",
      description: "Library",
      extends: "base.json",
      own: [{ name: "lib", value: ["ES2025"] }],
      resolved: [
        { name: "lib", setIn: "library.json", value: ["ES2025"] },
        { name: "strict", setIn: "base.json", value: true },
      ],
    });
  });

  it("puts a build overlay last and resolves it over the preset it is named after", () => {
    const root = writePackage({
      "library-build.json": { compilerOptions: { noEmit: false }, display: "Build" },
      "library.json": { compilerOptions: { noEmit: true, strict: true }, display: "Library" },
    });
    const { presets } = readPresets(root, "pkg");

    expect(presets.map((preset) => preset.name)).toEqual(["library", "library-build"]);
    expect(presets[1]).toMatchObject({
      overlays: "library.json",
      resolved: [
        { name: "noEmit", setIn: "library-build.json", value: false },
        { name: "strict", setIn: "library.json", value: true },
      ],
    });
  });

  it("rejects a preset that does not describe itself", () => {
    const root = writePackage({ "base.json": { compilerOptions: {} } });

    expect(() => readPresets(root, "pkg")).toThrow('base.json has no "display"');
  });

  it("rejects a preset that extends a file the package does not export", () => {
    const root = writePackage({ "react.json": { display: "React", extends: "./base.json" } });

    expect(() => readPresets(root, "pkg")).toThrow("base.json is extended but not exported");
  });
});

describe("parseDiagnostics", () => {
  it("reads a diagnostic with and without a position", () => {
    expect(
      parseDiagnostics(
        "error TS2318: Cannot find global type 'Disposable'.\nsrc/example.tsx(2,1): error TS2584: Cannot find name 'document'.\n",
      ),
    ).toEqual([
      { code: "TS2318", message: "Cannot find global type 'Disposable'." },
      { code: "TS2584", message: "Cannot find name 'document'." },
    ]);
  });

  it("reads a line in time that grows with its length", () => {
    // A line separator inside the line fails the match at its end, which makes a pattern that can backtrack do so.
    const line = `error TS9: ${"a(9,9): error TS9: a".repeat(20_000)}\u2028!`;
    const started = performance.now();

    parseDiagnostics(line);

    expect(performance.now() - started).toBeLessThan(1000);
  });

  it("skips the indented lines that explain a diagnostic", () => {
    expect(parseDiagnostics("a.ts(1,1): error TS1: One.\n  Because of two.\n")).toEqual([
      { code: "TS1", message: "One." },
    ]);
  });
});
