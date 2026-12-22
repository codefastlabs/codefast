import type { Appearance, ColorScheme } from "@codefast/theme";
import { appearances, DEFAULT_APPEARANCE, DEFAULT_COLOR_SCHEME } from "@codefast/theme";
import type { JSX, ReactNode } from "react";
import { useState } from "react";

import { ChoiceGroup } from "./choice-group";
import { SamplePage } from "./sample-page";

type Saved = Appearance | "nothing";

interface Frame {
  readonly caption: string;
  readonly colorScheme: ColorScheme;
  readonly moment: string;
}

const SAVED: ReadonlyArray<Saved> = [...appearances, "nothing"];
const SYSTEMS: ReadonlyArray<ColorScheme> = ["light", "dark"];
const CODE = "rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.875em]";

function Strip({
  children,
  frames,
  title,
}: {
  readonly children: ReactNode;
  readonly frames: ReadonlyArray<Frame>;
  readonly title: ReactNode;
}): JSX.Element {
  return (
    <div className="grid gap-x-6 gap-y-3 md:grid-cols-[180px_minmax(0,1fr)]">
      <div className="flex flex-col gap-1 md:pt-5">
        <span className="text-sm font-medium">{title}</span>
        {children}
      </div>
      <ol className="m-0 grid list-none grid-cols-3 gap-3 p-0">
        {frames.map((frame, index) => (
          <li className="flex min-w-0 flex-col gap-1.5" key={frame.moment}>
            <span className="text-xs font-medium whitespace-nowrap text-muted-foreground">
              {index + 1} · {frame.moment}
            </span>
            <SamplePage colorScheme={frame.colorScheme} label={`The page, painted ${frame.colorScheme}`} small />
            <span className="font-mono text-xs wrap-anywhere text-muted-foreground">{frame.caption}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * The first frames a returning visitor sees, with and without the pre-paint script, for what they saved and their OS.
 */
export default function FirstPaint(): JSX.Element {
  const [saved, setSaved] = useState<Saved>("light");
  const [system, setSystem] = useState<ColorScheme>("dark");
  const appearance = saved === "nothing" ? DEFAULT_APPEARANCE : saved;
  const resolved = appearance === "automatic" ? system : appearance;
  const flashes = resolved !== DEFAULT_COLOR_SCHEME;

  return (
    <div className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 max-md:p-4">
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <ChoiceGroup inline label="Saved preference" options={SAVED} value={saved} onChange={setSaved} />
        <ChoiceGroup inline label="OS" options={SYSTEMS} value={system} onChange={setSystem} />
      </div>
      <Strip
        frames={[
          { caption: `class="${DEFAULT_COLOR_SCHEME}"`, colorScheme: DEFAULT_COLOR_SCHEME, moment: "painted" },
          { caption: `still ${DEFAULT_COLOR_SCHEME}`, colorScheme: DEFAULT_COLOR_SCHEME, moment: "scripts" },
          { caption: resolved, colorScheme: resolved, moment: "hydrated" },
        ]}
        title="Without the script"
      >
        <output className={`text-sm ${flashes ? "text-destructive" : "text-muted-foreground"}`}>
          {flashes
            ? `Two ${DEFAULT_COLOR_SCHEME} frames, then a switch to ${resolved}: a flash.`
            : "No flash this time, only because the default happens to match."}
        </output>
      </Strip>
      <Strip
        frames={[
          { caption: `class="${resolved}"`, colorScheme: resolved, moment: "painted" },
          { caption: resolved, colorScheme: resolved, moment: "scripts" },
          { caption: resolved, colorScheme: resolved, moment: "hydrated" },
        ]}
        title={
          <>
            With <code className={CODE}>{"<AppearanceScript>"}</code>
          </>
        }
      >
        <span className="text-sm text-success">Right from the first frame.</span>
      </Strip>
      <p className="m-0 max-w-[80ch] text-sm text-muted-foreground">
        The server renders <code className={CODE}>DEFAULT_COLOR_SCHEME</code>, which is{" "}
        <code className={CODE}>{DEFAULT_COLOR_SCHEME}</code>. The script in <code className={CODE}>{"<head>"}</code>{" "}
        reads the stored preference, resolves <code className={CODE}>automatic</code> through{" "}
        <code className={CODE}>matchMedia</code>, and sets the class, <code className={CODE}>color-scheme</code> and{" "}
        <code className={CODE}>data-appearance</code> on <code className={CODE}>{"<html>"}</code> before anything
        paints.
      </p>
    </div>
  );
}
