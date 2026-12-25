/**
 * The URL path that serves a page as Markdown.
 *
 * @since 0.0.1
 */
export function markdownPath(slug: string): string {
  return slug === "" ? "/index.md" : `/${slug}.md`;
}

/**
 * A component page's slug: the last segment of its URL, which is its API page's slug too.
 *
 * @since 0.0.1
 */
export function componentSlug(url: string): string {
  return url.slice(url.lastIndexOf("/") + 1);
}
