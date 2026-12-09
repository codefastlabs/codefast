/**
 * The URL path that serves a page as Markdown.
 */
export function markdownPath(slug: string): string {
  return slug === "" ? "/index.md" : `/${slug}.md`;
}
