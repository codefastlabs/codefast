#!/usr/bin/env node
import { existsSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { describeProblems, runCapture } from "#capture";
import { CAPTURE_TARGETS } from "#targets";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { check: { type: "boolean", default: false } },
});

function findRepoRoot(start: string): string {
  let directory = start;

  while (!existsSync(path.join(directory, "pnpm-workspace.yaml"))) {
    const parent = path.dirname(directory);

    if (parent === directory) {
      throw new Error("docs-capture: no pnpm-workspace.yaml above the working directory");
    }

    directory = parent;
  }

  return directory;
}

const unknown = positionals.filter((name) => !CAPTURE_TARGETS.some((target) => target.name === name));

if (unknown.length > 0) {
  console.error(
    `docs-capture: unknown target ${unknown.join(", ")}; known: ${CAPTURE_TARGETS.map((target) => target.name).join(", ")}`,
  );
  process.exit(2);
}

try {
  const targets =
    positionals.length === 0 ? CAPTURE_TARGETS : CAPTURE_TARGETS.filter((target) => positionals.includes(target.name));
  const report = await runCapture({ check: values.check, repoRoot: findRepoRoot(process.cwd()), targets });

  if (report.problems.length > 0) {
    console.error(describeProblems(report.problems));
    if (values.check) {
      console.error("docs-capture --check: run `pnpm docs:capture` and commit the result");
    }

    process.exit(1);
  }

  for (const file of report.updated) {
    console.log(`docs-capture: wrote ${file}`);
  }

  console.log(`docs-capture: ${String(report.current)} up to date, ${String(report.updated.length)} updated`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
