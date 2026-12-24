import type { JSX, ReactNode } from "react";

import { CODE_FRAME_CLASS, CODE_PRE_CLASS } from "#code-styles";
import { ScrollRegion } from "#components/scroll-region";
import { defaultPalette, pascalName } from "#package-facts";
import { usePickedPalette } from "#palette-store";
import { ownPackageFacts, siteEntry } from "#site-config";
import { useSite } from "#site-context";

/**
 * The component the second step imports, when the package exports it.
 */
const FIRST_COMPONENT = "button";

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
  return (
    <li className="flex min-w-0 flex-col gap-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <figure className={`m-0 ${CODE_FRAME_CLASS}`}>
        <ScrollRegion as="pre" aria-label="Code, scrollable" className={CODE_PRE_CLASS}>
          <code>{highlighted(children)}</code>
        </ScrollRegion>
      </figure>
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
  const { config } = useSite();
  const own = ownPackageFacts(config.id);
  const packageName = siteEntry(config.id).packageName;
  const picked = usePickedPalette();
  const palette = own?.palettes.find((candidate) => candidate.id === picked) ?? defaultPalette(own?.palettes ?? []);

  if (own === undefined || packageName === undefined || palette === undefined) {
    return null;
  }

  const component = own.exports.includes(`./${FIRST_COMPONENT}`) ? FIRST_COMPONENT : undefined;
  const styles = [
    `@import "tailwindcss";`,
    `@import "${packageName}/css/themes/${palette.id}.css";`,
    `@import "${packageName}/css/preset.css";`,
  ].join("\n");

  return (
    <ol className="not-prose m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-6 p-0">
      <Step label="1 · Import the styles, in this order">{styles}</Step>
      {component === undefined ? null : (
        <Step label="2 · Import a component">{`import { ${pascalName(component)} } from "${packageName}/${component}";`}</Step>
      )}
    </ol>
  );
}
