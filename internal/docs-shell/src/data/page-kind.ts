import type { Messages } from "#messages/table";
import { SITE_SECTIONS } from "#site/package-ids";

/** The folders under `guides/`, each named for the Diátaxis kind of its pages. */
const GUIDE_KINDS = ["explanation", "how-to", "tutorials"] as const;

/**
 * The kind of a guide, by the folder it sits in.
 *
 * @since 0.0.4
 */
export type GuideKind = (typeof GUIDE_KINDS)[number];

function kindOf(url: string): GuideKind | undefined {
  const folder = url.split("/").filter(Boolean).at(-2);

  return GUIDE_KINDS.find((kind) => kind === folder);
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
export function pageEyebrow(url: string, section: ReadonlyArray<string>, messages: Messages): string | undefined {
  const number = exampleNumber(url);

  if (number !== undefined) {
    return messages.example.title(number, section.length > 1 ? section.at(-1) : undefined);
  }

  const kind = kindOf(url);

  return kind === undefined ? section.at(-1) : messages.kinds[kind].eyebrow;
}

/**
 * The kind a link card names above a page's title: "Example 03", a guide's singular kind, or "API"; `undefined` for
 * any other page, and for a URL outside the site.
 *
 * @since 0.0.1
 */
export function linkKind(url: string, messages: Messages): string | undefined {
  const number = exampleNumber(url);

  if (number !== undefined) {
    return messages.example.title(number);
  }

  if (url === "/api" || url.startsWith("/api/")) {
    return messages.tabs.api;
  }

  const kind = url.startsWith("/guides/") ? kindOf(url) : undefined;

  return kind === undefined ? undefined : messages.kinds[kind].eyebrow;
}

/**
 * Where a page sits, for a ⌘K result: "Guides · How-to", else its folder titles joined.
 *
 * @since 0.0.1
 */
export function pageWhere(url: string, section: ReadonlyArray<string>, messages: Messages): string {
  const kind = kindOf(url);

  return (kind === undefined ? section : [...section.slice(0, -1), messages.kinds[kind].short]).join(" · ");
}

/**
 * Where a page of any site sits, as far as its address alone tells: the section it is in, and the kind of a guide;
 * empty for a home, the index of a section and a page outside them.
 *
 * @since 0.0.4
 */
export function addressWhere(url: string, messages: Messages): string {
  const section = SITE_SECTIONS.find((name) => url.startsWith(`/${name}/`));

  if (section === undefined) {
    return "";
  }

  const kind = kindOf(url);
  const title = messages.tabs[section];

  return kind === undefined ? title : `${title} · ${messages.kinds[kind].short}`;
}
