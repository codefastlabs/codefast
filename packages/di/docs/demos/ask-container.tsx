import type { JSX, ReactNode } from "react";
import { useId, useState } from "react";

import packageJson from "../../package.json" with { type: "json" };
import answers from "../captures/ask-why.json" with { type: "json" };
import { ScrollRegion } from "./scroll-region";

type Asker = "CheckoutService" | "PaymentGateway";
type Scope = "scoped" | "singleton";

const ASKERS: ReadonlyArray<Asker> = ["PaymentGateway", "CheckoutService"];
const SCOPES: ReadonlyArray<Scope> = ["scoped", "singleton"];

const LOGGER_NOTES = ["plain", "audit"];

const EXPLANATIONS: Readonly<Record<Asker, string>> = {
  CheckoutService:
    "The audit logger’s when() refuses a parent that is not PaymentGateway, so the plain logger is the only candidate left.",
  PaymentGateway:
    "Both bindings are eligible, and the only one with a when() beats the default: PaymentGateway gets the audit logger.",
};

const CODE = "rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.875em]";
/** The shell's caption chip, so this caption reads as the shell's "From … · region …" captions on the same page. */
const CAPTION_CODE = "rounded-sm bg-muted px-1 font-mono";

function ChoiceGroup<Value extends string>({
  label,
  onChange,
  options,
  value,
}: {
  readonly label: string;
  readonly onChange: (value: Value) => void;
  readonly options: ReadonlyArray<Value>;
  readonly value: Value;
}): JSX.Element {
  const name = useId();
  const labelId = useId();

  return (
    <div aria-labelledby={labelId} className="flex flex-wrap items-center justify-between gap-2" role="radiogroup">
      <span className="text-sm font-medium" id={labelId}>
        {label}
      </span>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            className="hit-area relative flex h-8 cursor-pointer items-center rounded-lg px-2.5 font-mono text-sm font-medium whitespace-nowrap [--hit-area-reach:0.25rem] hover:bg-muted/50 has-checked:bg-muted has-focus-visible:outline-2 has-focus-visible:outline-ring"
            key={option}
          >
            <input
              checked={option === value}
              className="sr-only"
              name={name}
              type="radio"
              value={option}
              onChange={() => {
                onChange(option);
              }}
            />
            {option}
          </label>
        ))}
      </div>
    </div>
  );
}

type Tone = "plain" | "selected" | "violation";

const EDGE_CLASS: Readonly<Record<Tone, string>> = {
  plain: "stroke-border stroke-[1.5]",
  selected: "stroke-primary stroke-3",
  violation: "stroke-destructive stroke-3",
};

const NODE_CLASS: Readonly<Record<Tone, string>> = {
  plain: "stroke-border stroke-1",
  selected: "stroke-primary stroke-2",
  violation: "stroke-destructive stroke-2",
};

function GraphNode({
  name,
  note,
  tone = "plain",
  width = 190,
  x,
  y,
}: {
  readonly name: string;
  readonly note: string;
  readonly tone?: Tone | undefined;
  readonly width?: number | undefined;
  readonly x: number;
  readonly y: number;
}): JSX.Element {
  const center = x + width / 2;

  return (
    <g className="font-mono" textAnchor="middle">
      <rect className={`fill-card ${NODE_CLASS[tone]}`} height="52" rx="8" width={width} x={x} y={y} />
      <text className="fill-foreground text-[14px] font-semibold" x={center} y={y + 22}>
        {name}
      </text>
      <text className="fill-muted-foreground text-[12px]" x={center} y={y + 40}>
        {note}
      </text>
    </g>
  );
}

/** The graph `ask-why.ts` binds, with the logger the asking service gets and the dependency `validate()` refuses. */
function Graph({
  asker,
  scope,
  violated,
}: {
  readonly asker: Asker;
  readonly scope: Scope;
  readonly violated: boolean;
}): JSX.Element {
  const fromPayments = asker === "PaymentGateway";
  const paymentsTone = fromPayments ? "selected" : "plain";
  const checkoutTone = fromPayments ? "plain" : "selected";
  const violationTone = violated ? "violation" : "plain";

  return (
    <figure className="m-0 max-md:hidden">
      <figcaption className="sr-only">
        {`Dependency graph. CheckoutService (${scope}) depends on PaymentGateway, OrderRepository and shop:Logger #1; PaymentGateway depends on shop:Logger #2; OrderRepository depends on shop:RequestContext.`}
      </figcaption>
      <svg aria-hidden className="h-auto w-full max-w-[580px]" viewBox="0 0 580 334">
        <line className={EDGE_CLASS.plain} x1="290" x2="115" y1="62" y2="140" />
        <line className={EDGE_CLASS[violationTone]} x1="290" x2="465" y1="62" y2="140" />
        <line className={EDGE_CLASS[checkoutTone]} x1="290" x2="290" y1="62" y2="270" />
        <line className={EDGE_CLASS[paymentsTone]} x1="115" x2="115" y1="192" y2="270" />
        <line className={EDGE_CLASS.plain} x1="465" x2="465" y1="192" y2="270" />
        <GraphNode name="CheckoutService" note={scope} tone={violated ? "violation" : checkoutTone} x={195} y={10} />
        <GraphNode name="PaymentGateway" note="singleton" tone={paymentsTone} x={20} y={140} />
        <GraphNode name="OrderRepository" note="scoped" tone={violationTone} x={370} y={140} />
        <GraphNode name="shop:Logger #2" note="PaymentGateway only" tone={paymentsTone} x={20} y={270} />
        <GraphNode name="shop:Logger #1" note="constant" tone={checkoutTone} width={140} x={220} y={270} />
        <GraphNode name="shop:RequestContext" note="constant" x={370} y={270} />
      </svg>
    </figure>
  );
}

function LoggerAnswer({ asker }: { readonly asker: Asker }): JSX.Element | null {
  const answer = answers.explain.find((candidate) => candidate.asker === asker);

  if (answer === undefined) {
    return null;
  }

  const selected = answer.candidates.findIndex((candidate) => candidate.selected);
  const result = [
    `// outcome   "${answer.outcome}"`,
    `// rule      "${answer.rule}"`,
    ...answer.candidates.map(
      (candidate, index) => `// #${String(index + 1)}        ${candidate.kind} · ${candidate.verdict}`,
    ),
    `// selected  #${String(selected + 1)}`,
  ].join("\n");

  return (
    <>
      <figure className="m-0 overflow-hidden rounded-xl border border-border bg-muted/50">
        <ScrollRegion
          aria-label="explain() call and its result, scrollable"
          as="pre"
          className="m-0 overflow-x-auto p-4 font-mono text-sm leading-6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          <code>
            {"explain(container, LoggerToken, {\n  ancestors: ["}
            <span className="font-medium text-primary">{asker}</span>
            {"],\n});\n"}
            <span className="text-muted-foreground">{result}</span>
          </code>
        </ScrollRegion>
      </figure>
      <output className="flex flex-col gap-3 text-sm">
        <span className="font-mono md:hidden">
          {`${asker} → shop:Logger #${String(selected + 1)} (${LOGGER_NOTES[selected] ?? ""})`}
        </span>
        <span>{EXPLANATIONS[asker]}</span>
      </output>
    </>
  );
}

function Verdict({ violation }: { readonly violation: { readonly message: string; readonly name: string } | null }) {
  return (
    <output className="flex gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-sm">
      <svg
        aria-hidden
        className={`mt-0.5 size-4 flex-none ${violation === null ? "text-success" : "text-destructive"}`}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <circle cx="12" cy="12" r="10" />
        <path d={violation === null ? "m9 12 2 2 4-4" : "M12 8v4M12 16h.01"} />
      </svg>
      {violation === null ? (
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="font-medium">Passes</span>
          <span className="text-muted-foreground">
            A scoped service may depend on another scoped service: both end with the request.
          </span>
        </span>
      ) : (
        <span className="flex min-w-0 flex-col gap-1 text-destructive">
          <span className="font-medium">
            Throws <code className={CODE}>{violation.name}</code>
          </span>
          <span className="font-mono text-xs wrap-anywhere">{violation.message}</span>
          <span>A singleton would keep the first request’s repository for its whole life.</span>
        </span>
      )}
    </output>
  );
}

/**
 * Two questions about the graph `ask-why.ts` binds, each answered by what the library gave when `docs-capture` ran that
 * file: the logger a service gets, and whether `validate()` accepts the graph. No container runs in the page.
 */
export default function AskContainer({
  path,
  regions,
}: {
  readonly path?: string | undefined;
  readonly regions?: Readonly<Record<string, ReactNode>> | undefined;
}): JSX.Element {
  const [asker, setAsker] = useState<Asker>("PaymentGateway");
  const [scope, setScope] = useState<Scope>("singleton");
  const violation = answers.validate.find((answer) => answer.scope === scope)?.violation ?? null;

  return (
    <div className="flex flex-col gap-2">
      <div className="grid overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10 min-[1200px]:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4 p-6 max-md:order-last max-md:p-4">
          <Graph asker={asker} scope={scope} violated={violation !== null} />
          <div className="flex min-w-0 flex-col gap-2">
            <span className="text-sm font-medium">
              The bindings behind <span className="max-md:hidden">the graph</span>
              <span className="md:hidden">these answers</span>
            </span>
            {regions?.[scope]}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-6 border-border p-6 max-md:border-b max-md:p-4 min-[1200px]:border-s md:max-[1200px]:border-t">
          <div className="flex min-w-0 flex-col gap-3">
            <ChoiceGroup label="Which logger does a service get?" options={ASKERS} value={asker} onChange={setAsker} />
            <LoggerAnswer asker={asker} />
          </div>
          <hr className="m-0 border-border" />
          <div className="flex min-w-0 flex-col gap-3">
            <ChoiceGroup label="Is the graph safe to serve?" options={SCOPES} value={scope} onChange={setScope} />
            <p className="m-0 text-xs text-muted-foreground">
              The scope of <code className={CAPTION_CODE}>CheckoutService</code>, then{" "}
              <code className={CAPTION_CODE}>validate(container)</code>.
            </p>
            <Verdict violation={violation} />
          </div>
        </div>
      </div>
      {path === undefined ? null : (
        <p className="text-xs text-muted-foreground">
          Captured from <code className={CAPTION_CODE}>{path}</code> · @codefast/di {packageJson.version}
        </p>
      )}
    </div>
  );
}
