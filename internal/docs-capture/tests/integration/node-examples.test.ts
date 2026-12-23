import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { runCapture } from "#capture";
import {
  listExampleFiles,
  listExamples,
  nodeExamples,
  nodeScript,
  readCapturedExample,
  runExample,
} from "#node-examples";
import { writeRepoFixture } from "#tests/support/repo-fixture";

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const fixtures = path.join(packageDir, "tests/integration/fixtures");
const repoRoot = path.resolve(packageDir, "../..");
const fixturesFromRoot = path.relative(repoRoot, fixtures).split(path.sep).join("/");
const packageFromRoot = path.relative(repoRoot, packageDir).split(path.sep).join("/");

describe("listExamples", () => {
  it("lists numbered folders with an entry, in numeric order", () => {
    expect(listExamples(path.join(fixtures, "ordered"))).toEqual(["01-hello", "02-goodbye"]);
  });
});

describe("runExample", () => {
  it("captures stdout and stderr in the order they were written", async () => {
    await expect(runExample(packageDir, path.join(fixtures, "ordered/01-hello"))).resolves.toBe(
      "hello from stdout\nhello from stderr\nstdout again\n",
    );
  });

  it("fails with the output when the example exits non-zero", async () => {
    await expect(runExample(packageDir, path.join(fixtures, "failing/01-fails"))).rejects.toThrow(
      "01-fails exited with 3:\nabout to fail",
    );
  });
});

describe("nodeExamples", () => {
  it("produces one output file beside each example", async () => {
    const target = nodeExamples({
      examplesDir: `${fixturesFromRoot}/ordered`,
      name: "fixture",
      packageDir: packageFromRoot,
    });

    await expect(target.produce({ repoRoot })).resolves.toEqual([
      {
        content: "hello from stdout\nhello from stderr\nstdout again\n",
        path: `${fixturesFromRoot}/ordered/01-hello/output.txt`,
      },
      { content: "goodbye\n", path: `${fixturesFromRoot}/ordered/02-goodbye/output.txt` },
    ]);
  });

  it("finds an example's output as nondeterministic when two runs differ", async () => {
    const report = await runCapture({
      check: true,
      repoRoot,
      targets: [
        nodeExamples({ examplesDir: `${fixturesFromRoot}/random`, name: "fixture", packageDir: packageFromRoot }),
      ],
    });

    expect(report.problems).toEqual([
      { kind: "nondeterministic", path: `${fixturesFromRoot}/random/01-random/output.txt`, target: "fixture" },
    ]);
  });
});

describe("nodeScript", () => {
  const script = "tests/integration/fixtures/ordered/02-goodbye/main.ts";

  it("produces what the script printed, at the output's path", async () => {
    const target = nodeScript({ name: "fixture", output: "docs/out.txt", packageDir: packageFromRoot, script });

    await expect(target.produce({ repoRoot })).resolves.toEqual([
      { content: "goodbye\n", path: `${packageFromRoot}/docs/out.txt` },
    ]);
  });

  it("owns the output only once it is on disk", () => {
    const missing = nodeScript({ name: "fixture", output: "docs/out.txt", packageDir: packageFromRoot, script });
    const written = nodeScript({ name: "fixture", output: "package.json", packageDir: packageFromRoot, script });

    expect(missing.existing({ repoRoot })).toEqual([]);
    expect(written.existing({ repoRoot })).toEqual([`${packageFromRoot}/package.json`]);
  });
});

describe("listExampleFiles", () => {
  it("lists the entry first, then each folder's own files before its subfolders, and no files that are not code", () => {
    const fixture = writeRepoFixture({
      "21-shop/README.md": "",
      "21-shop/a-first.ts": "",
      "21-shop/composition/modules/app-module.ts": "",
      "21-shop/composition/bootstrap.ts": "",
      "21-shop/domain/Order.ts": "",
      "21-shop/domain/money.ts": "",
      "21-shop/main.ts": "",
      "21-shop/output.txt": "",
    });

    try {
      expect(listExampleFiles(path.join(fixture.root, "21-shop"))).toEqual([
        "main.ts",
        "a-first.ts",
        "composition/bootstrap.ts",
        "composition/modules/app-module.ts",
        "domain/Order.ts",
        "domain/money.ts",
      ]);
    } finally {
      fixture.remove();
    }
  });
});

describe("readCapturedExample", () => {
  it("reads the entry and its output, naming the folder from the display root", () => {
    const fixture = writeRepoFixture({
      "examples/01-hello/main.ts": 'console.log("hi");\n',
      "examples/01-hello/output.txt": "hi\n",
    });

    try {
      expect(readCapturedExample(path.join(fixture.root, "examples"), "01-hello", fixture.root)).toEqual({
        files: [{ path: "main.ts", source: 'console.log("hi");\n' }],
        folder: "examples/01-hello",
        output: "hi\n",
      });
    } finally {
      fixture.remove();
    }
  });

  it("reads every code file of an example that spans folders, the entry first", () => {
    const fixture = writeRepoFixture({
      "examples/02-app/composition/bootstrap.ts": "export async function bootstrap() {}\n",
      "examples/02-app/main.ts": 'import { bootstrap } from "./composition/bootstrap";\n',
      "examples/02-app/output.txt": "\n",
    });

    try {
      expect(readCapturedExample(path.join(fixture.root, "examples"), "02-app", fixture.root).files).toEqual([
        { path: "main.ts", source: 'import { bootstrap } from "./composition/bootstrap";\n' },
        { path: "composition/bootstrap.ts", source: "export async function bootstrap() {}\n" },
      ]);
    } finally {
      fixture.remove();
    }
  });

  it("fails on an example that has no captured output", () => {
    const fixture = writeRepoFixture();

    try {
      mkdirSync(path.join(fixture.root, "examples/01-new"), { recursive: true });
      writeFileSync(path.join(fixture.root, "examples/01-new/main.ts"), "");

      expect(() => readCapturedExample(path.join(fixture.root, "examples"), "01-new", fixture.root)).toThrow(
        "has no captured output",
      );
    } finally {
      fixture.remove();
    }
  });
});
