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
 * An example page's number: the digits its file name starts with (`22-per-request-scope` → `22`).
 *
 * @since 0.0.1
 */
export function exampleNumber(url: string): string | undefined {
  return url.startsWith("/examples/") ? /^(\d+)-/.exec(url.split("/").at(-1) ?? "")?.[1] : undefined;
}

/**
 * How lists name a page: an example's number before its title ("22 Per-request scope"), else the title.
 *
 * @since 0.0.1
 */
export function pageLabel(page: { readonly title: string; readonly url: string }): string {
  const number = exampleNumber(page.url);

  return number === undefined ? page.title : `${number} ${page.title}`;
}

/**
 * The label above a page's title: "Example 22 · Lifecycle" for an example, its singular kind ("How-to guide") for a
 * guide, else the folder it sits in.
 *
 * @since 0.0.1
 */
export function pageEyebrow(url: string, section: ReadonlyArray<string>): string | undefined {
  const number = exampleNumber(url);

  if (number !== undefined) {
    return section.length > 1 ? `Example ${number} · ${section.at(-1) ?? ""}` : `Example ${number}`;
  }

  return kindOf(url)?.eyebrow ?? section.at(-1);
}

/**
 * The kind a link card names above a page's title: "Example 03", a guide's singular kind, or "API"; `undefined` for
 * any other page, and for a URL outside the site.
 *
 * @since 0.0.1
 */
export function linkKind(url: string): string | undefined {
  const number = exampleNumber(url);

  if (number !== undefined) {
    return `Example ${number}`;
  }

  if (url === "/api" || url.startsWith("/api/")) {
    return "API";
  }

  return url.startsWith("/guides/") ? kindOf(url)?.eyebrow : undefined;
}

/**
 * Where a page sits, for a ⌘K result: "Guides · How-to", else its folder titles joined.
 *
 * @since 0.0.1
 */
export function pageWhere(url: string, section: ReadonlyArray<string>): string {
  const kind = kindOf(url);

  return (kind === undefined ? section : [...section.slice(0, -1), kind.short]).join(" · ");
}
