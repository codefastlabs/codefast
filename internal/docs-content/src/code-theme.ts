import type { ThemeRegistrationRaw } from "shiki";
import githubDark from "shiki/themes/github-dark.mjs";
import githubLight from "shiki/themes/github-light.mjs";

/**
 * The token colors of a GitHub theme that read below 4.5:1 on a code frame, each mapped to the nearest Primer shade
 * that does not.
 *
 * @remarks
 * The shell paints no token background, so a token drawn on its own background (a carriage return, an ignored diff
 * line) takes the color that background stood for.
 */
const READABLE_FOREGROUNDS = {
  dark: {
    "#24292e": "#f97583",
    "#2f363d": "#8b949e",
    "#6a737d": "#8b949e",
  },
  light: {
    "#22863a": "#116329",
    "#6a737d": "#57606a",
    "#d73a49": "#cf222e",
    "#e36209": "#953800",
    "#f6f8fa": "#57606a",
    "#fafbfc": "#cf222e",
  },
} as const satisfies Record<"dark" | "light", Readonly<Record<string, string>>>;

/**
 * A theme with every token foreground passed through `replacements`; backgrounds and editor colors stay as they are.
 */
function withForegrounds(
  theme: ThemeRegistrationRaw,
  name: string,
  replacements: Readonly<Record<string, string>>,
): ThemeRegistrationRaw {
  const { tokenColors = [] } = theme;
  const replace = (color: string): string => replacements[color.toLowerCase()] ?? color;

  return {
    ...theme,
    displayName: name,
    name,
    tokenColors: tokenColors.map((rule) =>
      rule.settings.foreground === undefined
        ? rule
        : { ...rule, settings: { ...rule.settings, foreground: replace(rule.settings.foreground) } },
    ),
  };
}

/**
 * The Shiki themes code blocks are highlighted with: GitHub's light and dark themes with every token color at 4.5:1 or
 * more on the shell's code frame; the shell switches between them by color scheme.
 *
 * @since 0.0.1
 */
export const SHIKI_THEMES: Readonly<Record<"dark" | "light", ThemeRegistrationRaw>> = {
  dark: withForegrounds(githubDark, "docs-github-dark", READABLE_FOREGROUNDS.dark),
  light: withForegrounds(githubLight, "docs-github-light", READABLE_FOREGROUNDS.light),
};
