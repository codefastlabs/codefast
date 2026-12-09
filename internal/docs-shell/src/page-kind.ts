/**
 * How the shell names a Diátaxis kind: the eyebrow above a page's title, and the short form in a ⌘K result.
 */
interface KindLabels {
  readonly eyebrow: string;
  readonly short: string;
}

/**
 * The Diátaxis folders under `docs/guides/`, by folder name.
 */
const KINDS: Readonly<Record<string, KindLabels>> = {
  explanation: { eyebrow: "Explanation", short: "Explanation" },
  "how-to": { eyebrow: "How-to guide", short: "How-to" },
  tutorials: { eyebrow: "Tutorial", short: "Tutorial" },
};

function kindOf(url: string): KindLabels | undefined {
  const folder = url.split("/").filter(Boolean).at(-2);

  return folder === undefined ? undefined : KINDS[folder];
}

/**
 * The label above a page's title: its singular kind ("How-to guide"), else the folder it sits in.
 */
export function pageEyebrow(url: string, section: ReadonlyArray<string>): string | undefined {
  return kindOf(url)?.eyebrow ?? section.at(-1);
}

/**
 * Where a page sits, for a ⌘K result: "Guides · How-to", else its folder titles joined.
 */
export function pageWhere(url: string, section: ReadonlyArray<string>): string {
  const kind = kindOf(url);

  return (kind === undefined ? section : [...section.slice(0, -1), kind.short]).join(" · ");
}
