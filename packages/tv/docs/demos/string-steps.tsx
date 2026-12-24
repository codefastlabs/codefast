import { cx, tv } from "@codefast/tv";
import { useState } from "react";

import { ChoiceGroup, PropSwitch } from "./choice-group";

const SIZES = ["md", "lg"] as const;

const base = "rounded-md px-4 text-sm";
const sizes = { md: "h-9", lg: "h-11 px-6 text-base" };
const wide = "w-full";
const wideAndLarge = "px-8 font-semibold";
const callerClasses = "h-12";

const button = tv({
  base,
  variants: { size: sizes, wide: { true: wide } },
  compoundVariants: [{ size: "lg", wide: true, className: wideAndLarge }],
  defaultVariants: { size: "md" },
});

/**
 * One call taken apart: the classes each step adds, and the ones a later step takes out again.
 */
export default function StringSteps() {
  const [size, setSize] = useState<(typeof SIZES)[number]>("lg");
  const [isWide, setIsWide] = useState(true);
  const [hasCallerClasses, setHasCallerClasses] = useState(false);
  const className = hasCallerClasses ? callerClasses : undefined;
  const result = button({ className, size, wide: isWide });
  const kept = new Set(result.split(" "));
  const steps = [
    { classes: base, label: "base" },
    { classes: cx(sizes[size], isWide && wide), label: "variants" },
    { classes: cx(isWide && size === "lg" && wideAndLarge), label: "compoundVariants" },
    { classes: cx(className), label: "className" },
  ];

  return (
    <div className="flex w-160 max-w-full flex-col gap-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <ChoiceGroup inline label="size" options={SIZES} value={size} onChange={setSize} />
        <PropSwitch checked={isWide} label="wide" onChange={setIsWide} />
        <PropSwitch checked={hasCallerClasses} label={`className="${callerClasses}"`} onChange={setHasCallerClasses} />
      </div>
      <dl className="m-0 flex flex-col rounded-lg bg-background ring-1 ring-border">
        {steps.map(({ classes, label }) => (
          <div
            className="grid gap-x-3 border-t border-border px-3 py-2 first:border-t-0 sm:grid-cols-[10rem_minmax(0,1fr)]"
            key={label}
          >
            <dt className="font-mono text-xs leading-6 text-muted-foreground">{label}</dt>
            <dd className="m-0 flex min-h-6 min-w-0 flex-wrap gap-x-[0.6em] font-mono text-sm leading-6">
              {classes === "" && <span className="font-sans text-muted-foreground">Nothing</span>}
              {classes.split(" ").map((word) =>
                word === "" || kept.has(word) ? (
                  <span key={word}>{word}</span>
                ) : (
                  <del className="text-muted-foreground" key={word}>
                    {word}
                  </del>
                ),
              )}
            </dd>
          </div>
        ))}
        <div className="grid gap-x-3 border-t border-border px-3 py-2 sm:grid-cols-[10rem_minmax(0,1fr)]">
          <dt className="text-xs leading-6 font-medium">What you get</dt>
          <dd className="m-0 min-w-0 font-mono text-sm leading-6">
            <output>{result}</output>
          </dd>
        </div>
      </dl>
    </div>
  );
}
