#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { runCli } from "@codefast/cli";

import type { CaptureRuns } from "#cli-reference";
import type { CommandCapture } from "#model";

// Runs each cli capture in this process, one after another, catching what each prints on either stream in order.
const [inputFile, resultFile] = process.argv.slice(2);

if (inputFile === undefined || resultFile === undefined) {
  throw new Error("cli-capture-runner: expected an input and a result file");
}

const { files, root, runs } = JSON.parse(readFileSync(inputFile, "utf8")) as CaptureRuns;
const projectFiles = Object.fromEntries(
  Object.entries(files).map(([file, content]) => [path.posix.join(root, file), content]),
);
const captures: Array<CommandCapture> = [];
const stdoutWrite = process.stdout.write.bind(process.stdout);
const stderrWrite = process.stderr.write.bind(process.stderr);

for (const args of runs) {
  let output = "";
  const write = (chunk: string | Uint8Array): boolean => {
    output += typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8");

    return true;
  };

  process.exitCode = undefined;
  process.stdout.write = write;
  process.stderr.write = write;

  let exitCode: number;

  try {
    exitCode = await runCli(["node", "codefast", ...args], { clock: () => 0, cwd: root, files: projectFiles });
  } finally {
    process.stdout.write = stdoutWrite;
    process.stderr.write = stderrWrite;
  }

  captures.push({ args, exitCode, output });
}

process.exitCode = 0;
writeFileSync(resultFile, JSON.stringify(captures));
