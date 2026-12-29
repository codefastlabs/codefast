import type { JSX, ReactNode } from "react";

import { useMessages } from "#messages/context";
import { CodeSnippet } from "#parts/code/code-snippet";
import { defaultPalette, pascalName } from "#site/package-facts";
import { ownPackageFacts, siteEntry } from "#site/site-config";
import { useSite } from "#site/site-context";
import { usePickedPalette } from "#tags/palette-store";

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
  const { config } = useSite();
  const { setup } = useMessages();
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
    <ol className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-6 p-0" role="list">
      <Step label={setup.styles}>{styles}</Step>
      {component === undefined ? null : (
        <Step label={setup.component}>{`import { ${pascalName(component)} } from "${packageName}/${component}";`}</Step>
      )}
    </ol>
  );
}
