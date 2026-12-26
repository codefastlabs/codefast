/**
 * Blanks the parts of a markdown text that are not prose, keeping every line where it was.
 */

function blank(text: string): string {
  return text.replaceAll(/[^\n]/g, " ");
}

const FENCE_OPENER = /^ {0,3}(`{3,}|~{3,})/;

/**
 * Returns the text with every fenced code block blanked, its fence lines included; an unclosed fence runs to the end.
 *
 * @since 0.17.0
 */
export function maskFences(text: string): string {
  const lines = text.split("\n");
  let fence: string | undefined;
  for (const [index, line] of lines.entries()) {
    if (fence === undefined) {
      const opener = FENCE_OPENER.exec(line)?.[1];
      if (opener !== undefined) {
        fence = opener;
        lines[index] = blank(line);
      }
      continue;
    }
    const closer = new RegExp(`^ {0,3}${fence[0] === "`" ? "`" : "~"}{${fence.length},}\\s*$`);
    if (closer.test(line)) {
      fence = undefined;
    }
    lines[index] = blank(line);
  }
  return lines.join("\n");
}

/**
 * Returns the text with every inline code span blanked, its backticks included.
 *
 * @remarks A span closes on the next run of exactly as many backticks within its paragraph; a run with no partner is
 * literal text and stays.
 *
 * @since 0.17.0
 */
export function maskCodeSpans(text: string): string {
  let result = "";
  let position = 0;
  const opener = /`+/g;
  const paragraphBreak = /\n[ \t]*\n/g;
  for (let match = opener.exec(text); match !== null; match = opener.exec(text)) {
    const run = match[0];
    paragraphBreak.lastIndex = match.index;
    const limit = paragraphBreak.exec(text)?.index ?? text.length;
    const closer = new RegExp(`(?<!\`)${run}(?!\`)`, "g");
    closer.lastIndex = match.index + run.length;
    const close = closer.exec(text);
    if (close === null || close.index >= limit) {
      continue;
    }
    const end = close.index + run.length;
    result += text.slice(position, match.index) + blank(text.slice(match.index, end));
    position = end;
    opener.lastIndex = end;
  }
  return result + text.slice(position);
}

/**
 * Returns the text with every HTML comment blanked.
 *
 * @since 0.17.0
 */
export function maskHtmlComments(text: string): string {
  return text.replaceAll(/<!--[\s\S]*?-->/g, blank);
}

/**
 * Returns an MDX text with every comment, written as an expression that holds nothing else, blanked.
 *
 * @since 0.19.0
 */
export function maskMdxComments(text: string): string {
  return text.replaceAll(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, blank);
}

/**
 * Returns the text with every quoted span on one line blanked, so a phrase named as an example is not read as used.
 *
 * @since 0.17.0
 */
export function maskQuotations(text: string): string {
  return text.replaceAll(/"[^"\n]*"|“[^”\n]*”/g, blank);
}

/**
 * Returns an MDX text with its quoted spans blanked as {@link maskQuotations} does, but a tag's attribute values kept:
 * a title or a description written there is copy the page shows, not a phrase it names.
 *
 * @since 0.19.0
 */
export function maskMdxQuotations(text: string): string {
  return text.replaceAll(/="[^"\n]*"|"[^"\n]*"|“[^”\n]*”/g, (span) => (span.startsWith("=") ? span : blank(span)));
}

/**
 * Returns the text with its fenced blocks and code spans blanked: what a markdown reader sees as prose or markup.
 *
 * @since 0.17.0
 */
export function maskCode(text: string): string {
  return maskCodeSpans(maskFences(text));
}
