import type { JSX } from "react";
import { useId, useState } from "react";

import packageJson from "../../package.json" with { type: "json" };
import answers from "../captures/pick-binding.json" with { type: "json" };
import { ScrollRegion } from "./scroll-region";

type Answer = (typeof answers)[number];

const CODE = "rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.875em]";
const CAPTION_CODE = "rounded-sm bg-muted px-1 py-0.5 font-mono text-[1em]";
// Below 768px each row is a card: a cell's heading sits in a column of its own beside the value.
const LABEL = "float-start -ms-[131px] w-[119px] pt-0.5 text-xs leading-4 text-muted-foreground md:hidden";
const CELL = "p-2 align-top max-md:flow-root max-md:py-0.5 max-md:ps-[131px] max-md:pe-0";
const HEAD = "h-10 px-2 text-start font-medium whitespace-nowrap";

/** What each binding asks of a request, in the order `pick-binding.ts` registers them. */
const CONDITIONS = ["None: the default", "name “audit”", "region = eu", "name “audit”, region = eu"];

const DEFAULT_REFUSED = "The default answers only an empty request";

/** Each request's name, why it ends as it does, and why each binding that does not match is passed over. */
const REQUESTS: Readonly<
  Record<string, { readonly label: string; readonly refused: ReadonlyArray<string>; readonly why: string }>
> = {
  both: {
    label: "A name and a tag",
    refused: [DEFAULT_REFUSED],
    why: "Three bindings match. The one with the most conditions wins.",
  },
  name: {
    label: "A name",
    refused: [DEFAULT_REFUSED, "", "Needs a region", "Also needs a region"],
    why: "It is the only binding whose every condition the request states.",
  },
  nothing: {
    label: "Nothing",
    refused: ["", "Needs a name", "Needs a region", "Needs both"],
    why: "A request that states nothing asks for the default binding, and only for it.",
  },
  tag: {
    label: "A tag",
    refused: [DEFAULT_REFUSED, "Needs a name", "", "Also needs a name"],
    why: "It is the only binding whose every condition the request states.",
  },
  unknown: {
    label: "An unknown name",
    refused: [DEFAULT_REFUSED, "Needs another name", "Needs a region", "Needs both"],
    why: "A request that states something never falls back to the default binding.",
  },
};

const ICON_PATHS = {
  beaten: "M5 12h14",
  fault: "M12 8v4M12 16h.01",
  passed: "m9 12 2 2 4-4",
  picked: "M20 6 9 17l-5-5",
  refused: "M18 6 6 18M6 6l12 12",
} as const;

function Icon({
  className,
  kind,
}: {
  readonly className: string;
  readonly kind: keyof typeof ICON_PATHS;
}): JSX.Element {
  return (
    <svg
      aria-hidden
      className={`mt-0.5 size-4 flex-none ${className}`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      {kind === "fault" || kind === "passed" ? <circle cx="12" cy="12" r="10" /> : null}
      <path d={ICON_PATHS[kind]} />
    </svg>
  );
}

function Verdict({
  isPicked,
  refused,
}: {
  readonly isPicked: boolean;
  /** Why the binding does not match; undefined when it does. */
  readonly refused: string | undefined;
}): JSX.Element {
  if (isPicked) {
    return (
      <span className="flex items-start gap-1.5 font-medium">
        <Icon className="text-success" kind="picked" />
        Selected
      </span>
    );
  }

  return (
    <span className="flex items-start gap-1.5 text-muted-foreground">
      <Icon className="" kind={refused === undefined ? "beaten" : "refused"} />
      {refused ?? "Matches, with fewer conditions"}
    </span>
  );
}

function Outcome({ answer, why }: { readonly answer: Answer; readonly why: string }): JSX.Element {
  const { error, name } = answer;

  return (
    <output className="flex gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-sm">
      <Icon
        className={error === undefined ? "text-success" : "text-destructive"}
        kind={error === undefined ? "passed" : "fault"}
      />
      {error === undefined ? (
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="font-medium">
            Resolves <code className={CODE}>{name}</code>
          </span>
          <span className="text-muted-foreground">{why}</span>
        </span>
      ) : (
        <span className="flex min-w-0 flex-col gap-1 text-destructive">
          <span className="font-medium">
            Throws <code className={CODE}>NoMatchingBindingError</code>
          </span>
          <span className="font-mono text-xs wrap-anywhere">{error}</span>
          <span>{why}</span>
        </span>
      )}
    </output>
  );
}

/**
 * One token with four bindings: pick what a request states and see what the container makes of each binding, which one
 * answers and by which rule. Every answer is what the library gave when `docs-capture` ran `pick-binding.ts`.
 */
export default function BindingPicker(): JSX.Element | null {
  const [picked, setPicked] = useState("name");
  const group = useId();
  const labelId = useId();
  const answer = answers.find((candidate) => candidate.id === picked);
  const request = REQUESTS[picked];

  if (answer === undefined || request === undefined) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-w-0 flex-col gap-5 rounded-xl bg-card p-6 shadow-xs ring-1 ring-foreground/10">
        <div className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-medium" id={labelId}>
            What the request states
          </span>
          <div className="segment-strip">
            <div aria-labelledby={labelId} className="flex w-max gap-2 md:w-auto md:flex-wrap" role="radiogroup">
              {answers.map(({ id }) => (
                <label className="segment" key={id}>
                  <input
                    checked={id === picked}
                    className="sr-only"
                    name={group}
                    type="radio"
                    value={id}
                    onChange={() => {
                      setPicked(id);
                    }}
                  />
                  {REQUESTS[id]?.label}
                </label>
              ))}
            </div>
          </div>
        </div>
        <figure className="m-0 overflow-hidden rounded-xl border border-border bg-muted/50">
          <ScrollRegion
            aria-label="The request, scrollable code"
            as="pre"
            className="m-0 overflow-x-auto rounded-[inherit] p-4 font-mono text-sm leading-6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          >
            <code>{answer.written}</code>
          </ScrollRegion>
        </figure>
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <caption className="sr-only">What the container makes of each binding of orders:Logger</caption>
            <thead className="max-md:hidden">
              <tr>
                <th className={HEAD} scope="col">
                  Binding
                </th>
                <th className={HEAD} scope="col">
                  Its conditions
                </th>
                <th className={HEAD} scope="col">
                  For this request
                </th>
              </tr>
            </thead>
            <tbody>
              {answer.bindings.map(({ name, verdict }, index) => (
                <tr
                  className={`border-t border-border max-md:block max-md:px-3 max-md:py-2.5 max-md:first:border-t-0 ${name === answer.name ? "bg-muted/50" : ""}`}
                  key={name}
                >
                  <td className="p-2 align-top max-md:block max-md:p-0 max-md:pb-1">
                    <code className="font-mono text-[0.875em] max-md:font-medium">{name}</code>
                  </td>
                  <td className={CELL}>
                    <span className={LABEL}>Its conditions</span>
                    {CONDITIONS[index]}
                  </td>
                  <td className={CELL}>
                    <span className={LABEL}>For this request</span>
                    <Verdict
                      isPicked={name === answer.name}
                      refused={verdict === "eligible" ? undefined : request.refused[index]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Outcome answer={answer} why={request.why} />
      </div>
      <p className="m-0 text-xs text-muted-foreground">
        Captured from <code className={CAPTION_CODE}>packages/di/docs/demos/pick-binding.ts</code> · @codefast/di{" "}
        {packageJson.version}
      </p>
    </div>
  );
}
