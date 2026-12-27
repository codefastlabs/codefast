import type { Messages } from "#messages/table";
import { siteEntry } from "#site/site-config";
import type { SiteId } from "#site/site-origin";

/**
 * Options for {@link rootHead}.
 *
 * @since 0.0.1
 */
export interface RootHeadOptions {
  /** The shell's words in the language of the page. */
  readonly messages: Messages;
  /** Whether the root renders the 404: a path that matched no page, which no leaf `head()` runs for. */
  readonly notFound?: boolean | undefined;
  readonly site: SiteId;
  readonly stylesheet: string;
}

/**
 * What a root route's `head()` returns: charset, viewport, the stylesheet, icons and the default or 404 title. Page
 * titles and canonicals come from leaf routes through `pageHead`.
 *
 * @since 0.0.1
 */
export function rootHead(options: RootHeadOptions): {
  links: Array<Record<string, string>>;
  meta: Array<Record<string, string>>;
} {
  const site = siteEntry(options.site);
  const siteName = site.packageName ?? "Codefast";

  return {
    links: [
      { href: options.stylesheet, rel: "stylesheet" },
      { href: "/favicon.svg", rel: "icon", type: "image/svg+xml" },
      // With no size a browser that knows both takes this one.
      { href: "/favicon.ico", rel: "icon", sizes: "48x48" },
      { href: "/apple-touch-icon.png", rel: "apple-touch-icon" },
    ],
    meta: [
      { charSet: "utf-8" },
      { content: "width=device-width, initial-scale=1", name: "viewport" },
      { content: "#00a6f4", name: "theme-color" },
      { title: options.notFound === true ? options.messages.notFound.document(siteName) : siteName },
    ],
  };
}
