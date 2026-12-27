import { en } from "#messages/en";
import type { Messages } from "#messages/table";
import { vi } from "#messages/vi";

/**
 * The shell's words in every language, for the site build.
 *
 * @remarks
 * A component reads `useMessages` instead: a page loads the words of its own language alone.
 */
export const MESSAGES: Readonly<Record<Messages["language"], Messages>> = { en, vi };
