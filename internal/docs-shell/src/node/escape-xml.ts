/**
 * Escapes a text for XML or HTML, where it may stand in an element or in an attribute.
 *
 * @since 0.0.4
 */
export function escapeXml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
