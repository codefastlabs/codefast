import type { VariantProps } from "@codefast/tv";
import { cx } from "@codefast/tv";
import type { JSX } from "react";
import { useState } from "react";

import { button } from "./button";
import { ChoiceGroup } from "./choice-group";

type Variant = NonNullable<VariantProps<typeof button>["variant"]>;
type Size = NonNullable<VariantProps<typeof button>["size"]>;

const VARIANTS: ReadonlyArray<Variant> = ["primary", "outline"];
const SIZES: ReadonlyArray<Size> = ["sm", "md", "lg"];

function words(classes: string): ReadonlyArray<string> {
  return classes.split(" ").filter((word) => word !== "");
}

function Trace({
  classes,
  className,
  label,
}: {
  readonly classes: string;
  readonly className?: string | undefined;
  readonly label: string;
}): JSX.Element {
  return (
    <>
      <dt className={className ?? "text-xs text-muted-foreground"}>{label}</dt>
      <dd className={`m-0 flex flex-wrap gap-x-[0.6em] font-mono ${className ?? "text-muted-foreground"}`}>
        {words(classes).map((word) => (
          <span className="whitespace-nowrap" key={word}>
            {word}
          </span>
        ))}
      </dd>
    </>
  );
}

/**
 * The quick-start button, called live: pick its props and read the string it returns, each part traced to its source.
 */
export default function PropsInClassesOut(): JSX.Element {
  const [variant, setVariant] = useState<Variant>("primary");
  const [size, setSize] = useState<Size>("md");
  const props = [
    ...(variant === "primary" ? [] : [`variant: "${variant}"`]),
    ...(size === "md" ? [] : [`size: "${size}"`]),
  ];

  return (
    <div className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6">
      <div className="flex flex-wrap gap-x-8 gap-y-4">
        <ChoiceGroup label="variant" options={VARIANTS} value={variant} onChange={setVariant} />
        <ChoiceGroup label="size" options={SIZES} value={size} onChange={setSize} />
      </div>
      <div className="flex flex-wrap items-stretch gap-6">
        <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-2">
          <code className="font-mono text-sm">
            {props.length === 0 ? "button()" : `button({ ${props.join(", ")} })`}
          </code>
          <dl
            aria-label="Returned class string, by source"
            className="m-0 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-lg bg-muted p-4 text-sm leading-6 max-md:grid-cols-1"
          >
            <Trace classes={cx(button.config.base)} label="base" />
            <Trace
              classes={cx(button.config.variants?.variant?.[variant])}
              className="font-semibold text-primary underline underline-offset-4"
              label={`variant: ${variant}`}
            />
            <Trace
              classes={cx(button.config.variants?.size?.[size])}
              className="font-semibold text-success underline decoration-dashed underline-offset-4"
              label={`size: ${size}`}
            />
          </dl>
        </div>
        <div className="flex min-h-30 flex-[1_1_240px] items-center justify-center rounded-lg bg-muted/50">
          {/* What the string draws; the trace beside it already says it in text. */}
          <span aria-hidden className={button({ size, variant })}>
            Continue
          </span>
        </div>
      </div>
    </div>
  );
}
