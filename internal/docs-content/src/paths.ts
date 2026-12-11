/**
 * The URL path that serves a page as Markdown.
 *
 * @since 0.0.0
 */
export function markdownPath(slug: string): string {
  return slug === "" ? "/index.md" : `/${slug}.md`;
}
