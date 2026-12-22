import type { JSX, ReactNode } from "react";
import { useId, useState } from "react";

import packageJson from "../../package.json" with { type: "json" };
import type { GateResult, Receipt, Saved, Visitor } from "./visitor-gate";
import { sendCopyCode } from "./visitor-gate";

const VISITORS: ReadonlyArray<Visitor> = ["Germany", "Vietnam", "United States", "No header"];
const SAVED: ReadonlyArray<Saved> = ["None yet", "Accept all", "Reject all"];
const CODE = "rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.875em]";

const VERDICTS: Readonly<Record<Receipt, { readonly label: string; readonly tone: string }>> = {
  limited: { label: "Limited", tone: "text-success" },
  no: { label: "No", tone: "text-destructive" },
  yes: { label: "Yes", tone: "text-success" },
};

const META_NOTES: Readonly<Record<Receipt, string>> = {
  limited: "Limited Data Use, because the app allows it in opt-out mode",
  no: "withheld, ads denied",
  yes: "",
};

function statusOf(visitor: Visitor, saved: Saved, result: GateResult): string {
  if (result.isRevokedBySignal) {
    return "Global Privacy Control applies after the saved decision: ads are denied, analytics is unchanged.";
  }

  if (saved !== "None yet") {
    return "A saved decision wins over the regional default.";
  }

  if (visitor === "No header") {
    return "No country header, so the visitor is treated as opt-in, never as a known opt-out visitor.";
  }

  return result.initialConsent.mode === "opt-in"
    ? "Opt-in region: everything is denied until the visitor answers the banner."
    : "Opt-out region: the requested purposes are granted by default, and the visitor can opt out.";
}

function Choice<Value extends string>({
  hint,
  label,
  onChange,
  options,
  value,
}: {
  readonly hint?: string | undefined;
  readonly label: string;
  readonly onChange: (value: Value) => void;
  readonly options: ReadonlyArray<Value>;
  readonly value: Value;
}): JSX.Element {
  const name = useId();
  const labelId = useId();

  return (
    <div aria-labelledby={labelId} className="flex min-w-0 flex-col items-start gap-2" role="radiogroup">
      <span className="text-sm font-medium" id={labelId}>
        {label}
        {hint === undefined ? null : <span className="font-normal text-muted-foreground"> — {hint}</span>}
      </span>
      <div className="-my-1 max-w-full overflow-x-auto py-1">
        <div className="inline-flex w-max gap-1">
          {options.map((option) => (
            <label
              className="hit-area relative flex min-h-9 cursor-pointer items-center rounded-md px-3 text-sm whitespace-nowrap text-muted-foreground hover:bg-muted/50 has-checked:bg-muted has-checked:text-foreground has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ring"
              key={option}
            >
              <input
                checked={option === value}
                className="sr-only"
                name={name}
                type="radio"
                value={option}
                onChange={(event) => {
                  event.currentTarget.parentElement?.scrollIntoView({ block: "nearest", inline: "nearest" });
                  onChange(option);
                }}
              />
              {option}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

function SignalSwitch({
  checked,
  onChange,
}: {
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
}): JSX.Element {
  return (
    <label className="hit-area flex cursor-pointer items-center gap-3 text-sm">
      <input
        aria-checked={checked}
        checked={checked}
        className="peer sr-only"
        role="switch"
        type="checkbox"
        onChange={() => {
          onChange(!checked);
        }}
      />
      <span
        aria-hidden
        className="relative h-5 w-9 flex-none rounded-full bg-input transition-colors peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring after:absolute after:start-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-background after:transition-transform peer-checked:after:translate-x-4 rtl:peer-checked:after:-translate-x-4"
      />
      <span>
        Global Privacy Control{" "}
        <span className="text-muted-foreground">— sec-gpc: 1, applied after the saved decision</span>
      </span>
    </label>
  );
}

function Value({ children }: { readonly children: string }): JSX.Element {
  return <span className="font-medium text-primary">{children}</span>;
}

function Row({
  name,
  needs,
  note,
  receipt,
}: {
  readonly name: string;
  readonly needs: string;
  readonly note: string;
  readonly receipt: Receipt;
}): JSX.Element {
  const verdict = VERDICTS[receipt];

  return (
    <tr className="border-t border-border max-sm:grid max-sm:gap-1 max-sm:p-3">
      <th className="p-2 text-start align-top font-medium max-sm:p-0" scope="row">
        {name}
      </th>
      <td className="p-2 align-top max-sm:p-0">
        <span className="text-xs text-muted-foreground sm:hidden">Needs </span>
        <code className={CODE}>{needs}</code>
      </td>
      <td className="p-2 align-top max-sm:p-0">
        <span className="text-xs text-muted-foreground sm:hidden">Receives copy_code </span>
        <span className={`font-medium ${verdict.tone}`}>{verdict.label}</span>
        {note === "" ? null : <span className="text-muted-foreground"> — {note}</span>}
      </td>
    </tr>
  );
}

function Note({ children }: { readonly children: ReactNode }): JSX.Element {
  return <p className="m-0 text-xs leading-5 text-muted-foreground">{children}</p>;
}

/**
 * One event from visitors in different places: the consent each resolves to, and which destinations receive it.
 */
export default function ConsentResolution(): JSX.Element {
  const [visitor, setVisitor] = useState<Visitor>("Germany");
  const [saved, setSaved] = useState<Saved>("None yet");
  const [signal, setSignal] = useState(false);
  const result = sendCopyCode(visitor, saved, signal);
  const { effectiveConsent, initialConsent, isPromptNeeded, receipts } = result;

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-8 rounded-xl border border-border bg-card p-6 max-md:p-4">
        <div className="flex min-w-0 flex-col gap-6">
          <Choice hint="x-vercel-ip-country" label="Visitor" options={VISITORS} value={visitor} onChange={setVisitor} />
          <Choice label="Saved decision" options={SAVED} value={saved} onChange={setSaved} />
          <SignalSwitch checked={signal} onChange={setSignal} />
          <output className="text-sm text-muted-foreground">{statusOf(visitor, saved, result)}</output>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <figure className="m-0 overflow-hidden rounded-xl border border-border bg-muted/50">
            <figcaption className="border-b border-border px-3 py-2 text-xs text-muted-foreground">
              Effective consent for this visitor
            </figcaption>
            <pre className="m-0 p-4 font-mono text-sm leading-6 wrap-anywhere whitespace-pre-wrap">
              <code>
                {"{\n  region: "}
                <Value>{`"${initialConsent.region}"`}</Value>
                {",\n  mode: "}
                <Value>{`"${initialConsent.mode}"`}</Value>
                {",\n  effectiveConsent: {\n    ads: "}
                <Value>{String(effectiveConsent.ads)}</Value>
                {",\n    analytics: "}
                <Value>{String(effectiveConsent.analytics)}</Value>
                {",\n  },\n  isPromptNeeded: "}
                <Value>{String(isPromptNeeded)}</Value>
                {",\n}"}
              </code>
            </pre>
          </figure>
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-sm max-sm:block">
              <caption className="sr-only">Which destinations receive copy_code</caption>
              <thead className="max-sm:sr-only">
                <tr>
                  <th className="p-2 text-start font-medium" scope="col">
                    Destination
                  </th>
                  <th className="p-2 text-start font-medium" scope="col">
                    Needs
                  </th>
                  <th className="p-2 text-start font-medium" scope="col">
                    Receives copy_code
                  </th>
                </tr>
              </thead>
              <tbody className="max-sm:block max-sm:[&_tr:first-child]:border-t-0">
                <Row
                  name="Vercel Analytics"
                  needs="exempt"
                  note={
                    receipts.vercel === "no" ? "exemption not claimed in opt-in mode" : "counts only, no identifier"
                  }
                  receipt={receipts.vercel}
                />
                <Row
                  name="Google Analytics"
                  needs="analytics"
                  note={receipts.google === "no" ? "analytics denied" : ""}
                  receipt={receipts.google}
                />
                <Row name="Meta Pixel" needs="ads" note={META_NOTES[receipts.meta]} receipt={receipts.meta} />
              </tbody>
            </table>
          </div>
          <Note>
            Vercel Analytics sets no cookie and gets no identifier, so it may run without consent where the law exempts
            audience measurement. Not every opt-in region does, so{" "}
            <code className={CODE}>{'isExemptionAllowed: () => mode === "opt-out"'}</code> claims it here only in
            opt-out mode, where it also counts a visitor who rejected.
          </Note>
          <Note>
            Meta here is created with{" "}
            <code className={CODE}>{'isLimitedDataUseAllowed: () => mode === "opt-out"'}</code>. Without that option it
            is withheld whenever ads is denied.
          </Note>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Runs @codefast/tracking {packageJson.version} in the browser, with each delivery replaced by a note, so nothing
        is sent.
      </p>
    </div>
  );
}
