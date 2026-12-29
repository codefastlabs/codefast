import type { JSX, ReactNode } from "react";

import { useMessages } from "#messages/context";
import { CodeSnippet } from "#parts/code/code-snippet";
import { setupSteps } from "#site/package-facts";
import { ownPackageFacts } from "#site/site-config";
import { useSite } from "#site/site-context";
import { usePickedPalette } from "#tags/palette-store";

// The colors `SHIKI_THEMES` gives these tokens in the blocks highlighted at build; this code holds the picked theme.
const KEYWORD_CLASS = "text-[#cf222e] dark:text-[#f97583]";
const STRING_CLASS = "text-[#032f62] dark:text-[#9ecbff]";

/** Import lines with their keywords and strings colored. */
function highlighted(code: string): ReadonlyArray<ReactNode> {
  return code.split(/(@import|\bimport\b|\bfrom\b|"[^"]*")/).map((part, index) =>
    index % 2 === 0 ? (
      part
    ) : (
      <span key={index} className={part.startsWith('"') ? STRING_CLASS : KEYWORD_CLASS}>
        {part}
      </span>
    ),
  );
}

function Step({ children, label }: { readonly children: string; readonly label: string }): JSX.Element {
  const { code } = useMessages();

  return (
    <li className="flex min-w-0 flex-col gap-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <CodeSnippet aria-label={code.scrolls()}>{highlighted(children)}</CodeSnippet>
    </li>
  );
}

/**
 * The two steps after installing a styled package: import Tailwind, a theme and the preset in that order, then import
 * a component; nothing for a package that ships no themes.
 *
 * @remarks
 * The theme and the component are ones the package's `package.json` and `src/css/themes/` show it ships; the theme is
 * the palette picked in the page's `Specimen`, its default palette before a pick.
 *
 * @since 0.0.1
 */
export function Setup(): JSX.Element | null {
  const own = ownPackageFacts(useSite().config.id);
  const messages = useMessages();
  const picked = usePickedPalette();
  const steps = own === undefined ? [] : setupSteps(own, picked, messages);

  return steps.length === 0 ? null : (
    <ol className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-6 p-0" role="list">
      {steps.map((step) => (
        <Step key={step.label} label={step.label}>
          {step.code}
        </Step>
      ))}
    </ol>
  );
}
