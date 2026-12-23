import type { JSX, ReactNode } from "react";
import { useId, useState } from "react";

import packageJson from "../../package.json" with { type: "json" };
import assertions from "../captures/audit-assertions.json" with { type: "json" };
import links from "../captures/audit-links.json" with { type: "json" };
import unknown from "../captures/audit-lnks.json" with { type: "json" };
import exportsCheck from "../captures/exports-generate-check.json" with { type: "json" };
import sinceDryRun from "../captures/since-stamp-dry-run.json" with { type: "json" };
import { ScrollRegion } from "./scroll-region";

interface Run {
  readonly capture: { readonly args: ReadonlyArray<string>; readonly exitCode: number; readonly output: string };
  /** What the run shows about every command, beside the output. */
  readonly explain: string;
}

const RUNS: ReadonlyArray<Run> = [
  {
    capture: links,
    explain: "Exit 1: the run finished and the code needs fixing. A finding's text is what an allowlist entry matches.",
  },
  {
    capture: assertions,
    explain: "A kept assertion needs a directive that says why; a directive with no reason is itself a finding.",
  },
  {
    capture: sinceDryRun,
    explain:
      "A writing command reports one row per package: ✎ changed, ✓ unchanged, ○ skipped, ✗ failed. The version is the package's own.",
  },
  {
    capture: exportsCheck,
    explain:
      "--check writes nothing and fails when a write would change a manifest: the CI gate for a module added without a rerun.",
  },
  {
    capture: unknown,
    explain:
      "Exit 2: the run could not happen, such as an unknown command, invalid config or a missing target. The invocation needs fixing, not the code.",
  },
];

const MARKS: Readonly<Record<string, { readonly label: string; readonly tone: string }>> = {
  "✓": { label: "Unchanged:", tone: "text-success" },
  "✗": { label: "Failed:", tone: "text-destructive" },
  "✎": { label: "Changed:", tone: "text-muted-foreground" },
  "○": { label: "Skipped:", tone: "text-muted-foreground" },
};

// A summary line names its command (`✓ since:stamp: …`); on it, ✓ means the run passed, not a package left unchanged.
const SUMMARY = /^[✓✗] [a-z-]+(?::[a-z-]+)?: /;

function Line({ line }: { readonly line: string }): ReactNode {
  const marked = /^(\s*)([✓✗✎○])( .*)$/.exec(line);

  if (marked === null) {
    return line === "" ? " " : line;
  }

  const [, indent = "", mark = "", rest = ""] = marked;
  const meaning =
    mark === "✓" && SUMMARY.test(line.trimStart()) ? { label: "Passed:", tone: "text-success" } : MARKS[mark];

  return (
    <>
      {indent}
      <span className={meaning?.tone}>
        <span aria-hidden>{mark}</span>
        <span className="sr-only">{meaning?.label}</span>
      </span>
      {rest}
    </>
  );
}

/**
 * One report, whatever you run: pick a command and read what it printed over the sample project, with its exit code.
 */
export default function CommandRuns(): JSX.Element {
  const [picked, setPicked] = useState(0);
  const name = useId();
  const run = RUNS[picked] ?? RUNS[0]!;
  const command = run.capture.args.join(" ");
  const lines = run.capture.output.replace(/^\n|\n$/g, "").split("\n");

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6">
        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className="sr-only">Command</legend>
          <div className="-m-1 flex overflow-x-auto p-1">
            <div className="flex w-max gap-2 md:w-auto md:flex-wrap">
              {RUNS.map((candidate, index) => {
                const label = candidate.capture.args.join(" ");

                return (
                  <label
                    className="hit-area relative flex h-8 cursor-pointer items-center rounded-lg px-2.5 font-mono text-sm font-medium whitespace-nowrap [--hit-area-reach:0.25rem] hover:bg-muted/50 has-checked:bg-muted has-focus-visible:outline-2 has-focus-visible:outline-ring"
                    key={label}
                  >
                    <input
                      checked={index === picked}
                      className="sr-only"
                      name={name}
                      type="radio"
                      value={label}
                      onChange={() => {
                        setPicked(index);
                      }}
                    />
                    {label}
                  </label>
                );
              })}
            </div>
          </div>
        </fieldset>
        <figure className="m-0 overflow-hidden rounded-xl border border-border bg-muted/50">
          <figcaption className="flex min-h-10 items-center justify-between gap-2 border-b border-border py-1 ps-3 pe-2 text-xs text-muted-foreground">
            <span className="font-mono">acme-kit</span>
            <span className="rounded-md border border-border px-1.5 py-0.5 font-medium text-foreground">
              exit {run.capture.exitCode}
            </span>
          </figcaption>
          <ScrollRegion
            aria-label="Command output"
            as="pre"
            className="p-4 font-mono text-sm leading-6 wrap-anywhere whitespace-pre-wrap"
            role="log"
          >
            <code>
              <span className="block min-h-6">
                <span aria-hidden className="text-muted-foreground select-none">
                  ${" "}
                </span>
                codefast {command}
              </span>
              {lines.map((line, index) => (
                <span className="block min-h-6" key={index}>
                  <Line line={line} />
                </span>
              ))}
            </code>
          </ScrollRegion>
        </figure>
        <p className="m-0 text-sm text-muted-foreground">{run.explain}</p>
      </div>
      <p className="text-xs text-muted-foreground">
        Captured from a one-package sample project by docs-capture · @codefast/cli {packageJson.version} · elapsed time
        fixed for the capture
      </p>
    </div>
  );
}
