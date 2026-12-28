import type { VariantProps } from "@codefast/tv";
import type { JSX, ReactNode } from "react";
import { useState } from "react";

import { card } from "./card";
import { ChoiceGroup, PropSwitch } from "./choice-group";

type Size = NonNullable<VariantProps<typeof card>["size"]>;

const SIZES: ReadonlyArray<Size> = ["md", "sm"];

const OVERRIDE = "pt-2";

function callOf(size: Size, elevated: boolean): string {
  const args = [...(size === "md" ? [] : [`size: "${size}"`]), ...(elevated ? ["elevated: true"] : [])];

  return `const { base, header, title, body } = card(${args.length === 0 ? "" : `{ ${args.join(", ")} }`});`;
}

/**
 * The card's slot functions, called live: each prop's effect on every part, and a caller's class winning in one.
 */
export default function CardSlots({
  source,
  version,
}: {
  readonly source?: ReactNode;
  readonly version: string;
}): JSX.Element {
  const [size, setSize] = useState<Size>("sm");
  const [elevated, setElevated] = useState(true);
  const [override, setOverride] = useState(false);
  const slots = card({ elevated, size });
  const rows = [
    ["base", slots.base()],
    ["header", slots.header()],
    ["title", slots.title()],
    ["body", override ? slots.body({ className: OVERRIDE }) : slots.body()],
  ] as const;
  const note = override
    ? `The caller’s ${OVERRIDE} replaces the slot’s own padding-top in body, while the rest of the slot stays.`
    : size === "md"
      ? "The default size adds nothing, so each slot keeps its base classes."
      : `size ${size} replaces each slot’s conflicting padding and text size; the class it replaces is dropped.`;

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex min-w-0 flex-col gap-2 p-6">
          {source}
          <code className="grid font-mono text-sm *:col-start-1 *:row-start-1">
            {/* The longest call, unseen: the line keeps its height, so the controls below it on a phone stay in place. */}
            <span aria-hidden className="invisible">
              {callOf("sm", true)}
            </span>
            <span>{callOf(size, elevated)}</span>
          </code>
        </div>
        <div className="flex min-w-0 flex-col gap-4 border-border p-6 md:border-s">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <ChoiceGroup inline label="size" options={SIZES} value={size} onChange={setSize} />
            <PropSwitch checked={elevated} label="elevated" onChange={setElevated} />
            <PropSwitch checked={override} label={`body({ className: "${OVERRIDE}" })`} onChange={setOverride} />
          </div>
          <dl className="m-0 flex flex-col rounded-lg bg-background ring-1 ring-border">
            {rows.map(([slot, classes]) => (
              <div
                className="grid grid-cols-[64px_minmax(0,1fr)] gap-3 border-t border-border px-3 py-2 first:border-t-0"
                key={slot}
              >
                <dt className="pt-0.5 font-mono text-xs text-muted-foreground">{slot}()</dt>
                <dd className="m-0 flex min-w-0 flex-wrap gap-x-[0.6em] font-mono text-sm">
                  {classes.split(" ").map((word) => (
                    <span className="whitespace-nowrap" key={word}>
                      {word}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
          <output className="text-sm text-muted-foreground">{note}</output>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Runs @codefast/tv {version} in the browser; each string is what that call returns.
      </p>
    </div>
  );
}
