import type { JSX, ReactNode } from "react";
import { useState } from "react";

import captured from "../captures/ask-compiler.json" with { type: "json" };
import { ChoiceGroup } from "./choice-group";
import { ScrollRegion } from "./scroll-region";

type Listed = "ClockToken" | "LoggerToken" | "nothing";

const LISTED: ReadonlyArray<Listed> = ["LoggerToken", "ClockToken", "nothing"];

const REASONS: Readonly<Record<Listed, string>> = {
  ClockToken: "The list hands over a Clock where the constructor takes a Logger.",
  LoggerToken: "The token stands for a Logger, and the constructor takes one.",
  nothing: "The constructor takes a Logger, and the list names nothing to pass.",
};

function Verdict({ compiles, reason }: { readonly compiles: boolean; readonly reason: string }): JSX.Element {
  return (
    <output className="flex gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-sm">
      <svg
        aria-hidden
        className={`mt-0.5 size-4 flex-none ${compiles ? "text-success" : "text-destructive"}`}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <circle cx="12" cy="12" r="10" />
        <path d={compiles ? "m9 12 2 2 4-4" : "M12 8v4M12 16h.01"} />
      </svg>
      <span className={`flex min-w-0 flex-col gap-0.5 ${compiles ? "" : "text-destructive"}`}>
        <span className="font-medium">{compiles ? "Compiles" : "Does not compile"}</span>
        <span className={compiles ? "text-muted-foreground" : undefined}>{reason}</span>
      </span>
    </output>
  );
}

/** What `tsc` printed, whose last line says why it refused. */
function Printed({ output }: { readonly output: string }): JSX.Element {
  const lines = output.split("\n");
  const why = lines.pop();

  return (
    <figure className="m-0 overflow-hidden rounded-xl border border-border bg-muted/50">
      <ScrollRegion
        aria-label="What tsc prints"
        as="pre"
        className="m-0 rounded-[inherit] p-4 font-mono text-sm leading-6 wrap-anywhere whitespace-pre-wrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <code>
          {"$ tsc --noEmit\n"}
          {output === "" ? (
            <span className="text-muted-foreground">(no output)</span>
          ) : (
            <>
              <span className="text-muted-foreground">{lines.map((line) => `${line}\n`).join("")}</span>
              <span className="font-semibold">{why}</span>
            </>
          )}
        </code>
      </ScrollRegion>
    </figure>
  );
}

/**
 * One service whose dependency list names the right token, the wrong one or none, and what `tsc` printed for that very
 * file when `docs-capture` ran it. Nothing compiles in the page.
 */
export default function AskCompiler({
  regions,
}: {
  readonly regions?: Readonly<Record<string, ReactNode>> | undefined;
}): JSX.Element {
  const [listed, setListed] = useState<Listed>("ClockToken");
  const output = captured.answers.find((answer) => answer.region === listed)?.output;

  return (
    <div className="flex flex-col gap-2">
      <div className="grid overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10 min-[1200px]:grid-cols-2">
        <div className="min-w-0 p-6">{regions?.[listed]}</div>
        <div className="flex min-w-0 flex-col gap-3 border-border p-6 max-[1200px]:border-t min-[1200px]:border-s">
          <ChoiceGroup
            label="What does the list name?"
            options={LISTED}
            value={listed}
            words={["nothing"]}
            onChange={setListed}
          />
          {output === undefined ? null : (
            <>
              <Verdict compiles={output === ""} reason={REASONS[listed]} />
              <Printed output={output} />
            </>
          )}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Every answer is what TypeScript {captured.typescript} gave for this file.
      </p>
    </div>
  );
}
