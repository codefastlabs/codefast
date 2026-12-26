/**
 * The frame of every code panel: a muted surface inside a border, which Shiki's own background never covers.
 *
 * @since 0.0.1
 */
export const CODE_FRAME_CLASS = "overflow-hidden rounded-xl border border-border bg-muted/50";

/**
 * A code panel's header row: the file name or language, or a tab list, and the copy button.
 *
 * @since 0.0.1
 */
export const CODE_HEAD_CLASS =
  "flex min-h-10 items-center justify-between gap-2 border-b border-border py-1 pe-1 text-xs text-muted-foreground";

/**
 * Inline code in running text: a short identifier on a muted chip.
 *
 * @since 0.0.1
 */
export const INLINE_CODE_CLASS = "rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.875em]";

/**
 * Inline code in a 12px caption, kept at the caption's size.
 *
 * @since 0.0.1
 */
export const CAPTION_CODE_CLASS = "rounded-sm bg-muted px-1 font-mono text-[1em]";
