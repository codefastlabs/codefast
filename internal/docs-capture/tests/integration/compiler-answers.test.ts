import { compilerAnswers } from "#compiler-answers";
import type { CompilerAnswers } from "#compiler-answers";
import { writeRepoFixture } from "#tests/support/repo-fixture";
import type { RepoFixture } from "#tests/support/repo-fixture";

const TARGET = compilerAnswers({ name: "answers", output: "answers.json", packageDir: "pkg", source: "docs/size.ts" });

const SHARED = ["// #region right wrong", 'import { size } from "pkg";', "// #endregion"];

let fixture: RepoFixture;

function write(lines: ReadonlyArray<string>, library = "export const size: number = 1;"): void {
  fixture = writeRepoFixture({
    "pkg/docs/size.ts": lines.join("\n"),
    "pkg/index.ts": library,
    "pkg/package.json": JSON.stringify({ exports: "./index.ts", name: "pkg", type: "module" }),
    "pkg/tsconfig.json": JSON.stringify({
      compilerOptions: { module: "ESNext", moduleResolution: "bundler", strict: true, target: "ES2025" },
    }),
  });
}

describe("compilerAnswers", () => {
  afterEach(() => {
    fixture.remove();
  });

  it("gives each region its own answer, at the lines of the region", async () => {
    write([
      "// A note that no page shows.",
      ...SHARED,
      "{",
      "  // #region right",
      "  const shown: number = size;",
      "  // #endregion",
      "}",
      "{",
      "  // @ts-expect-error -- a number is no string",
      "  // #region wrong",
      "  const shown: string = size;",
      "  // #endregion",
      "}",
    ]);

    const [file] = await TARGET.produce({ repoRoot: fixture.root });
    const { answers } = JSON.parse(file?.content ?? "") as CompilerAnswers;

    expect(file?.path).toBe("pkg/answers.json");
    expect(answers).toEqual([
      { output: "", region: "right" },
      { output: "size.ts(3,7): error TS2322: Type 'number' is not assignable to type 'string'.", region: "wrong" },
    ]);
  }, 30_000);

  it("refuses to show an error of another file than the region's", async () => {
    write(SHARED, 'export const size: number = "one";');

    await expect(TARGET.produce({ repoRoot: fixture.root })).rejects.toThrow("outside size.ts");
  }, 30_000);

  it("refuses a file that marks no region", async () => {
    write(["export {};"]);

    await expect(TARGET.produce({ repoRoot: fixture.root })).rejects.toThrow("marks no region");
  });
});
