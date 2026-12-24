import { tv } from "@codefast/tv";
import type { ReactNode } from "react";

import { ClassNames } from "./class-names";

const hue: string = "fuchsia";

const badge = tv({ base: "rounded-md border px-3 py-1", variants: { tone: { brand: `bg-${hue}-700` } } });

const price = tv({ base: "text-primary", variants: { size: { huge: "text-huge" } } });

const menu = tv({
  slots: { root: "rounded-md border p-2", item: "px-2" },
  variants: { size: { lg: "text-2xl" } },
});

function Sample({
  caption,
  children,
  classes,
}: {
  readonly caption: string;
  readonly children: ReactNode;
  readonly classes: string;
}) {
  return (
    <figure className="m-0 flex min-w-0 flex-col gap-2">
      <figcaption className="text-sm font-medium">{caption}</figcaption>
      <div className="flex min-h-20 items-center">{children}</div>
      <ClassNames classes={classes} />
    </figure>
  );
}

export default function MissingClasses() {
  const slots = menu({ size: "lg" });

  return (
    <div className="grid w-160 max-w-full gap-6 sm:grid-cols-3">
      <Sample caption="No background" classes={badge({ tone: "brand" })}>
        <span className={badge({ tone: "brand" })}>New</span>
      </Sample>
      <Sample caption="No color" classes={price({ size: "huge" })}>
        <span className={price({ size: "huge" })}>$48</span>
      </Sample>
      <Sample caption="Not large" classes={slots.root()}>
        <div className={slots.root()}>
          <div className={slots.item()}>Rename</div>
        </div>
      </Sample>
    </div>
  );
}
