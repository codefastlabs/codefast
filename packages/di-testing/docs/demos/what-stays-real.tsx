import type { JSX, ReactNode } from "react";
import { useId, useState } from "react";

type Mode = "exposed" | "mocked";

const MODES: ReadonlyArray<readonly [Mode, string]> = [
  ["mocked", "Mocked"],
  ["exposed", "Exposed"],
];

const EXPLANATIONS: Readonly<Record<Mode, string>> = {
  exposed:
    "DiscountPolicy is exposed too, so the whole pricing subtree is real: 100 less 10% is 90, and 10% tax on 90 makes 99.",
  mocked:
    "DiscountPolicy is mocked and its off() returns 50; the real PricingService adds the stubbed 10% tax, so the total is 55. The gateway is an auto-mock the test asserts on.",
};

/** The shell's caption chip, so this caption reads as the shell's "From … · region …" captions on the same page. */
const CAPTION_CODE_CLASS = "rounded-sm bg-muted px-1 font-mono";

const NODE_CLASS = "flex min-w-0 flex-col gap-0.5 rounded-lg px-3 py-2 text-center ring-1";
const REAL_RING = "bg-card ring-primary/50";
const MOCK_RING = "bg-muted ring-foreground/10";

function Node({ name, note, real }: { readonly name: string; readonly note: string; readonly real: boolean }) {
  return (
    <div className={`${NODE_CLASS} ${real ? REAL_RING : MOCK_RING}`}>
      <span className="truncate font-mono text-sm font-medium">{name}</span>
      <span className={`text-xs font-medium ${real ? "text-primary" : "text-muted-foreground"}`}>{note}</span>
    </div>
  );
}

/**
 * The sociable bed's one choice, drawn: whether `DiscountPolicy` stays real, the graph the bed builds for it, and the
 * test that pins the result, from the regions of `sociable-bed.ts`; nothing of the package runs in the page.
 */
export default function WhatStaysReal({
  path,
  regions,
}: {
  readonly path?: string | undefined;
  readonly regions?: Readonly<Record<string, ReactNode>> | undefined;
}): JSX.Element {
  const [mode, setMode] = useState<Mode>("exposed");
  const name = useId();
  const labelId = useId();
  const exposed = mode === "exposed";

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] gap-8 rounded-xl border border-border p-6 max-md:p-4">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2" role="radiogroup" aria-labelledby={labelId}>
            <span className="text-sm font-medium" id={labelId}>
              <span className="font-mono">DiscountPolicy</span> in the sociable bed
            </span>
            <div className="inline-flex w-fit rounded-md bg-muted p-0.5">
              {MODES.map(([value, label]) => (
                <label
                  className="relative flex min-h-9 cursor-pointer items-center rounded-[5px] px-3 text-sm text-muted-foreground has-checked:bg-background has-checked:text-foreground has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-ring max-md:min-h-11"
                  key={value}
                >
                  <input
                    checked={value === mode}
                    className="sr-only"
                    name={name}
                    type="radio"
                    value={value}
                    onChange={() => {
                      setMode(value);
                    }}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
          <figure className="m-0 flex flex-col items-center py-2">
            <figcaption className="sr-only">
              {`CheckoutService real; PricingService exposed and real; DiscountPolicy ${exposed ? "exposed and real" : "mocked"}; TaxPolicyToken mocked at a rate of 0.1; PaymentGatewayToken and LoggerToken auto-mocked`}
            </figcaption>
            <div aria-hidden className="flex w-full flex-col items-center">
              <div className="w-full max-w-[240px]">
                <Node name="CheckoutService" note="unit under test · real" real />
              </div>
              <div className="h-5 w-px bg-border" />
              <div className="w-full max-w-[240px]">
                <Node name="PricingService" note="class · exposed · real" real />
              </div>
              <div className="h-3 w-px bg-border" />
              <div className="h-2 w-1/2 max-w-[186px] border border-b-0 border-border" />
              <div className="grid w-full max-w-[360px] grid-cols-2 gap-3">
                <Node
                  name="DiscountPolicy"
                  note={exposed ? "class · exposed · real" : "class · mocked, off() stubbed to 50"}
                  real={exposed}
                />
                <Node name="TaxPolicyToken" note="token · mocked, rate 0.1" real={false} />
              </div>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                PaymentGatewayToken and LoggerToken: auto-mocked
              </p>
            </div>
          </figure>
        </div>
        <div className="flex min-w-0 flex-col gap-3 *:data-[slot=code-block]:my-0">
          {regions?.[mode]}
          <output className="text-sm text-muted-foreground">{EXPLANATIONS[mode]}</output>
        </div>
      </div>
      {path === undefined ? null : (
        <p className="text-xs text-muted-foreground">
          From <code className={CAPTION_CODE_CLASS}>{path}</code> · region{" "}
          <code className={CAPTION_CODE_CLASS}>{mode}</code>
        </p>
      )}
    </div>
  );
}
