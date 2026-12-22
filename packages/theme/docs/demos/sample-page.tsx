import type { ColorScheme } from "@codefast/theme";
import type { JSX } from "react";

/** The sample page brings its own colors, so it shows either scheme whichever one this page is in. */
const SURFACE: Readonly<Record<ColorScheme, string>> = {
  dark: "bg-neutral-950 text-neutral-50 ring-neutral-50/20",
  light: "bg-white text-neutral-950 ring-neutral-950/15",
};

const LINE: Readonly<Record<ColorScheme, string>> = { dark: "bg-neutral-400/60", light: "bg-neutral-500/60" };
const TITLE: Readonly<Record<ColorScheme, string>> = { dark: "bg-neutral-50", light: "bg-neutral-950" };
const ACTION: Readonly<Record<ColorScheme, string>> = { dark: "bg-sky-400", light: "bg-sky-600" };

/**
 * A page drawn in one color scheme, as a picture named by `label`; `small` is one frame of a film strip.
 */
export function SamplePage({
  colorScheme,
  label,
  small = false,
}: {
  readonly colorScheme: ColorScheme;
  readonly label: string;
  readonly small?: boolean | undefined;
}): JSX.Element {
  return (
    <figure
      aria-label={label}
      className={`m-0 flex flex-col ring-1 ${SURFACE[colorScheme]} ${small ? "h-23 gap-2 rounded-lg p-3" : "gap-3 rounded-xl p-4"}`}
    >
      {small ? null : (
        <span className="flex items-center justify-between gap-2 text-sm font-medium">
          Your page
          <span className="rounded-full px-2 py-0.5 text-xs ring-1 ring-current/30">{colorScheme}</span>
        </span>
      )}
      <span className={`block rounded-sm ${small ? "h-2 w-1/2" : "h-3 w-3/5"} ${TITLE[colorScheme]}`} />
      <span className={`block rounded-sm ${small ? "h-1.5 w-4/5" : "h-2 w-11/12"} ${LINE[colorScheme]}`} />
      <span className={`block rounded-sm ${small ? "h-1.5 w-2/3" : "h-2 w-3/4"} ${LINE[colorScheme]}`} />
      <span className={`block rounded-md ${small ? "mt-auto h-4 w-9" : "h-7 w-22"} ${ACTION[colorScheme]}`} />
    </figure>
  );
}
