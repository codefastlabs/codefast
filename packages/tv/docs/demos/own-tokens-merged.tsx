import { tv } from "@codefast/tv";

import { ClassNames } from "./class-names";
import { tv as ownTv } from "./own-merge";

const price = { base: "rounded-md rounded-card border border-primary px-6 py-3 text-primary text-huge" };

const SAMPLES = [
  { classes: tv(price)(), title: "tv from the package" },
  { classes: ownTv(price)(), title: "tv from your file" },
];

export default function OwnTokensMerged() {
  return (
    <div className="grid w-160 max-w-full gap-6 sm:grid-cols-2">
      {SAMPLES.map(({ classes, title }) => (
        <figure className="m-0 flex min-w-0 flex-col items-start gap-3" key={title}>
          <figcaption className="text-sm font-medium">{title}</figcaption>
          <div className={classes}>$48</div>
          <ClassNames classes={classes} />
        </figure>
      ))}
    </div>
  );
}
